import dotenv from 'dotenv';
import { eq } from 'drizzle-orm';
import { PUBLIC_DEMO_PRODUCTS } from '../shared/demoCatalogue.ts';
import { getDb } from './client.ts';
import {
  governanceAuditLog,
  governanceReviews,
  inventory,
  productCategories,
  productImages,
  products,
  productVariants,
  stagingImports,
} from './schema.ts';

dotenv.config();

/**
 * Explicit Development-Only Idempotent Seed Script.
 *
 * SAFETY RULES:
 * - Refuses to execute in `NODE_ENV=production` so demo items never seed production.
 * - Uses idempotent `onConflictDoNothing` inserts.
 * - Staging records always remain `PENDING_REVIEW` and `publicationBlocked = true`.
 */
async function seedDevelopmentDatabase(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    console.error('Blocked: db:seed:dev must never run against NODE_ENV=production.');
    process.exit(1);
  }

  const db = getDb();
  if (!db) {
    console.error('Seed aborted: DATABASE_URL is not configured with a Neon PostgreSQL URL.');
    process.exit(1);
  }

  console.log('Seeding development Neon database with non-controlled demo merchandise...');

  const categories = Array.from(new Set(PUBLIC_DEMO_PRODUCTS.map((p) => p.category)));
  for (let i = 0; i < categories.length; i++) {
    const name = categories[i];
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await db
      .insert(productCategories)
      .values({ slug, name, sortOrder: i })
      .onConflictDoNothing({ target: productCategories.slug });
  }

  for (const item of PUBLIC_DEMO_PRODUCTS) {
    const catSlug = item.category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const [cat] = await db
      .select()
      .from(productCategories)
      .where(eq(productCategories.slug, catSlug))
      .limit(1);

    if (!cat) continue;

    await db
      .insert(products)
      .values({
        categoryId: cat.id,
        slug: item.slug,
        sku: item.sku,
        name: item.name,
        subtitle: item.subtitle,
        description: item.description,
        details: item.details,
        materialsAndComposition: item.materialsAndComposition,
        currency: 'GBP',
        priceGbp: item.priceGbp !== null ? item.priceGbp.toFixed(2) : null,
        salePriceGbp: item.salePriceGbp !== null ? item.salePriceGbp.toFixed(2) : null,
        searchKeywords: item.searchMetadata.keywords,
        searchTags: item.searchMetadata.tags,
        materialSummary: item.searchMetadata.materialSummary,
        searchableText: item.searchMetadata.searchableText,
        seoTitle: item.seoMetadata.metaTitle,
        seoDescription: item.seoMetadata.metaDescription,
        seoNoIndex: item.seoMetadata.noIndex,
        workflowState: 'PUBLISHED',
        isDemo: true,
        featured: item.featured,
        publicComplianceNotice: item.publicComplianceNotice,
      })
      .onConflictDoNothing({ target: products.sku });

    const [insertedProduct] = await db
      .select()
      .from(products)
      .where(eq(products.sku, item.sku))
      .limit(1);

    if (!insertedProduct) continue;

    for (let idx = 0; idx < item.images.length; idx++) {
      const img = item.images[idx];
      await db
        .insert(productImages)
        .values({
          productId: insertedProduct.id,
          url: img.url,
          alt: img.alt,
          aspectRatio: img.aspectRatio,
          isPrimary: img.isPrimary,
          sortOrder: idx,
        })
        .onConflictDoNothing();
    }

    for (let idx = 0; idx < item.variants.length; idx++) {
      const variant = item.variants[idx];
      await db
        .insert(productVariants)
        .values({
          productId: insertedProduct.id,
          sku: variant.sku,
          label: variant.label,
          optionName: variant.optionName,
          optionValue: variant.optionValue,
          priceGbp: variant.priceGbp !== null ? variant.priceGbp.toFixed(2) : null,
          salePriceGbp: variant.salePriceGbp != null ? variant.salePriceGbp.toFixed(2) : null,
          availability: variant.availability,
          sortOrder: idx,
        })
        .onConflictDoNothing({ target: productVariants.sku });

      const [insertedVariant] = await db
        .select()
        .from(productVariants)
        .where(eq(productVariants.sku, variant.sku))
        .limit(1);

      if (insertedVariant) {
        await db
          .insert(inventory)
          .values({
            productId: insertedProduct.id,
            variantId: insertedVariant.id,
            quantity: variant.inventoryQuantity,
            lowStockThreshold: item.inventory.lowStockThreshold,
            trackInventory: item.inventory.trackInventory,
            availability: variant.availability,
          })
          .onConflictDoNothing({ target: inventory.variantId });
      }
    }

    await db
      .insert(governanceReviews)
      .values({
        productId: insertedProduct.id,
        workflowState: 'PUBLISHED',
        legalEligibilityVerified: true,
        controlledSubstanceCleared: true,
        reviewNotes: 'Development seed demo merchandise item.',
        reviewedAt: new Date(),
      })
      .onConflictDoNothing({ target: governanceReviews.productId });

    await db.insert(governanceAuditLog).values({
      productId: insertedProduct.id,
      actorRole: 'COMPLIANCE_REVIEWER',
      action: 'DEV_SEED_PUBLISHED',
      fromState: 'APPROVED',
      toState: 'PUBLISHED',
      reason: 'Development database seed initialization.',
    });
  }

  await db
    .insert(stagingImports)
    .values({
      stagingCode: 'STG-DEV-001',
      importBatchId: 'BATCH-DEV-SEED',
      sourceReference: 'Development Seed Sheet #01',
      productName: 'Waxed Canvas Forager Utility Apron (Dev Staging)',
      proposedSku: 'SB-STG-APRON-101',
      ingredientsAndComposition: 'Waxed cotton canvas, vegetable-tanned leather straps',
      categoryName: 'Apparel',
      productDescription: 'Staged apparel item held pending textile safety labelling review.',
      retailPriceGbp: '48.00',
      workflowState: 'PENDING_REVIEW',
      publicationBlocked: true,
      complianceChecklistComplete: false,
      holdingReason: 'Pending UK textile care-label compliance sign-off.',
      isDemo: true,
    })
    .onConflictDoNothing({ target: stagingImports.stagingCode });

  console.log('Development seed completed.');
}

seedDevelopmentDatabase().catch((err) => {
  console.error('Development seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
