import crypto from 'crypto';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { evaluateProductCompleteness } from '../../acquisition/completeness.ts';
import { detectDuplicatesInBatch, type DeduplicationComparable } from '../../acquisition/deduplication.ts';
import { PHASE4_SOURCE_INSPECTION_LEDGER } from '../../acquisition/fixtures/testFixtures.ts';
import { normalizeAcquisitionRecord, normalizeProductName, slugifyValue } from '../../acquisition/normalizer.ts';
import type {
  DuplicateResolutionStatus,
  ImageRightsStatus,
  ImportBatchMetrics,
  ProductCompletenessReport,
  RawAcquisitionRecord,
  SupplierVerificationStatus,
} from '../../acquisition/types.ts';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import {
  catalogueImportBatches,
  catalogueSuppliers,
  governanceAuditLog,
  governanceReviews,
  inventory,
  productCategories,
  productImages,
  products,
  productVariants,
  stagedCatalogueImages,
  stagedCatalogueProducts,
  stagedCatalogueVariants,
  stagedDuplicateCandidates,
} from '../../db/schema.ts';
import type { UserRole } from '../../shared/types.ts';

export interface AcquisitionActor {
  uid: string;
  email: string;
  role: UserRole;
}

function assertDbConfigured() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }
  return db;
}

function makeBatchCode(): string {
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `IMP-${stamp}-${rand}`;
}

function makeStagingCode(sku: string): string {
  const clean = sku.replace(/[^A-Z0-9-]/g, '').slice(0, 18);
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `STG4-${clean}-${rand}`;
}

