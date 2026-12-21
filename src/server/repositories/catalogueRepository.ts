import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import {
  inventory,
  productCategories,
  productImages,
  products,
  productVariants,
} from '../../db/schema.ts';
import { toPublicProduct } from '../../shared/compliance.ts';
import { PUBLIC_DEMO_PRODUCTS } from '../../shared/demoCatalogue.ts';
import type {
  ProductAvailability,
  ProductCategory,
  PublicProduct,
} from '../../shared/types.ts';
import { sanitizeCategoryQuery, sanitizeSearchQuery } from '../validation.ts';

export interface PublishedCatalogueResult {
  products: PublicProduct[];
  total: number;
  page: number;
  limit: number;
  source: 'neon-postgresql' | 'static-demo-fallback';
  isDemoCatalogue: boolean;
}

const INTERNAL_SPEC_KEY_REGEX =
  /supplier|wholesale|base\s*cost|catalog\s*id|staging|internal|profit|margin/i;

function sanitizePublicSpecifications(
  specs: Record<string, string> | null | undefined
): Record<string, string> | undefined {
  if (!specs || typeof specs !== 'object') return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(specs)) {
    if (!k || !v) continue;
    if (INTERNAL_SPEC_KEY_REGEX.test(k)) continue;
    out[k] = String(v);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function deriveOverallAvailability(
  isDemo: boolean,
  inventoryRows: Array<{ quantity: number; trackInventory: boolean; availability: string }>,
  variantAvailabilities: string[]
): ProductAvailability {
  if (isDemo) return 'DEMO_ONLY';
  const totalQuantity = inventoryRows.reduce((acc, i) => acc + i.quantity, 0);
  const tracksStock = inventoryRows.some((i) => i.trackInventory);
  if (!tracksStock) {
    const allAvailabilities = [
      ...inventoryRows.map((i) => i.availability),
      ...variantAvailabilities,
    ];
    if (allAvailabilities.includes('IN_STOCK')) return 'IN_STOCK';
    if (allAvailabilities.includes('LOW_STOCK')) return 'LOW_STOCK';
    if (allAvailabilities.length > 0 && allAvailabilities.every((a) => a === 'OUT_OF_STOCK')) {
      return 'OUT_OF_STOCK';
    }
    return 'IN_STOCK';
  }
  return totalQuantity > 5 ? 'IN_STOCK' : totalQuantity > 0 ? 'LOW_STOCK' : 'OUT_OF_STOCK';
}

export async function listPublishedProducts(filters?: {
  category?: unknown;
  q?: unknown;
  page?: number;
  limit?: number;
}): Promise<PublishedCatalogueResult> {
  const categoryFilter = sanitizeCategoryQuery(filters?.category);
  const searchFilter = sanitizeSearchQuery(filters?.q);
  const page = Math.max(1, Math.floor(filters?.page ?? 1));
  const limit = Math.min(500, Math.max(1, Math.floor(filters?.limit ?? 300)));
  const offset = (page - 1) * limit;

  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    const filtered = PUBLIC_DEMO_PRODUCTS.filter((record) => {
      if (categoryFilter && categoryFilter !== 'All' && record.category !== categoryFilter) {
        return false;
      }
      if (searchFilter.length > 0) {
        const haystack = [
          record.name,
          record.sku,
          record.category,
          record.subtitle,
          record.searchMetadata.searchableText,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(searchFilter)) {
          return false;
        }
      }
      return true;
    });

    const sliced = filtered.slice(offset, offset + limit);
    return {
      products: sliced,
      total: filtered.length,
      page,
      limit,
      source: 'static-demo-fallback',
      isDemoCatalogue: true,
    };
  }

  const conditions = [eq(products.workflowState, 'PUBLISHED'), eq(products.archived, false)];

  const [{ liveNonDemoCount }] = await db
    .select({ liveNonDemoCount: sql<number>`count(*)::int` })
    .from(products)
    .where(
      and(
        eq(products.workflowState, 'PUBLISHED'),
        eq(products.archived, false),
        eq(products.isDemo, false)
      )
    );

  if (Number(liveNonDemoCount ?? 0) > 0) {
    conditions.push(eq(products.isDemo, false));
  }

  if (categoryFilter && categoryFilter !== 'All') {
    const catRow = await db
      .select({ id: productCategories.id })
      .from(productCategories)
      .where(eq(productCategories.name, categoryFilter))
      .limit(1);

    if (!catRow[0]) {
      return {
        products: [],
        total: 0,
        page,
        limit,
        source: 'neon-postgresql',
        isDemoCatalogue: false,
      };
    }
    conditions.push(eq(products.categoryId, catRow[0].id));
  }

  if (searchFilter.length > 0) {
    const pattern = `%${searchFilter}%`;
    const searchExpr = or(
      ilike(products.name, pattern),
      ilike(products.sku, pattern),
      ilike(products.subtitle, pattern),
      ilike(products.searchableText, pattern)
    );
    if (searchExpr) {
      conditions.push(searchExpr);
    }
  }

  const whereClause = and(...conditions);

  const [{ totalCount }] = await db
    .select({ totalCount: sql<number>`count(*)::int` })
    .from(products)
    .where(whereClause);

  const productRows = await db
    .select({
      product: products,
      categoryName: productCategories.name,
    })
    .from(products)
    .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
    .where(whereClause)
    .orderBy(desc(products.featured), asc(products.name))
    .limit(limit)
    .offset(offset);

  if (productRows.length === 0) {
    return {
      products: [],
      total: totalCount ?? 0,
      page,
      limit,
      source: 'neon-postgresql',
      isDemoCatalogue: false,
    };
  }

  const productIds = productRows.map((r) => r.product.id);
  const [imageRows, variantRows, inventoryRows] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.productId, productIds))
      .orderBy(asc(productVariants.sortOrder)),
    db.select().from(inventory).where(inArray(inventory.productId, productIds)),
  ]);

  const inventoryByVariant = new Map(inventoryRows.map((row) => [row.variantId, row]));

  const projected: PublicProduct[] = productRows.map(({ product, categoryName }) => {
    const imgs = imageRows
      .filter((img) => img.productId === product.id)
      .map((img) => ({
        id: img.id,
        url: img.url,
        alt: img.alt,
        aspectRatio: (img.aspectRatio as '4:3' | '16:9' | '1:1') ?? '4:3',
        isPrimary: img.isPrimary,
        ...(img.usageRightsStatus === 'LICENSED' && img.source ? { source: img.source } : {}),
        ...(img.usageRightsStatus === 'LICENSED' && img.rightsEvidence
          ? { licence: img.rightsEvidence }
          : {}),
      }));

    const vars = variantRows
      .filter((v) => v.productId === product.id)
      .map((v) => {
        const inv = inventoryByVariant.get(v.id);
        return {
          id: v.id,
          sku: v.sku,
          label: v.label,
          optionName: v.optionName,
          optionValue: v.optionValue,
          priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
          salePriceGbp: v.salePriceGbp !== null ? Number(v.salePriceGbp) : null,
          inventoryQuantity: inv?.quantity ?? 0,
          availability: (inv?.availability ?? v.availability) as ProductAvailability,
        };
      });

    const prodInv = inventoryRows.filter((i) => i.productId === product.id);
    const totalQuantity = prodInv.reduce((acc, i) => acc + i.quantity, 0);
    const isEnquiryOnly = product.enquiryOnly || product.priceGbp === null;
    const overallAvailability = deriveOverallAvailability(
      product.isDemo,
      prodInv,
      vars.map((v) => v.availability)
    );
    const publicSpecs = sanitizePublicSpecifications(product.specifications);

    // Run through strict PublicProduct projection to guarantee no governance fields escape
    return toPublicProduct({
      id: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      subtitle: product.subtitle,
      category: categoryName as ProductCategory,
      description: product.description,
      details: product.details,
      specifications: publicSpecs,
      materialsAndComposition: product.materialsAndComposition,
      currency: 'GBP',
      priceGbp: product.priceGbp !== null ? Number(product.priceGbp) : null,
      salePriceGbp: product.salePriceGbp !== null ? Number(product.salePriceGbp) : null,
      enquiryOnly: isEnquiryOnly,
      images: imgs,
      variants: vars,
      inventory: {
        totalQuantity,
        lowStockThreshold: prodInv[0]?.lowStockThreshold ?? 5,
        trackInventory: prodInv.some((i) => i.trackInventory),
        availability: overallAvailability,
      },
      searchMetadata: {
        keywords: product.searchKeywords,
        tags: product.searchTags,
        materialSummary: product.materialSummary,
        searchableText: product.searchableText,
      },
      seoMetadata: {
        metaTitle: product.seoTitle,
        metaDescription: product.seoDescription,
        canonicalSlug: product.slug,
        noIndex: product.seoNoIndex,
      },
      isDemo: product.isDemo,
      featured: product.featured,
      publicComplianceNotice: product.publicComplianceNotice,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      complianceReview: {
        productName: product.name,
        sku: product.sku,
        ingredientsAndComposition: product.materialsAndComposition,
        productCategory: categoryName as ProductCategory,
        productDescription: product.description,
        retailPrice: product.priceGbp !== null ? Number(product.priceGbp) : null,
        productImages: imgs.map((i) => i.url),
        workflowState: 'PUBLISHED',
        reviewerUid: 'verified-in-db',
        reviewerName: null,
        reviewDate: 'verified-in-db',
      },
    });
  });

  return {
    products: projected,
    total: totalCount ?? projected.length,
    page,
    limit,
    source: 'neon-postgresql',
    isDemoCatalogue: projected.length > 0 && projected.every((p) => p.isDemo),
  };
}

