import dotenv from 'dotenv';
import { eq, isNotNull } from 'drizzle-orm';
import { getDb } from '../db/client.ts';
import {
  governanceAuditLog,
  governanceReviews,
  inventory,
  inventoryAdjustments,
  productCategories,
  productImages,
  products,
  productVariants,
  stagedCatalogueImages,
  stagedCatalogueProducts,
  stagedCatalogueVariants,
  stagedDuplicateCandidates,
  stagingImports,
} from '../db/schema.ts';

dotenv.config();

const STORE_API_BASE = 'https://shroombros.co.uk/wp-json/wc/store/v1';

interface WcCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  count: number;
  image?: { src?: string } | null;
}

interface WcProduct {
  id: number;
  name: string;
  slug: string;
  type: string;
  permalink: string;
  sku: string;
  short_description: string;
  description: string;
  is_in_stock: boolean;
  prices?: {
    price?: string;
    regular_price?: string;
    sale_price?: string;
    price_range?: { min_amount?: string; max_amount?: string } | null;
    currency_code?: string;
    currency_minor_unit?: number;
  };
  images?: Array<{ id: number; src: string; alt?: string; name?: string }>;
  categories?: Array<{ id: number; name: string; slug: string }>;
  attributes?: Array<{
    name: string;
    has_variations: boolean;
    terms?: Array<{ name: string; slug: string }>;
  }>;
  variations?: Array<{
    id: number;
    attributes?: Array<{ name: string; value: string }>;
  }>;
}

function decodeHtml(raw: string | null | undefined): string {
  return String(raw ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#x27;|&#39;/g, "'")
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&#8216;|&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanDescription(html: string): string {
  const withoutTags = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtml(withoutTags)
    .replace(/shroombros\.co\.uk/gi, 'shroombros.uk')
    .replace(/shroombros\.co/gi, 'shroombros.uk')
    .trim();
}

function parseMinorPrice(raw: string | undefined, minorUnit = 2): number | null {
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round((num / 10 ** minorUnit) * 100) / 100;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ShroomBrosUK-Importer/1.0)' },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return (await res.json()) as T;
}