export async function getAcquisitionOverview() {
  const db = assertDbConfigured();

  const [
    batchSums,
    stagedRows,
    variantStats,
    categoryRows,
    openDupCount,
    complianceQueueCount,
    rightsQueueCount,
    pricingQueueCount,
    readyCount,
  ] = await Promise.all([
    db
      .select({
        batchesTotal: sql<number>`count(*)::int`,
        discoveredTotal: sql<number>`coalesce(sum(${catalogueImportBatches.recordsDiscovered}), 0)::int`,
      })
      .from(catalogueImportBatches),
    db
      .select({
        total: sql<number>`count(*)::int`,
        restricted: sql<number>`count(*) filter (where ${stagedCatalogueProducts.isRestrictedExcluded} = true)::int`,
        missingInfo: sql<number>`count(*) filter (where ${stagedCatalogueProducts.completenessStatus} in ('MISSING', 'PARTIAL', 'REQUIRES_VERIFICATION'))::int`,
        promotedParents: sql<number>`count(*) filter (where ${stagedCatalogueProducts.promotedProductId} is not null)::int`,
      })
      .from(stagedCatalogueProducts),
    db
      .select({
        totalVariants: sql<number>`count(*)::int`,
      })
      .from(stagedCatalogueVariants),
    db.select().from(productCategories),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(stagedDuplicateCandidates)
      .where(eq(stagedDuplicateCandidates.resolutionStatus, 'OPEN')),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(stagedCatalogueProducts)
      .where(
        and(
          eq(stagedCatalogueProducts.isRestrictedExcluded, false),
          inArray(stagedCatalogueProducts.complianceStatus, [
            'PENDING_REVIEW',
            'NEEDS_LEGAL_EVIDENCE',
          ])
        )
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(stagedCatalogueProducts)
      .where(
        and(
          eq(stagedCatalogueProducts.isRestrictedExcluded, false),
          inArray(stagedCatalogueProducts.rightsReviewStatus, [
            'REQUIRES_VERIFICATION',
            'MISSING_EVIDENCE',
            'RESTRICTED',
          ])
        )
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(stagedCatalogueProducts)
      .where(
        and(
          eq(stagedCatalogueProducts.isRestrictedExcluded, false),
          inArray(stagedCatalogueProducts.pricingReviewStatus, [
            'MISSING_PRICE',
            'PENDING_REVIEW',
          ])
        )
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(stagedCatalogueProducts)
      .where(
        and(
          eq(stagedCatalogueProducts.isRestrictedExcluded, false),
          eq(stagedCatalogueProducts.completenessStatus, 'COMPLETE'),
          eq(stagedCatalogueProducts.complianceStatus, 'CLEARED_LAWFUL_MERCHANDISE'),
          eq(stagedCatalogueProducts.rightsReviewStatus, 'CLEARED')
        )
      ),
  ]);

  const parentCategoriesCount = categoryRows.filter((c) => !c.parentId).length;
  const subcategoriesCount = categoryRows.filter((c) => Boolean(c.parentId)).length;

  return {
    summary: {
      totalEligibleDiscovered: Number(batchSums[0]?.discoveredTotal ?? 0),
      totalBatches: Number(batchSums[0]?.batchesTotal ?? 0),
      importedProducts: Number(stagedRows[0]?.total ?? 0),
      parentProducts: Number(stagedRows[0]?.total ?? 0) - Number(stagedRows[0]?.restricted ?? 0),
      promotedProducts: Number(stagedRows[0]?.promotedParents ?? 0),
      variantsCount: Number(variantStats[0]?.totalVariants ?? 0),
      categoriesCount: parentCategoriesCount,
      subcategoriesCount,
      missingInformationCount: Number(stagedRows[0]?.missingInfo ?? 0),
      duplicateCandidatesCount: Number(openDupCount[0]?.count ?? 0),
      complianceReviewQueueCount: Number(complianceQueueCount[0]?.count ?? 0),
      rightsReviewQueueCount: Number(rightsQueueCount[0]?.count ?? 0),
      pricingReviewQueueCount: Number(pricingQueueCount[0]?.count ?? 0),
      publicationReadyCount: Number(readyCount[0]?.count ?? 0),
      restrictedExcludedCount: Number(stagedRows[0]?.restricted ?? 0),
    },
    sourceInspectionLedger: PHASE4_SOURCE_INSPECTION_LEDGER,
  };
}

export interface RunBatchImportParams {
  sourceName: string;
  sourceUrl?: string;
  sourceType?: string;
  sourceRightsStatus?: string;
  sourceFormat?: ImportBatchMetrics['sourceFormat'];
  sourceRowsCount?: number;
  preMappingErrors?: Array<{ sourceReference: string; sku?: string; error: string }>;
  records: RawAcquisitionRecord[];
  actor: AcquisitionActor | null;
  dryRun?: boolean;
  atomicRollbackOnError?: boolean;
  autoPublishEligibleMerch?: boolean;
}

export interface BatchDryRunPreviewItem {
  productName: string;
  proposedSku: string;
  originalSourceRef: string;
  primaryCategory: string;
  subcategory: string;
  variantCount: number;
  imageCount: number;
  proposedGbpPrice: number | null;
  priceStatus: string;
  complianceStatus: string;
  rightsReviewStatus: string;
  completenessStatus: string;
  missingFields: string[];
  unmappedFieldCount: number;
}

export interface BatchImportOutcome {
  ok: boolean;
  batchCode: string;
  dryRun: boolean;
  rolledBack: boolean;
  recordsDiscovered: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsSkipped: number;
  recordsFailed: number;
  recordsRestrictedExcluded: number;
  duplicateCandidatesCreated: number;
  publishedCount: number;
  publishedProductIds: string[];
  metrics: ImportBatchMetrics;
  previewRecords: BatchDryRunPreviewItem[];
  errors: Array<{ sourceReference: string; sku?: string; error: string }>;
}

/**
 * Idempotent, transactional acquisition importer.
 *
 * - Normalises every record cleanly and computes deterministic contentHash
 * - Re-running with the exact same `originalSourceRef` + `contentHash` increments `recordsSkipped` (zero duplicates)
 * - Materially updated `originalSourceRef` updates existing staging record, resets state to PENDING_REVIEW, and appends changeHistory
 * - Runs duplicate detection against other staged records without discarding either source
 * - Supports `atomicRollbackOnError` to roll back the entire transaction on any validation failure
 * - Emits full 18-metric `ImportBatchMetrics` distinguishing source rows, parent products, variants, categories, images, and holds
 */
export async function runAcquisitionImportBatch(
  params: RunBatchImportParams
): Promise<BatchImportOutcome> {
  const startedAtMs = Date.now();
  const batchCode = makeBatchCode();
  const dryRun = Boolean(params.dryRun);
  const atomicRollback = Boolean(params.atomicRollbackOnError);
  const sourceFormat: ImportBatchMetrics['sourceFormat'] =
    params.sourceFormat ?? (params.sourceType === 'FIXTURE_TEST' || params.sourceType === 'NON_PRODUCTION_TEST_FIXTURE' ? 'FIXTURE' : 'JSON');

  const errorLog: Array<{ sourceReference: string; sku?: string; error: string }> = [
    ...(params.preMappingErrors ?? []),
  ];
  const normalisedList: Array<{
    raw: RawAcquisitionRecord;
    norm: NonNullable<ReturnType<typeof normalizeAcquisitionRecord>['record']>;
  }> = [];
  let recordsRestrictedExcluded = 0;

  for (const raw of params.records) {
    const outcome = normalizeAcquisitionRecord(raw);
    if (!outcome.ok || !outcome.record) {
      errorLog.push({
        sourceReference: raw.originalSourceRef || '(missing source ref)',
        sku: raw.proposedSku,
        error: outcome.errors.join(' '),
      });
      continue;
    }
    if (outcome.record.isRestrictedExcluded) {
      recordsRestrictedExcluded++;
    }
    normalisedList.push({ raw, norm: outcome.record });
  }

  const eligibleProductRecords = normalisedList.filter((e) => !e.norm.isRestrictedExcluded).length;
  const parentProducts = normalisedList.length;
  const variantsCount = normalisedList.reduce((acc, e) => acc + e.norm.variants.length, 0);
  const imagesCount = normalisedList.reduce((acc, e) => acc + e.norm.images.length, 0);
  const categoriesCount = new Set(normalisedList.map((e) => e.norm.primaryCategory).filter(Boolean)).size;
  const missingFieldsCount = normalisedList.filter(
    (e) =>
      e.norm.completenessStatus === 'MISSING' ||
      e.norm.completenessStatus === 'PARTIAL' ||
      e.norm.completenessReport.missingFields.length > 0
  ).length;
  const complianceHoldsCount = normalisedList.filter(
    (e) =>
      e.norm.complianceStatus === 'NEEDS_LEGAL_EVIDENCE' ||
      e.norm.complianceStatus === 'RESTRICTED_EXCLUDED_SCREENING'
  ).length;
  const imageRightsHoldsCount = normalisedList.filter(
    (e) => !e.norm.isRestrictedExcluded && e.norm.rightsReviewStatus !== 'CLEARED'
  ).length;
  const pricingHoldsCount = normalisedList.filter(
    (e) =>
      !e.norm.isRestrictedExcluded &&
      (e.norm.priceStatus === 'MISSING' || e.norm.priceStatus === 'SOURCE_NON_GBP_NEEDS_REVIEW')
  ).length;

  const sourceRowsCount = params.sourceRowsCount ?? params.records.length;

  const previewRecords: BatchDryRunPreviewItem[] = dryRun
    ? normalisedList.slice(0, 50).map(({ norm }) => ({
        productName: norm.productName,
        proposedSku: norm.proposedSku,
        originalSourceRef: norm.originalSourceRef,
        primaryCategory: norm.primaryCategory,
        subcategory: norm.subcategory,
        variantCount: norm.variants.length,
        imageCount: norm.images.length,
        proposedGbpPrice: norm.proposedGbpPrice,
        priceStatus: norm.priceStatus,
        complianceStatus: norm.complianceStatus,
        rightsReviewStatus: norm.rightsReviewStatus,
        completenessStatus: norm.completenessStatus,
        missingFields: norm.completenessReport.missingFields,
        unmappedFieldCount: Object.keys(norm.rawSourceMetadata ?? {}).filter(
          (k) =>
            k !== 'sourceRowNumber' &&
            k !== 'sourceFormat' &&
            k !== 'redactedRestrictedSource'
        ).length,
      }))
    : [];

  const buildMetrics = (overrides: Partial<ImportBatchMetrics>): ImportBatchMetrics => ({
    sourceFormat,
    sourceRowsCount,
    eligibleProductRecords,
    parentProducts,
    variantsCount,
    categoriesCount,
    imagesCount,
    importedRecords: 0,
    createdCount: 0,
    updatedCount: 0,
    skippedCount: 0,
    duplicateCandidatesCreated: 0,
    validationErrorsCount: errorLog.length,
    missingFieldsCount,
    complianceHoldsCount,
    imageRightsHoldsCount,
    pricingHoldsCount,
    databasePersistenceVerified: false,
    importDurationMs: Math.max(1, Date.now() - startedAtMs),
    ...overrides,
  });

  if (atomicRollback && errorLog.length > 0) {
    return {
      ok: false,
      batchCode,
      dryRun,
      rolledBack: true,
      recordsDiscovered: sourceRowsCount,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      recordsFailed: errorLog.length,
      recordsRestrictedExcluded,
      duplicateCandidatesCreated: 0,
      publishedCount: 0,
      publishedProductIds: [],
      metrics: buildMetrics({ databasePersistenceVerified: false }),
      previewRecords,
      errors: errorLog,
    };
  }

  if (dryRun) {
    return {
      ok: errorLog.length === 0,
      batchCode,
      dryRun: true,
      rolledBack: false,
      recordsDiscovered: sourceRowsCount,
      recordsCreated: normalisedList.length,
      recordsUpdated: 0,
      recordsSkipped: 0,
      recordsFailed: errorLog.length,
      recordsRestrictedExcluded,
      duplicateCandidatesCreated: 0,
      publishedCount: 0,
      publishedProductIds: [],
      metrics: buildMetrics({
        createdCount: normalisedList.length,
        importedRecords: 0,
        databasePersistenceVerified: false,
      }),
      previewRecords,
      errors: errorLog,
    };
  }

  const db = assertDbConfigured();
  let recordsCreated = 0;
  let recordsUpdated = 0;
  let recordsSkipped = 0;
  let duplicateCandidatesCreated = 0;
  const publishedProductIds: string[] = [];
  const candidateAutoPublishIds: string[] = [];

  await db.transaction(async (tx) => {
    const [batchRow] = await tx
      .insert(catalogueImportBatches)
      .values({
        batchCode,
        sourceName: params.sourceName,
        sourceUrl: params.sourceUrl ?? '',
        sourceType: params.sourceType ?? 'AUTHORISED_SUPPLIER_FEED',
        sourceRightsStatus: params.sourceRightsStatus ?? 'REQUIRES_VERIFICATION',
        importedByUserId: params.actor?.uid ?? null,
        importedByEmail: params.actor?.email ?? 'cli-acquisition',
        recordsDiscovered: sourceRowsCount,
        recordsCreated: 0,
        recordsUpdated: 0,
        recordsSkipped: 0,
        recordsFailed: errorLog.length,
        recordsRestrictedExcluded,
        reviewStatus: 'PENDING_REVIEW',
        errorLog,
        summaryNotes: `Batch imported from ${params.sourceName} (${sourceFormat}). All records default to PENDING_REVIEW / isolated staging.`,
      })
      .returning();

    // Preload existing staged products & variants for idempotency and duplicate detection
    const existingProducts = await tx.select().from(stagedCatalogueProducts);
    const existingVariants = await tx.select().from(stagedCatalogueVariants);

    const existingBySourceRef = new Map(existingProducts.map((p) => [p.originalSourceRef, p]));
    const variantsByStagedId = new Map<string, typeof existingVariants>();
    for (const v of existingVariants) {
      const list = variantsByStagedId.get(v.stagedProductId) ?? [];
      list.push(v);
      variantsByStagedId.set(v.stagedProductId, list);
    }

    const comparablePool: DeduplicationComparable[] = existingProducts.map((p) => ({
      id: p.id,
      originalSourceRef: p.originalSourceRef,
      productName: p.productName,
      normalizedName: p.normalizedName,
      brand: p.brand,
      proposedSku: p.proposedSku,
      supplierProductRef: p.supplierProductRef,
      primaryCategory: p.primaryCategory,
      proposedGbpPrice: p.proposedGbpPrice !== null ? Number(p.proposedGbpPrice) : null,
      supplierName: p.supplierName,
      variants: (variantsByStagedId.get(p.id) ?? []).map((v) => ({
        sku: v.sku,
        variantName: v.variantName,
        optionValues: v.optionValues,
      })),
    }));

    const supplierCache = new Map<string, string>();
    const now = new Date();
    const actorEmail = params.actor?.email ?? 'cli-acquisition';

    for (const entry of normalisedList) {
      const norm = entry.norm!;
      let supplierId: string | null = null;
      if (norm.supplierName) {
        const supSlug = slugifyValue(norm.supplierName);
        if (supplierCache.has(supSlug)) {
          supplierId = supplierCache.get(supSlug)!;
        } else {
          const [existingSup] = await tx
            .select()
            .from(catalogueSuppliers)
            .where(eq(catalogueSuppliers.slug, supSlug))
            .limit(1);
          if (existingSup) {
            supplierId = existingSup.id;
          } else {
            const [createdSup] = await tx
              .insert(catalogueSuppliers)
              .values({
                slug: supSlug,
                name: norm.supplierName,
                website: norm.supplierWebsite,
                contactReference: norm.supplierContactRef,
                supportingDocumentation: norm.supportingDocumentation,
                verificationStatus: norm.sourceVerificationStatus,
                lastVerificationDate: norm.supplierLastVerifiedAt,
              })
              .returning();
            supplierId = createdSup.id;
          }
          supplierCache.set(supSlug, supplierId);
        }
      }

      const existing = existingBySourceRef.get(norm.originalSourceRef);
      if (existing && existing.contentHash === norm.contentHash) {
        recordsSkipped++;
        continue;
      }

      let stagedProductId: string;
      const historyEntry = {
        timestamp: now.toISOString(),
        actorEmail,
        batchCode,
        action: existing ? 'IMPORT_UPDATED' : 'IMPORT_CREATED',
        summary: norm.isRestrictedExcluded
          ? `Restricted screening exclusion recorded (${norm.complianceScreeningNotes})`
          : `Staged under ${norm.workflowState} with completeness=${norm.completenessStatus}`,
      };

      if (existing) {
        recordsUpdated++;
        const nextHistory = [...(existing.changeHistory ?? []), historyEntry];
        await tx
          .update(stagedCatalogueProducts)
          .set({
            importBatchId: batchRow.id,
            supplierId,
            productName: norm.productName,
            normalizedName: norm.normalizedName,
            brand: norm.brand,
            productType: norm.productType,
            parentProductRef: norm.parentProductRef,
            proposedSlug: norm.proposedSlug,
            proposedSku: norm.proposedSku,
            supplierProductRef: norm.supplierProductRef,
            sourceUrl: norm.sourceUrl,
            sourceName: norm.sourceName,
            workflowState: norm.workflowState,
            publicationBlocked: true,
            primaryCategory: norm.primaryCategory,
            subcategory: norm.subcategory,
            additionalCategories: norm.additionalCategories,
            tags: norm.tags,
            collections: norm.collections,
            attributes: norm.attributes,
            authorisedSourceDescription: norm.authorisedSourceDescription,
            originalFactualInfo: norm.originalFactualInfo,
            storefrontDescription: norm.storefrontDescription,
            shortDescription: norm.shortDescription,
            fullDescription: norm.fullDescription,
            keyFeatures: norm.keyFeatures,
            specifications: norm.specifications,
            ingredientsAndComposition: norm.ingredientsAndComposition,
            usageOrCareInstructions: norm.usageOrCareInstructions,
            warnings: norm.warnings,
            storageInfo: norm.storageInfo,
            additionalNotes: norm.additionalNotes,
            sourcePrice: norm.sourcePrice !== null ? norm.sourcePrice.toFixed(2) : null,
            sourceCurrency: norm.sourceCurrency,
            originalPrice: norm.originalPrice !== null ? norm.originalPrice.toFixed(2) : null,
            discountedPrice: norm.discountedPrice !== null ? norm.discountedPrice.toFixed(2) : null,
            priceStatus: norm.priceStatus,
            proposedGbpPrice: norm.proposedGbpPrice !== null ? norm.proposedGbpPrice.toFixed(2) : null,
            pricingReviewStatus: norm.pricingReviewStatus,
            priceLastVerifiedAt: norm.priceLastVerifiedAt,
            supplierName: norm.supplierName,
            supplierWebsite: norm.supplierWebsite,
            supplierContactRef: norm.supplierContactRef,
            supportingDocumentation: norm.supportingDocumentation,
            sourceVerificationStatus: norm.sourceVerificationStatus,
            supplierLastVerifiedAt: norm.supplierLastVerifiedAt,
            inventorySource: norm.inventorySource,
            lowStockThreshold: norm.lowStockThreshold,
            lastInventoryUpdate: norm.lastInventoryUpdate,
            seoTitle: norm.seoTitle,
            metaDescription: norm.metaDescription,
            canonicalUrl: norm.canonicalUrl,
            structuredAttributes: norm.structuredAttributes,
            indexingStatus: norm.indexingStatus,
            isRestrictedExcluded: norm.isRestrictedExcluded,
            complianceStatus: norm.complianceStatus,
            complianceScreeningNotes: norm.complianceScreeningNotes,
            rightsReviewStatus: norm.rightsReviewStatus,
            completenessStatus: norm.completenessStatus,
            completenessReport: norm.completenessReport as unknown as Record<string, unknown>,
            contentHash: norm.contentHash,
            isFixture: norm.isFixture,
            rawSourceMetadata: norm.rawSourceMetadata,
            changeHistory: nextHistory,
            updatedAt: now,
          })
          .where(eq(stagedCatalogueProducts.id, existing.id));

        await tx
          .delete(stagedCatalogueVariants)
          .where(eq(stagedCatalogueVariants.stagedProductId, existing.id));
        await tx
          .delete(stagedCatalogueImages)
          .where(eq(stagedCatalogueImages.stagedProductId, existing.id));

        stagedProductId = existing.id;
      } else {
        recordsCreated++;
        const [inserted] = await tx
          .insert(stagedCatalogueProducts)
          .values({
            stagingCode: makeStagingCode(norm.proposedSku),
            importBatchId: batchRow.id,
            supplierId,
            productName: norm.productName,
            normalizedName: norm.normalizedName,
            brand: norm.brand,
            productType: norm.productType,
            parentProductRef: norm.parentProductRef,
            proposedSlug: norm.proposedSlug,
            proposedSku: norm.proposedSku,
            supplierProductRef: norm.supplierProductRef,
            originalSourceRef: norm.originalSourceRef,
            sourceUrl: norm.sourceUrl,
            sourceName: norm.sourceName,
            workflowState: norm.workflowState,
            publicationBlocked: true,
            primaryCategory: norm.primaryCategory,
            subcategory: norm.subcategory,
            additionalCategories: norm.additionalCategories,
            tags: norm.tags,
            collections: norm.collections,
            attributes: norm.attributes,
            authorisedSourceDescription: norm.authorisedSourceDescription,
            originalFactualInfo: norm.originalFactualInfo,
            storefrontDescription: norm.storefrontDescription,
            shortDescription: norm.shortDescription,
            fullDescription: norm.fullDescription,
            keyFeatures: norm.keyFeatures,
            specifications: norm.specifications,
            ingredientsAndComposition: norm.ingredientsAndComposition,
            usageOrCareInstructions: norm.usageOrCareInstructions,
            warnings: norm.warnings,
            storageInfo: norm.storageInfo,
            additionalNotes: norm.additionalNotes,
            sourcePrice: norm.sourcePrice !== null ? norm.sourcePrice.toFixed(2) : null,
            sourceCurrency: norm.sourceCurrency,
            originalPrice: norm.originalPrice !== null ? norm.originalPrice.toFixed(2) : null,
            discountedPrice: norm.discountedPrice !== null ? norm.discountedPrice.toFixed(2) : null,
            priceStatus: norm.priceStatus,
            proposedGbpPrice: norm.proposedGbpPrice !== null ? norm.proposedGbpPrice.toFixed(2) : null,
            pricingReviewStatus: norm.pricingReviewStatus,
            priceLastVerifiedAt: norm.priceLastVerifiedAt,
            supplierName: norm.supplierName,
            supplierWebsite: norm.supplierWebsite,
            supplierContactRef: norm.supplierContactRef,
            supportingDocumentation: norm.supportingDocumentation,
            sourceVerificationStatus: norm.sourceVerificationStatus,
            supplierLastVerifiedAt: norm.supplierLastVerifiedAt,
            inventorySource: norm.inventorySource,
            lowStockThreshold: norm.lowStockThreshold,
            lastInventoryUpdate: norm.lastInventoryUpdate,
            seoTitle: norm.seoTitle,
            metaDescription: norm.metaDescription,
            canonicalUrl: norm.canonicalUrl,
            structuredAttributes: norm.structuredAttributes,
            indexingStatus: norm.indexingStatus,
            isRestrictedExcluded: norm.isRestrictedExcluded,
            complianceStatus: norm.complianceStatus,
            complianceScreeningNotes: norm.complianceScreeningNotes,
            rightsReviewStatus: norm.rightsReviewStatus,
            completenessStatus: norm.completenessStatus,
            completenessReport: norm.completenessReport as unknown as Record<string, unknown>,
            contentHash: norm.contentHash,
            isFixture: norm.isFixture,
            rawSourceMetadata: norm.rawSourceMetadata,
            changeHistory: [historyEntry],
          })
          .returning();

        stagedProductId = inserted.id;
      }

      if (norm.variants.length > 0) {
        await tx.insert(stagedCatalogueVariants).values(
          norm.variants.map((v) => ({
            stagedProductId,
            variantExternalId: v.variantExternalId,
            variantName: v.variantName,
            optionValues: v.optionValues,
            sku: v.sku,
            supplierReference: v.supplierReference,
            priceGbp: v.priceGbp !== null ? v.priceGbp.toFixed(2) : null,
            sourceCurrency: v.sourceCurrency,
            stockStatus: v.stockStatus,
            inventoryQuantity: v.inventoryQuantity,
            variantImageRef: v.variantImageRef,
            weightGrams: v.weightGrams,
            dimensions: v.dimensions,
            active: v.active,
            sortOrder: v.sortOrder,
            rawSourceMetadata: v.rawSourceMetadata,
          }))
        );
      }

      if (norm.images.length > 0) {
        await tx.insert(stagedCatalogueImages).values(
          norm.images.map((img) => ({
            stagedProductId,
            imageReference: img.imageReference,
            imageUrl: img.imageUrl,
            imageRole: img.imageRole,
            displayOrder: img.displayOrder,
            altText: img.altText,
            source: img.source,
            usageRightsStatus: img.usageRightsStatus,
            rightsEvidence: img.rightsEvidence,
            variantSkuRef: img.variantSkuRef,
          }))
        );
      }

      // Duplicate detection (preserves both records without auto-discarding)
      if (!norm.isRestrictedExcluded) {
        const dupMatches = detectDuplicatesInBatch(norm, comparablePool);
        for (const { existing: peer, match } of dupMatches) {
          if (!peer.id || peer.id === stagedProductId) continue;
          const [existingPair] = await tx
            .select()
            .from(stagedDuplicateCandidates)
            .where(
              or(
                and(
                  eq(stagedDuplicateCandidates.primaryStagedId, peer.id),
                  eq(stagedDuplicateCandidates.candidateStagedId, stagedProductId)
                ),
                and(
                  eq(stagedDuplicateCandidates.primaryStagedId, stagedProductId),
                  eq(stagedDuplicateCandidates.candidateStagedId, peer.id)
                )
              )
            )
            .limit(1);

          if (!existingPair) {
            await tx.insert(stagedDuplicateCandidates).values({
              primaryStagedId: peer.id,
              candidateStagedId: stagedProductId,
              matchReasons: match.matchReasons,
              confidenceScore: match.confidenceScore,
              fieldDiffs: match.fieldDiffs,
              resolutionStatus: 'OPEN',
            });
            duplicateCandidatesCreated++;
          }
        }

        comparablePool.push({
          id: stagedProductId,
          originalSourceRef: norm.originalSourceRef,
          productName: norm.productName,
          normalizedName: norm.normalizedName,
          brand: norm.brand,
          proposedSku: norm.proposedSku,
          supplierProductRef: norm.supplierProductRef,
          primaryCategory: norm.primaryCategory,
          proposedGbpPrice: norm.proposedGbpPrice,
          supplierName: norm.supplierName,
          variants: norm.variants.map((v) => ({
            sku: v.sku,
            variantName: v.variantName,
            optionValues: v.optionValues,
          })),
        });

        if (
          params.autoPublishEligibleMerch &&
          !norm.isFixture &&
          norm.complianceStatus === 'CLEARED_LAWFUL_MERCHANDISE'
        ) {
          candidateAutoPublishIds.push(stagedProductId);
        }
      }
    }

    if (params.autoPublishEligibleMerch && candidateAutoPublishIds.length > 0) {
      for (const stagedPubId of candidateAutoPublishIds) {
        const pubRes = await publishOrPromoteStagedProductInTx(
          tx,
          stagedPubId,
          params.actor ?? {
            uid: '',
            email: 'automated-catalogue-importer',
            role: 'OWNER_ADMIN',
          },
          true
        );
        if (pubRes.ok && pubRes.productId) {
          publishedProductIds.push(pubRes.productId);
        }
      }
    }

    const finalMetrics = buildMetrics({
      importedRecords: recordsCreated + recordsUpdated,
      createdCount: recordsCreated,
      updatedCount: recordsUpdated,
      skippedCount: recordsSkipped,
      duplicateCandidatesCreated,
      databasePersistenceVerified: true,
      importDurationMs: Math.max(1, Date.now() - startedAtMs),
    });

    await tx
      .update(catalogueImportBatches)
      .set({
        recordsCreated,
        recordsUpdated,
        recordsSkipped,
        recordsFailed: errorLog.length,
        recordsRestrictedExcluded,
        reviewStatus: publishedProductIds.length > 0 ? 'CLEARED_MERCH_PUBLISHED' : 'PENDING_REVIEW',
        importMetrics: finalMetrics as unknown as Record<string, unknown>,
        completedAt: new Date(),
      })
      .where(eq(catalogueImportBatches.id, batchRow.id));

    await tx.insert(governanceAuditLog).values({
      entityType: 'ACQUISITION_BATCH',
      entityLabel: `${batchCode} (${params.sourceName})`,
      actorUserId: params.actor?.uid || null,
      actorEmail,
      actorRole: params.actor?.role ?? 'CATALOGUE_MANAGER',
      action: 'ACQUISITION_BATCH_IMPORTED',
      toState: publishedProductIds.length > 0 ? 'PUBLISHED' : 'PENDING_REVIEW',
      reason: `Format=${sourceFormat}, Rows=${sourceRowsCount}, Parents=${parentProducts}, Variants=${variantsCount}, Created=${recordsCreated}, Updated=${recordsUpdated}, Skipped=${recordsSkipped}, Restricted=${recordsRestrictedExcluded}, Published=${publishedProductIds.length}`,
      revisionSnapshot: {
        batchCode,
        sourceName: params.sourceName,
        duplicateCandidatesCreated,
        publishedCount: publishedProductIds.length,
        importMetrics: finalMetrics,
      },
    });
  });

  const committedMetrics = buildMetrics({
    importedRecords: recordsCreated + recordsUpdated,
    createdCount: recordsCreated,
    updatedCount: recordsUpdated,
    skippedCount: recordsSkipped,
    duplicateCandidatesCreated,
    databasePersistenceVerified: true,
    importDurationMs: Math.max(1, Date.now() - startedAtMs),
  });

  return {
    ok: true,
    batchCode,
    dryRun: false,
    rolledBack: false,
    recordsDiscovered: sourceRowsCount,
    recordsCreated,
    recordsUpdated,
    recordsSkipped,
    recordsFailed: errorLog.length,
    recordsRestrictedExcluded,
    duplicateCandidatesCreated,
    publishedCount: publishedProductIds.length,
    publishedProductIds,
    metrics: committedMetrics,
    previewRecords: [],
    errors: errorLog,
  };
}

export async function listStagedCatalogueProducts(params: {
  q?: string;
  completeness?: string;
  complianceStatus?: string;
  page: number;
  limit: number;
}) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];

  if (params.completeness && params.completeness !== 'ALL') {
    conditions.push(eq(stagedCatalogueProducts.completenessStatus, params.completeness as 'COMPLETE' | 'PARTIAL' | 'MISSING' | 'NOT_PROVIDED' | 'REQUIRES_VERIFICATION'));
  }
  if (params.complianceStatus && params.complianceStatus !== 'ALL') {
    conditions.push(eq(stagedCatalogueProducts.complianceStatus, params.complianceStatus));
  }
  if (params.q && params.q.trim()) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or(
      ilike(stagedCatalogueProducts.productName, pattern),
      ilike(stagedCatalogueProducts.proposedSku, pattern),
      ilike(stagedCatalogueProducts.supplierName, pattern),
      ilike(stagedCatalogueProducts.originalSourceRef, pattern)
    );
    if (expr) conditions.push(expr);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(stagedCatalogueProducts)
    .where(whereClause);

  const rows = await db
    .select()
    .from(stagedCatalogueProducts)
    .where(whereClause)
    .orderBy(desc(stagedCatalogueProducts.updatedAt), asc(stagedCatalogueProducts.productName))
    .limit(params.limit)
    .offset(offset);

  if (rows.length === 0) {
    return { items: [], total: Number(total ?? 0), page: params.page, limit: params.limit };
  }

  const ids = rows.map((r) => r.id);
  const [variants, images] = await Promise.all([
    db
      .select()
      .from(stagedCatalogueVariants)
      .where(inArray(stagedCatalogueVariants.stagedProductId, ids))
      .orderBy(asc(stagedCatalogueVariants.sortOrder)),
    db
      .select()
      .from(stagedCatalogueImages)
      .where(inArray(stagedCatalogueImages.stagedProductId, ids))
      .orderBy(asc(stagedCatalogueImages.displayOrder)),
  ]);

  const variantsMap = new Map<string, typeof variants>();
  for (const v of variants) {
    const arr = variantsMap.get(v.stagedProductId) ?? [];
    arr.push(v);
    variantsMap.set(v.stagedProductId, arr);
  }
  const imagesMap = new Map<string, typeof images>();
  for (const img of images) {
    const arr = imagesMap.get(img.stagedProductId) ?? [];
    arr.push(img);
    imagesMap.set(img.stagedProductId, arr);
  }

  return {
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
    items: rows.map((r) => ({
      ...r,
      sourcePrice: r.sourcePrice !== null ? Number(r.sourcePrice) : null,
      originalPrice: r.originalPrice !== null ? Number(r.originalPrice) : null,
      discountedPrice: r.discountedPrice !== null ? Number(r.discountedPrice) : null,
      proposedGbpPrice: r.proposedGbpPrice !== null ? Number(r.proposedGbpPrice) : null,
      priceLastVerifiedAt: r.priceLastVerifiedAt?.toISOString() ?? null,
      supplierLastVerifiedAt: r.supplierLastVerifiedAt?.toISOString() ?? null,
      lastInventoryUpdate: r.lastInventoryUpdate?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      variants: (variantsMap.get(r.id) ?? []).map((v) => ({
        ...v,
        priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
        createdAt: v.createdAt.toISOString(),
        updatedAt: v.updatedAt.toISOString(),
      })),
      images: (imagesMap.get(r.id) ?? []).map((img) => ({
        ...img,
        createdAt: img.createdAt.toISOString(),
      })),
    })),
  };
}

export async function updateStagedCatalogueProduct(
  id: string,
  updates: {
    storefrontDescription?: string;
    shortDescription?: string;
    proposedGbpPrice?: number | null;
    supplierName?: string;
    supportingDocumentation?: string;
    sourceVerificationStatus?: SupplierVerificationStatus;
    seoTitle?: string;
    metaDescription?: string;
    imageRightsUpdates?: Array<{ imageId: string; usageRightsStatus: ImageRightsStatus; rightsEvidence: string }>;
    reason: string;
  },
  actor: AcquisitionActor
) {
  const db = assertDbConfigured();

  return db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(stagedCatalogueProducts)
      .where(eq(stagedCatalogueProducts.id, id))
      .limit(1);

    if (!row) {
      return { ok: false as const, statusCode: 404, error: 'Staged product record not found.' };
    }
    if (row.isRestrictedExcluded) {
      return {
        ok: false as const,
        statusCode: 400,
        error: 'Restricted controlled-substance exclusions cannot be edited into commercial listings.',
      };
    }

    const now = new Date();
    const existingImages = await tx
      .select()
      .from(stagedCatalogueImages)
      .where(eq(stagedCatalogueImages.stagedProductId, id));
    const existingVariants = await tx
      .select()
      .from(stagedCatalogueVariants)
      .where(eq(stagedCatalogueVariants.stagedProductId, id));

    if (updates.imageRightsUpdates && updates.imageRightsUpdates.length > 0) {
      for (const imgUpd of updates.imageRightsUpdates) {
        await tx
          .update(stagedCatalogueImages)
          .set({
            usageRightsStatus: imgUpd.usageRightsStatus,
            rightsEvidence: imgUpd.rightsEvidence,
          })
          .where(
            and(
              eq(stagedCatalogueImages.id, imgUpd.imageId),
              eq(stagedCatalogueImages.stagedProductId, id)
            )
          );
      }
    }

    const updatedImages = await tx
      .select()
      .from(stagedCatalogueImages)
      .where(eq(stagedCatalogueImages.stagedProductId, id));

    const nextStorefrontDesc = updates.storefrontDescription ?? row.storefrontDescription;
    const nextShortDesc = updates.shortDescription ?? row.shortDescription;
    const nextFullDesc = nextStorefrontDesc || row.fullDescription;
    const nextPrice =
      updates.proposedGbpPrice !== undefined
        ? updates.proposedGbpPrice
        : row.proposedGbpPrice !== null
          ? Number(row.proposedGbpPrice)
          : null;
    const nextPriceStatus = nextPrice !== null ? 'VERIFIED_GBP' : row.priceStatus;
    const nextPricingReview = nextPrice !== null ? 'PENDING_REVIEW' : 'MISSING_PRICE';
    const nextSupplierName = updates.supplierName ?? row.supplierName;
    const nextSupportingDocs = updates.supportingDocumentation ?? row.supportingDocumentation;
    const nextSupplierStatus = updates.sourceVerificationStatus ?? row.sourceVerificationStatus;
    const nextSeoTitle = updates.seoTitle ?? row.seoTitle;
    const nextMetaDescription = updates.metaDescription ?? row.metaDescription;

    let nextRightsStatus: 'REQUIRES_VERIFICATION' | 'CLEARED' | 'MISSING_EVIDENCE' | 'RESTRICTED' =
      'REQUIRES_VERIFICATION';
    if (updatedImages.length === 0) {
      nextRightsStatus = 'MISSING_EVIDENCE';
    } else if (updatedImages.some((i) => i.usageRightsStatus === 'PROHIBITED_UNLICENSED')) {
      nextRightsStatus = 'RESTRICTED';
    } else if (
      updatedImages.every(
        (i) =>
          (i.usageRightsStatus === 'LICENSED' ||
            i.usageRightsStatus === 'OWNER_CREATED' ||
            i.usageRightsStatus === 'SUPPLIER_AUTHORISED') &&
          i.rightsEvidence.trim().length >= 5
      )
    ) {
      nextRightsStatus = 'CLEARED';
    }

    const completeness = evaluateProductCompleteness({
      productName: row.productName,
      brand: row.brand,
      proposedSku: row.proposedSku,
      originalSourceRef: row.originalSourceRef,
      primaryCategory: row.primaryCategory,
      subcategory: row.subcategory,
      authorisedSourceDescription: row.authorisedSourceDescription,
      storefrontDescription: nextStorefrontDesc,
      shortDescription: nextShortDesc,
      fullDescription: nextFullDesc,
      ingredientsAndComposition: row.ingredientsAndComposition,
      variants: existingVariants.map((v) => ({
        variantExternalId: v.variantExternalId,
        variantName: v.variantName,
        optionValues: v.optionValues,
        sku: v.sku,
        supplierReference: v.supplierReference,
        priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
        sourceCurrency: v.sourceCurrency,
        stockStatus: v.stockStatus,
        inventoryQuantity: v.inventoryQuantity,
        variantImageRef: v.variantImageRef,
        weightGrams: v.weightGrams,
        dimensions: v.dimensions,
        active: v.active,
        sortOrder: v.sortOrder,
        rawSourceMetadata: v.rawSourceMetadata ?? {},
      })),
      proposedGbpPrice: nextPrice,
      priceStatus: nextPriceStatus,
      images: updatedImages.map((img) => ({
        imageReference: img.imageReference,
        imageUrl: img.imageUrl,
        imageRole: img.imageRole,
        displayOrder: img.displayOrder,
        altText: img.altText,
        source: img.source,
        usageRightsStatus: img.usageRightsStatus,
        rightsEvidence: img.rightsEvidence,
        variantSkuRef: img.variantSkuRef,
      })),
      supplierName: nextSupplierName,
      supportingDocumentation: nextSupportingDocs,
      sourceVerificationStatus: nextSupplierStatus,
      isRestrictedExcluded: false,
      complianceStatus: row.complianceStatus,
      seoTitle: nextSeoTitle,
      metaDescription: nextMetaDescription,
      proposedSlug: row.proposedSlug,
    });

    const nextHistory = [
      ...(row.changeHistory ?? []),
      {
        timestamp: now.toISOString(),
        actorEmail: actor.email,
        action: 'STAGED_METADATA_UPDATED',
        summary: updates.reason,
      },
    ];

    await tx
      .update(stagedCatalogueProducts)
      .set({
        storefrontDescription: nextStorefrontDesc,
        shortDescription: nextShortDesc,
        fullDescription: nextFullDesc,
        proposedGbpPrice: nextPrice !== null ? nextPrice.toFixed(2) : null,
        priceStatus: nextPriceStatus,
        pricingReviewStatus: nextPricingReview,
        supplierName: nextSupplierName,
        supportingDocumentation: nextSupportingDocs,
        sourceVerificationStatus: nextSupplierStatus,
        seoTitle: nextSeoTitle,
        metaDescription: nextMetaDescription,
        rightsReviewStatus: nextRightsStatus,
        completenessStatus: completeness.overall,
        completenessReport: completeness as unknown as Record<string, unknown>,
        workflowState: 'PENDING_REVIEW',
        publicationBlocked: true,
        changeHistory: nextHistory,
        updatedAt: now,
      })
      .where(eq(stagedCatalogueProducts.id, id));

    await tx.insert(governanceAuditLog).values({
      entityType: 'ACQUISITION_STAGED_PRODUCT',
      entityLabel: `${row.productName} (${row.proposedSku})`,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'STAGED_PRODUCT_EDITED',
      fromState: row.workflowState,
      toState: 'PENDING_REVIEW',
      reason: updates.reason,
    });

    return { ok: true as const, statusCode: 200, completeness };
  });
}