export async function getPublishedProductBySlug(slug: string): Promise<{
  product: PublicProduct | null;
  source: 'neon-postgresql' | 'static-demo-fallback';
  isDemoItem: boolean;
}> {
  const cleanSlug = slug.trim().toLowerCase();
  const db = getDb();

  if (!db || !isDatabaseConfigured()) {
    const match = PUBLIC_DEMO_PRODUCTS.find((item) => item.slug.toLowerCase() === cleanSlug) ?? null;
    return {
      product: match,
      source: 'static-demo-fallback',
      isDemoItem: Boolean(match?.isDemo),
    };
  }

  const rows = await db
    .select({
      product: products,
      categoryName: productCategories.name,
    })
    .from(products)
    .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
    .where(and(eq(products.slug, cleanSlug), eq(products.workflowState, 'PUBLISHED'), eq(products.archived, false)))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return { product: null, source: 'neon-postgresql', isDemoItem: false };
  }

  const [imageRows, variantRows, inventoryRows] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, row.product.id))
      .orderBy(asc(productImages.sortOrder)),
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, row.product.id))
      .orderBy(asc(productVariants.sortOrder)),
    db.select().from(inventory).where(eq(inventory.productId, row.product.id)),
  ]);

  const inventoryByVariant = new Map(inventoryRows.map((i) => [i.variantId, i]));
  const totalQuantity = inventoryRows.reduce((acc, i) => acc + i.quantity, 0);

  const detailPublicSpecs = sanitizePublicSpecifications(row.product.specifications);
  const detailAvailability = deriveOverallAvailability(
    row.product.isDemo,
    inventoryRows,
    variantRows.map((v) => v.availability)
  );

  const projected = toPublicProduct({
    id: row.product.id,
    slug: row.product.slug,
    sku: row.product.sku,
    name: row.product.name,
    brand: row.product.brand,
    subtitle: row.product.subtitle,
    category: row.categoryName as ProductCategory,
    description: row.product.description,
    details: row.product.details,
    specifications: detailPublicSpecs,
    materialsAndComposition: row.product.materialsAndComposition,
    currency: 'GBP',
    priceGbp: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
    salePriceGbp: row.product.salePriceGbp !== null ? Number(row.product.salePriceGbp) : null,
    enquiryOnly: row.product.enquiryOnly || row.product.priceGbp === null,
    images: imageRows.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      aspectRatio: (img.aspectRatio as '4:3' | '16:9' | '1:1') ?? '4:3',
      isPrimary: img.isPrimary,
      ...(img.usageRightsStatus === 'LICENSED' && img.source ? { source: img.source } : {}),
      ...(img.usageRightsStatus === 'LICENSED' && img.rightsEvidence
        ? { licence: img.rightsEvidence }
        : {}),
    })),
    variants: variantRows.map((v) => {
      const inv = inventoryByVariant.get(v.id);
      return {
        id: v.id,
        sku: v.sku,
        label: v.label,
        optionName: v.optionName,
        optionValue: v.optionValue,
        priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
        salePriceGbp: v.salePriceGbp !== null ? Number(v.salePriceGbp) : null,
        inventoryQuantity: inv?.quantity ?? 0,
        availability: (inv?.availability ?? v.availability) as ProductAvailability,
      };
    }),
    inventory: {
      totalQuantity,
      lowStockThreshold: inventoryRows[0]?.lowStockThreshold ?? 5,
      trackInventory: inventoryRows.some((i) => i.trackInventory),
      availability: detailAvailability,
    },
    searchMetadata: {
      keywords: row.product.searchKeywords,
      tags: row.product.searchTags,
      materialSummary: row.product.materialSummary,
      searchableText: row.product.searchableText,
    },
    seoMetadata: {
      metaTitle: row.product.seoTitle,
      metaDescription: row.product.seoDescription,
      canonicalSlug: row.product.slug,
      noIndex: row.product.seoNoIndex,
    },
    isDemo: row.product.isDemo,
    featured: row.product.featured,
    publicComplianceNotice: row.product.publicComplianceNotice,
    createdAt: row.product.createdAt.toISOString(),
    updatedAt: row.product.updatedAt.toISOString(),
    complianceReview: {
      productName: row.product.name,
      sku: row.product.sku,
      ingredientsAndComposition: row.product.materialsAndComposition,
      productCategory: row.categoryName as ProductCategory,
      productDescription: row.product.description,
      retailPrice: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
      productImages: imageRows.map((i) => i.url),
      workflowState: 'PUBLISHED',
      reviewerUid: 'verified-in-db',
      reviewerName: null,
      reviewDate: 'verified-in-db',
    },
  });

  return {
    product: projected,
    source: 'neon-postgresql',
    isDemoItem: row.product.isDemo,
  };
}