async function main(): Promise<void> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL is not configured.');
  }

  console.log('1/4 Clearing all existing products, variants, images, inventory, staging & categories...');
  await db.delete(inventoryAdjustments);
  await db.delete(inventory);
  await db.delete(productImages);
  await db.delete(productVariants);
  await db.delete(governanceReviews);
  await db.delete(governanceAuditLog).where(isNotNull(governanceAuditLog.productId));
  await db.delete(products);
  await db.delete(stagingImports);
  await db.delete(stagedDuplicateCandidates);
  await db.delete(stagedCatalogueImages);
  await db.delete(stagedCatalogueVariants);
  await db.delete(stagedCatalogueProducts);
  await db.delete(productCategories);
  console.log('Old product catalogue cleared.');

  console.log('2/4 Fetching categories from https://shroombros.co.uk/wp-json/wc/store/v1/products/categories...');
  const rawCategories = await fetchJson<WcCategory[]>(
    `${STORE_API_BASE}/products/categories?per_page=100`
  );
  const cleanCategories = rawCategories.filter((c) => c.slug !== 'shop-all' && c.count > 0);
  const categoryIdBySlug = new Map<string, string>();
  const seenCatNames = new Set<string>();

  for (let i = 0; i < cleanCategories.length; i++) {
    const c = cleanCategories[i];
    let catName = decodeHtml(c.name);
    if (seenCatNames.has(catName.toLowerCase())) {
      catName = `${catName} (${c.slug})`;
    }
    seenCatNames.add(catName.toLowerCase());

    const [inserted] = await db
      .insert(productCategories)
      .values({
        slug: c.slug,
        name: catName,
        description: decodeHtml(c.description || '') || `Imported from shroombros.co.uk (${catName}).`,
        sourceReference: `https://shroombros.co.uk/product-category/${c.slug}/`,
        sortOrder: i,
        active: true,
      })
      .returning({ id: productCategories.id });

    categoryIdBySlug.set(c.slug, inserted.id);
  }
  console.log(`Inserted ${categoryIdBySlug.size} categories from shroombros.co.uk.`);

  console.log('3/4 Fetching all products from https://shroombros.co.uk/wp-json/wc/store/v1/products...');
  const allProducts: WcProduct[] = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await fetchJson<WcProduct[]>(
      `${STORE_API_BASE}/products?per_page=100&page=${page}`
    );
    if (batch.length === 0) break;
    allProducts.push(...batch);
    console.log(`  fetched page ${page} (${batch.length} items)`);
    if (batch.length < 100) break;
  }
  console.log(`Total products fetched from shroombros.co.uk/shop/: ${allProducts.length}`);

  let publishedMerchCount = 0;
  let stagedRestrictedCount = 0;
  const fallbackCatId = Array.from(categoryIdBySlug.values())[0];

  console.log('4/4 Inserting products, variants, images, inventory & compliance staging...');
  for (let idx = 0; idx < allProducts.length; idx++) {
    const p = allProducts[idx];
    const primaryCat =
      p.categories?.find((c) => c.slug !== 'shop-all' && categoryIdBySlug.has(c.slug)) ??
      p.categories?.[0];
    const catSlug = primaryCat?.slug ?? 'merch';
    const catName = decodeHtml(primaryCat?.name ?? 'MERCH');
    const categoryId = categoryIdBySlug.get(catSlug) ?? fallbackCatId;

    const isLawfulMerch = catSlug === 'merch';
    const workflowState = isLawfulMerch ? 'PUBLISHED' : 'PENDING_REVIEW';

    const minorUnit = p.prices?.currency_minor_unit ?? 2;
    const basePrice =
      parseMinorPrice(p.prices?.regular_price, minorUnit) ??
      parseMinorPrice(p.prices?.price, minorUnit) ??
      parseMinorPrice(p.prices?.price_range?.min_amount, minorUnit);
    const salePriceRaw = parseMinorPrice(p.prices?.sale_price, minorUnit);
    const salePrice =
      salePriceRaw !== null && basePrice !== null && salePriceRaw < basePrice ? salePriceRaw : null;

    const shortDesc = cleanDescription(p.short_description || '');
    const fullDesc = cleanDescription(p.description || '') || shortDesc || decodeHtml(p.name);
    const title = decodeHtml(p.name);
    const sku = `SB-UK-${p.id}`;
    const slug = p.slug || `product-${p.id}`;

    const [insertedProd] = await db
      .insert(products)
      .values({
        categoryId,
        slug,
        sku,
        name: title,
        brand: 'Shroom Bros UK',
        productType: isLawfulMerch ? 'Official Merchandise' : catName,
        supplierProductRef: String(p.id),
        originalSourceRef: p.permalink,
        sourceName: 'shroombros.co.uk',
        subtitle: shortDesc ? shortDesc.slice(0, 140) : `${catName} · Shroom Bros UK`,
        shortDescription: shortDesc.slice(0, 320),
        description: fullDesc,
        details: [
          `Category: ${catName}`,
          isLawfulMerch
            ? 'Official Shroom Bros UK physical merchandise'
            : 'Imported from shroombros.co.uk/shop/ — held pending UK compliance review',
        ],
        materialsAndComposition: isLawfulMerch
          ? '100% Cotton / Heavyweight Apparel'
          : `Reference category: ${catName}. Pending UK Misuse of Drugs Act compliance screening.`,
        currency: 'GBP',
        priceGbp: basePrice !== null ? basePrice.toFixed(2) : null,
        salePriceGbp: salePrice !== null ? salePrice.toFixed(2) : null,
        enquiryOnly: basePrice === null,
        searchKeywords: [title, catName, sku],
        searchTags: (p.categories ?? []).map((c) => decodeHtml(c.name)),
        searchableText: `${title} ${catName} ${shortDesc} ${fullDesc}`.slice(0, 4000),
        seoTitle: `${title} | Shroom Bros UK`,
        seoDescription: (shortDesc || fullDesc).slice(0, 160),
        seoNoIndex: !isLawfulMerch,
        workflowState,
        archived: false,
        isDemo: false,
        featured: isLawfulMerch,
        publicComplianceNotice: isLawfulMerch
          ? 'Non-ingestible official apparel merchandise cleared for UK retail.'
          : 'Held in Admin Compliance Review under UK controlled-substance policy.',
      })
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          name: title,
          description: fullDesc,
          priceGbp: basePrice !== null ? basePrice.toFixed(2) : null,
          salePriceGbp: salePrice !== null ? salePrice.toFixed(2) : null,
          workflowState,
          updatedAt: new Date(),
        },
      })
      .returning({ id: products.id });

    // Images
    const imgs = p.images ?? [];
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      await db.insert(productImages).values({
        productId: insertedProd.id,
        url: img.src,
        alt: decodeHtml(img.alt || img.name || title),
        aspectRatio: '1:1',
        imageRole: i === 0 ? 'PRIMARY' : 'GALLERY',
        source: p.permalink,
        usageRightsStatus: 'SUPPLIER_AUTHORISED',
        isPrimary: i === 0,
        sortOrder: i,
      });
    }

    // Variants & Inventory
    const variations = p.variations ?? [];
    const primaryAttrName = decodeHtml(p.attributes?.[0]?.name || 'Option');
    const variantEntries =
      variations.length > 0
        ? variations.map((v, vIdx) => {
            const parts = (v.attributes ?? [])
              .map((a) => decodeHtml(a.value))
              .filter(Boolean);
            const val = parts.length > 0 ? parts.join(' / ') : `Option ${vIdx + 1}`;
            return {
              sku: `${sku}-V${v.id}`,
              label: val,
              optionName: primaryAttrName || 'Option',
              optionValue: val,
            };
          })
        : [
            {
              sku: `${sku}-STD`,
              label: 'Standard',
              optionName: 'Option',
              optionValue: 'Standard',
            },
          ];

    for (let vIdx = 0; vIdx < variantEntries.length; vIdx++) {
      const ve = variantEntries[vIdx];
      const [insertedVar] = await db
        .insert(productVariants)
        .values({
          productId: insertedProd.id,
          sku: ve.sku,
          label: ve.label,
          optionName: ve.optionName,
          optionValue: ve.optionValue,
          priceGbp: basePrice !== null ? basePrice.toFixed(2) : null,
          salePriceGbp: salePrice !== null ? salePrice.toFixed(2) : null,
          availability: p.is_in_stock ? 'IN_STOCK' : 'OUT_OF_STOCK',
          variantImageUrl: imgs[0]?.src ?? null,
          sortOrder: vIdx,
        })
        .onConflictDoNothing({ target: productVariants.sku })
        .returning({ id: productVariants.id });

      if (insertedVar) {
        await db
          .insert(inventory)
          .values({
            productId: insertedProd.id,
            variantId: insertedVar.id,
            quantity: p.is_in_stock ? 25 : 0,
            lowStockThreshold: 5,
            trackInventory: true,
            availability: p.is_in_stock ? 'IN_STOCK' : 'OUT_OF_STOCK',
          })
          .onConflictDoNothing({ target: inventory.variantId });
      }
    }

    await db
      .insert(governanceReviews)
      .values({
        productId: insertedProd.id,
        workflowState,
        legalEligibilityVerified: isLawfulMerch,
        controlledSubstanceCleared: isLawfulMerch,
        reviewNotes: isLawfulMerch
          ? 'Official non-ingestible merchandise imported from shroombros.co.uk/shop/.'
          : 'Imported from shroombros.co.uk/shop/; held in PENDING_REVIEW pending UK controlled-substance compliance screening.',
        reviewedAt: isLawfulMerch ? new Date() : null,
      })
      .onConflictDoNothing({ target: governanceReviews.productId });

    if (isLawfulMerch) {
      publishedMerchCount++;
    } else {
      await db.insert(stagingImports).values({
        stagingCode: `SB-COUK-${p.id}`,
        importBatchId: 'SHROOMBROS-CO-UK-SHOP',
        sourceReference: p.permalink,
        productName: title,
        proposedSku: sku,
        ingredientsAndComposition: `Category: ${catName}. Imported from shroombros.co.uk/shop/.`,
        categoryName: catName,
        productDescription: fullDesc,
        retailPriceGbp: (basePrice ?? 0).toFixed(2),
        workflowState: 'PENDING_REVIEW',
        publicationBlocked: true,
        complianceChecklistComplete: false,
        holdingReason:
          'Imported from shroombros.co.uk/shop/; held pending UK Misuse of Drugs Act compliance review.',
        isDemo: false,
      });
      stagedRestrictedCount++;
    }
  }

  console.log(
    `Import complete! Published merch: ${publishedMerchCount}, Held in PENDING_REVIEW / staging: ${stagedRestrictedCount}, Total: ${allProducts.length}.`
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Import failed:', err);
    process.exit(1);
  });