export async function listStagedVariantsReview(params: {
  q?: string;
  page: number;
  limit: number;
}) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;

  const allVariantSkus = await db
    .select({
      sku: stagedCatalogueVariants.sku,
      stagedProductId: stagedCatalogueVariants.stagedProductId,
    })
    .from(stagedCatalogueVariants);

  const skuCountMap = new Map<string, Set<string>>();
  for (const row of allVariantSkus) {
    const parents = skuCountMap.get(row.sku) ?? new Set<string>();
    parents.add(row.stagedProductId);
    skuCountMap.set(row.sku, parents);
  }

  const conditions = [];
  if (params.q && params.q.trim()) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or(
      ilike(stagedCatalogueVariants.variantName, pattern),
      ilike(stagedCatalogueVariants.sku, pattern),
      ilike(stagedCatalogueProducts.productName, pattern)
    );
    if (expr) conditions.push(expr);
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(stagedCatalogueVariants)
    .innerJoin(
      stagedCatalogueProducts,
      eq(stagedCatalogueVariants.stagedProductId, stagedCatalogueProducts.id)
    )
    .where(whereClause);

  const rows = await db
    .select({
      variant: stagedCatalogueVariants,
      parent: stagedCatalogueProducts,
    })
    .from(stagedCatalogueVariants)
    .innerJoin(
      stagedCatalogueProducts,
      eq(stagedCatalogueVariants.stagedProductId, stagedCatalogueProducts.id)
    )
    .where(whereClause)
    .orderBy(asc(stagedCatalogueProducts.productName), asc(stagedCatalogueVariants.sortOrder))
    .limit(params.limit)
    .offset(offset);

  return {
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
    items: rows.map(({ variant, parent }) => {
      const parentPrice = parent.proposedGbpPrice !== null ? Number(parent.proposedGbpPrice) : null;
      const varPrice = variant.priceGbp !== null ? Number(variant.priceGbp) : null;
      const hasSkuConflict = (skuCountMap.get(variant.sku)?.size ?? 0) > 1;
      const hasPriceDiscrepancy =
        (parentPrice !== null && varPrice === null) ||
        (parentPrice === null && varPrice !== null) ||
        (parentPrice !== null && varPrice !== null && Math.abs(parentPrice - varPrice) > parentPrice * 0.5);

      return {
        id: variant.id,
        stagedProductId: parent.id,
        parentName: parent.productName,
        parentSku: parent.proposedSku,
        parentPriceGbp: parentPrice,
        variantName: variant.variantName,
        optionValues: variant.optionValues,
        sku: variant.sku,
        supplierReference: variant.supplierReference,
        priceGbp: varPrice,
        sourceCurrency: variant.sourceCurrency,
        stockStatus: variant.stockStatus,
        inventoryQuantity: variant.inventoryQuantity,
        variantImageRef: variant.variantImageRef,
        weightGrams: variant.weightGrams,
        dimensions: variant.dimensions,
        active: variant.active,
        hasSkuConflict,
        hasPriceDiscrepancy,
      };
    }),
  };
}

export async function listDuplicateCandidates(statusFilter = 'ALL') {
  const db = assertDbConfigured();
  const rows = await db
    .select()
    .from(stagedDuplicateCandidates)
    .where(
      statusFilter !== 'ALL'
        ? eq(stagedDuplicateCandidates.resolutionStatus, statusFilter as DuplicateResolutionStatus)
        : undefined
    )
    .orderBy(desc(stagedDuplicateCandidates.confidenceScore), desc(stagedDuplicateCandidates.createdAt));

  if (rows.length === 0) return { items: [] };

  const productIds = Array.from(
    new Set(rows.flatMap((r) => [r.primaryStagedId, r.candidateStagedId]))
  );
  const productsRows = await db
    .select()
    .from(stagedCatalogueProducts)
    .where(inArray(stagedCatalogueProducts.id, productIds));
  const productMap = new Map(productsRows.map((p) => [p.id, p]));

  return {
    items: rows.map((r) => {
      const primary = productMap.get(r.primaryStagedId);
      const candidate = productMap.get(r.candidateStagedId);
      return {
        id: r.id,
        matchReasons: r.matchReasons,
        confidenceScore: r.confidenceScore,
        fieldDiffs: r.fieldDiffs,
        resolutionStatus: r.resolutionStatus,
        resolvedByEmail: r.resolvedByEmail,
        resolutionNotes: r.resolutionNotes,
        resolvedAt: r.resolvedAt?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
        primary: primary
          ? {
              id: primary.id,
              stagingCode: primary.stagingCode,
              productName: primary.productName,
              proposedSku: primary.proposedSku,
              supplierName: primary.supplierName,
              originalSourceRef: primary.originalSourceRef,
              proposedGbpPrice: primary.proposedGbpPrice !== null ? Number(primary.proposedGbpPrice) : null,
              completenessStatus: primary.completenessStatus,
            }
          : null,
        candidate: candidate
          ? {
              id: candidate.id,
              stagingCode: candidate.stagingCode,
              productName: candidate.productName,
              proposedSku: candidate.proposedSku,
              supplierName: candidate.supplierName,
              originalSourceRef: candidate.originalSourceRef,
              proposedGbpPrice:
                candidate.proposedGbpPrice !== null ? Number(candidate.proposedGbpPrice) : null,
              completenessStatus: candidate.completenessStatus,
            }
          : null,
      };
    }),
  };
}

export async function resolveDuplicateCandidate(
  id: string,
  decision: 'MERGED' | 'RETAINED_SEPARATELY' | 'REJECTED_MATCH',
  notes: string,
  actor: AcquisitionActor
) {
  const db = assertDbConfigured();

  return db.transaction(async (tx) => {
    const [dup] = await tx
      .select()
      .from(stagedDuplicateCandidates)
      .where(eq(stagedDuplicateCandidates.id, id))
      .limit(1);

    if (!dup) {
      return { ok: false as const, statusCode: 404, error: 'Duplicate candidate record not found.' };
    }

    const now = new Date();
    await tx
      .update(stagedDuplicateCandidates)
      .set({
        resolutionStatus: decision,
        resolvedByUserId: actor.uid,
        resolvedByEmail: actor.email,
        resolutionNotes: notes,
        resolvedAt: now,
        updatedAt: now,
      })
      .where(eq(stagedDuplicateCandidates.id, id));

    if (decision === 'MERGED') {
      const [candidate] = await tx
        .select()
        .from(stagedCatalogueProducts)
        .where(eq(stagedCatalogueProducts.id, dup.candidateStagedId))
        .limit(1);
      if (candidate) {
        const nextHistory = [
          ...(candidate.changeHistory ?? []),
          {
            timestamp: now.toISOString(),
            actorEmail: actor.email,
            action: 'DUPLICATE_MERGED_ARCHIVE',
            summary: `Merged into primary record ${dup.primaryStagedId}: ${notes}`,
          },
        ];
        await tx
          .update(stagedCatalogueProducts)
          .set({
            workflowState: 'REJECTED',
            publicationBlocked: true,
            additionalNotes: `Merged into primary staged record (${dup.primaryStagedId}): ${notes}`,
            changeHistory: nextHistory,
            updatedAt: now,
          })
          .where(eq(stagedCatalogueProducts.id, candidate.id));
      }
    }

    await tx.insert(governanceAuditLog).values({
      entityType: 'DUPLICATE_CANDIDATE',
      entityLabel: id,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: `DUPLICATE_${decision}`,
      reason: notes,
      revisionSnapshot: {
        primaryStagedId: dup.primaryStagedId,
        candidateStagedId: dup.candidateStagedId,
      },
    });

    return { ok: true as const, statusCode: 200 };
  });
}

export async function listAcquisitionCategoryHierarchy() {
  const db = assertDbConfigured();
  const [cats, stagedAssignments, publishedCounts] = await Promise.all([
    db.select().from(productCategories).orderBy(asc(productCategories.sortOrder), asc(productCategories.name)),
    db
      .select({
        primaryCategory: stagedCatalogueProducts.primaryCategory,
        subcategory: stagedCatalogueProducts.subcategory,
        count: sql<number>`count(*)::int`,
      })
      .from(stagedCatalogueProducts)
      .groupBy(stagedCatalogueProducts.primaryCategory, stagedCatalogueProducts.subcategory),
    db
      .select({
        categoryId: products.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(products)
      .groupBy(products.categoryId),
  ]);

  const pubCountMap = new Map(publishedCounts.map((c) => [c.categoryId, Number(c.count)]));
  const normalizedPairs = cats.map((c) => ({
    id: c.id,
    name: c.name,
    norm: normalizeProductName(c.name).replace(/s$/, ''),
  }));

  const duplicateCategoryAlerts: Array<{ a: string; b: string; reason: string }> = [];
  for (let i = 0; i < normalizedPairs.length; i++) {
    for (let j = i + 1; j < normalizedPairs.length; j++) {
      if (normalizedPairs[i].norm === normalizedPairs[j].norm) {
        duplicateCategoryAlerts.push({
          a: normalizedPairs[i].name,
          b: normalizedPairs[j].name,
          reason: 'Singular/plural or normalised label overlap detected.',
        });
      }
    }
  }

  return {
    categories: cats.map((c) => ({
      id: c.id,
      parentId: c.parentId,
      slug: c.slug,
      name: c.name,
      description: c.description,
      active: c.active,
      productCount: pubCountMap.get(c.id) ?? 0,
    })),
    stagedTaxonomyBreakdown: stagedAssignments.map((s) => ({
      primaryCategory: s.primaryCategory,
      subcategory: s.subcategory || '(Unassigned subcategory)',
      stagedCount: Number(s.count),
    })),
    duplicateCategoryAlerts,
  };
}

export async function listImportBatches(params: { page: number; limit: number }) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(catalogueImportBatches);
  const rows = await db
    .select()
    .from(catalogueImportBatches)
    .orderBy(desc(catalogueImportBatches.startedAt))
    .limit(params.limit)
    .offset(offset);

  return {
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
    items: rows.map((b) => ({
      ...b,
      startedAt: b.startedAt.toISOString(),
      completedAt: b.completedAt.toISOString(),
    })),
  };
}

type DbTx = Parameters<Parameters<ReturnType<typeof assertDbConfigured>['transaction']>[0]>[0];

async function publishOrPromoteStagedProductInTx(
  tx: DbTx,
  stagedId: string,
  actor: AcquisitionActor,
  publishImmediately: boolean
): Promise<{ ok: boolean; statusCode: number; error?: string; productId?: string }> {
  const [staged] = await tx
    .select()
    .from(stagedCatalogueProducts)
    .where(eq(stagedCatalogueProducts.id, stagedId))
    .limit(1);

  if (!staged) {
    return { ok: false, statusCode: 404, error: 'Staged product record not found.' };
  }
  if (staged.isRestrictedExcluded || staged.complianceStatus === 'RESTRICTED_EXCLUDED_SCREENING') {
    return {
      ok: false,
      statusCode: 400,
      error: 'Restricted/prohibited screening records cannot be promoted to the product catalogue.',
    };
  }
  if (publishImmediately && staged.complianceStatus === 'NEEDS_LEGAL_EVIDENCE') {
    return {
      ok: false,
      statusCode: 400,
      error: 'Products requiring ingredient or legal dossier verification cannot be directly published.',
    };
  }
  if (staged.promotedProductId) {
    if (!publishImmediately) {
      return {
        ok: false,
        statusCode: 409,
        error: 'This staged record has already been promoted to compliance review.',
      };
    }
    return { ok: true, statusCode: 200, productId: staged.promotedProductId };
  }

  const openDuplicates = await tx
    .select({ id: stagedDuplicateCandidates.id })
    .from(stagedDuplicateCandidates)
    .where(
      and(
        eq(stagedDuplicateCandidates.resolutionStatus, 'OPEN'),
        or(
          eq(stagedDuplicateCandidates.primaryStagedId, staged.id),
          eq(stagedDuplicateCandidates.candidateStagedId, staged.id)
        )
      )
    )
    .limit(1);

  if (openDuplicates.length > 0) {
    return {
      ok: false,
      statusCode: 409,
      error: 'Resolve open duplicate candidate matches before promoting to catalogue.',
    };
  }

  const catSlug = slugifyValue(staged.primaryCategory);
  let [cat] = await tx
    .select()
    .from(productCategories)
    .where(eq(productCategories.slug, catSlug))
    .limit(1);

  if (!cat) {
    const [createdCat] = await tx
      .insert(productCategories)
      .values({
        slug: catSlug,
        name: staged.primaryCategory,
        description: `Category created during acquisition import from ${staged.sourceName}.`,
        active: true,
      })
      .returning();
    cat = createdCat;
  }

  // Ensure slug & SKU uniqueness against existing core products table
  let targetSlug = staged.proposedSlug;
  let targetSku = staged.proposedSku;
  const [slugCollision] = await tx
    .select({ id: products.id })
    .from(products)
    .where(eq(products.slug, targetSlug))
    .limit(1);
  if (slugCollision) {
    targetSlug = `${targetSlug.slice(0, 95)}-${crypto.randomBytes(2).toString('hex')}`;
  }
  const [skuCollision] = await tx
    .select({ id: products.id })
    .from(products)
    .where(eq(products.sku, targetSku))
    .limit(1);
  if (skuCollision) {
    targetSku = `${targetSku.slice(0, 28)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  }

  const now = new Date();
  const hasNumericPrice = staged.proposedGbpPrice !== null;
  const targetWorkflow = publishImmediately ? 'PUBLISHED' : 'PENDING_REVIEW';

  const [createdProduct] = await tx
    .insert(products)
    .values({
      categoryId: cat.id,
      slug: targetSlug,
      sku: targetSku,
      name: staged.productName,
      brand: staged.brand || 'Shroom Bros UK',
      productType: staged.productType,
      supplierProductRef: staged.supplierProductRef,
      originalSourceRef: staged.originalSourceRef,
      sourceName: staged.sourceName,
      subtitle: staged.shortDescription || staged.productName,
      shortDescription: staged.shortDescription,
      description: staged.storefrontDescription || staged.fullDescription || staged.authorisedSourceDescription || staged.productName,
      details: staged.keyFeatures,
      specifications: staged.specifications,
      materialsAndComposition: staged.ingredientsAndComposition || 'Non-ingestible physical retail merchandise.',
      usageInstructions: staged.usageOrCareInstructions,
      warnings: staged.warnings,
      storageInfo: staged.storageInfo,
      additionalNotes: staged.additionalNotes,
      currency: 'GBP',
      priceGbp: hasNumericPrice ? Number(staged.proposedGbpPrice).toFixed(2) : null,
      enquiryOnly: !hasNumericPrice,
      searchKeywords: [cat.name.toLowerCase(), targetSku.toLowerCase(), ...staged.tags.map((t) => t.toLowerCase())],
      searchTags: staged.tags.length > 0 ? staged.tags : [cat.name],
      materialSummary: (staged.ingredientsAndComposition || '').slice(0, 120),
      searchableText: `${staged.productName} ${staged.brand} ${staged.shortDescription} ${staged.storefrontDescription} ${cat.name} ${staged.tags.join(' ')}`,
      seoTitle: staged.seoTitle || `${staged.productName} | Shroom Bros UK`,
      seoDescription: staged.metaDescription || staged.shortDescription || staged.productName,
      seoNoIndex: !publishImmediately,
      workflowState: targetWorkflow,
      isDemo: staged.isFixture,
      featured: false,
      publicComplianceNotice: publishImmediately
        ? 'Verified non-ingestible UK retail merchandise.'
        : 'Pending mandatory human UK retail compliance approval.',
    })
    .returning();

  const stagedVars = await tx
    .select()
    .from(stagedCatalogueVariants)
    .where(eq(stagedCatalogueVariants.stagedProductId, staged.id))
    .orderBy(asc(stagedCatalogueVariants.sortOrder));

  if (stagedVars.length > 0) {
    for (const v of stagedVars) {
      const optionEntries = Object.entries(v.optionValues);
      let varSku = v.sku;
      const [varSkuCollision] = await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(eq(productVariants.sku, varSku))
        .limit(1);
      if (varSkuCollision) {
        varSku = `${varSku.slice(0, 28)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      }
      const varPriceRaw = v.priceGbp ?? staged.proposedGbpPrice;
      const [insertedVar] = await tx
        .insert(productVariants)
        .values({
          productId: createdProduct.id,
          sku: varSku,
          supplierRef: v.supplierReference,
          label: v.variantName,
          optionName: optionEntries.length > 0 ? optionEntries.map(([k]) => k).join(' / ') : 'Option',
          optionValue:
            optionEntries.length > 0 ? optionEntries.map(([, val]) => val).join(' / ') : v.variantName,
          priceGbp: varPriceRaw !== null ? Number(varPriceRaw).toFixed(2) : null,
          availability:
            v.stockStatus === 'IN_STOCK' || (v.inventoryQuantity !== null && v.inventoryQuantity > 0)
              ? 'IN_STOCK'
              : 'OUT_OF_STOCK',
          weightGrams: v.weightGrams,
          dimensions: v.dimensions || null,
          active: v.active,
          sortOrder: v.sortOrder,
        })
        .returning();

      await tx.insert(inventory).values({
        productId: createdProduct.id,
        variantId: insertedVar.id,
        quantity: v.inventoryQuantity ?? 0,
        lowStockThreshold: staged.lowStockThreshold,
        trackInventory: v.inventoryQuantity !== null,
        availability:
          v.stockStatus === 'IN_STOCK' || (v.inventoryQuantity !== null && v.inventoryQuantity > 0)
            ? 'IN_STOCK'
            : 'OUT_OF_STOCK',
      });
    }
  }

  const stagedImgs = await tx
    .select()
    .from(stagedCatalogueImages)
    .where(eq(stagedCatalogueImages.stagedProductId, staged.id))
    .orderBy(asc(stagedCatalogueImages.displayOrder));

  if (stagedImgs.length > 0) {
    const validImgs = stagedImgs.filter((img) => Boolean(img.imageUrl));
    if (validImgs.length > 0) {
      await tx.insert(productImages).values(
        validImgs.map((img, idx) => ({
          productId: createdProduct.id,
          url: img.imageUrl,
          alt: img.altText || staged.productName,
          imageRole: img.imageRole,
          source: img.source,
          usageRightsStatus: img.usageRightsStatus,
          rightsEvidence: img.rightsEvidence,
          isPrimary: idx === 0,
          sortOrder: img.displayOrder,
        }))
      );
    }
  }

  await tx.insert(governanceReviews).values({
    productId: createdProduct.id,
    reviewerUserId: publishImmediately && actor.uid ? actor.uid : null,
    workflowState: targetWorkflow,
    legalEligibilityVerified: publishImmediately,
    controlledSubstanceCleared: publishImmediately,
    reviewedAt: publishImmediately ? now : null,
    reviewNotes: publishImmediately
      ? `Cleared and published directly from acquisition record (${staged.stagingCode}) as non-ingestible physical merchandise.`
      : `Promoted from Phase 4 acquisition staging (${staged.stagingCode}). Awaiting human compliance approval.`,
  });

  await tx
    .update(stagedCatalogueProducts)
    .set({
      promotedProductId: createdProduct.id,
      updatedAt: now,
    })
    .where(eq(stagedCatalogueProducts.id, staged.id));

  await tx.insert(governanceAuditLog).values({
    entityType: 'PRODUCT',
    entityLabel: `${createdProduct.name} (${createdProduct.sku})`,
    productId: createdProduct.id,
    actorUserId: actor.uid || null,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: publishImmediately ? 'AUTO_PUBLISHED_ORDINARY_MERCHANDISE' : 'SUBMITTED_TO_STAGING',
    fromState: 'PENDING_REVIEW',
    toState: targetWorkflow,
    reason: publishImmediately
      ? `Direct-published cleared non-ingestible merchandise from acquisition record ${staged.stagingCode}.`
      : `Promoted from Phase 4 acquisition record ${staged.stagingCode} into PENDING_REVIEW compliance queue.`,
  });

  return { ok: true, statusCode: 201, productId: createdProduct.id };
}

/**
 * Promotes a non-restricted staged acquisition product into the core `products`
 * table (`PENDING_REVIEW` by default, or `PUBLISHED` when explicitly requested by OWNER_ADMIN
 * for cleared non-ingestible merchandise).
 */
export async function promoteStagedProductToReviewQueue(
  stagedId: string,
  actor: AcquisitionActor,
  options?: { publishImmediately?: boolean }
): Promise<{ ok: boolean; statusCode: number; error?: string; productId?: string }> {
  const db = assertDbConfigured();
  const publishImmediately = Boolean(options?.publishImmediately) && actor.role === 'OWNER_ADMIN';
  return db.transaction((tx) =>
    publishOrPromoteStagedProductInTx(tx, stagedId, actor, publishImmediately)
  );
}
