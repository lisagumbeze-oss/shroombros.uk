import { and, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import {
  governanceAuditLog,
  governanceReviews,
  productCategories,
  products,
  stagingImports,
} from '../../db/schema.ts';
import {
  applyMaterialComplianceEdit,
  createStagingImportRecord,
  transitionGovernanceState,
} from '../../shared/compliance.ts';
import type {
  GovernanceAuditEvent,
  GovernedProductRecord,
  GovernanceWorkflowState,
  ProductCategory,
  ProductComplianceReview,
  StagingProductImport,
  StagingValidationResult,
  UserRole,
} from '../../shared/types.ts';
import { sendAdminProductReviewNotification } from '../email/emailService.ts';

function assertDbConfigured() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }
  return db;
}

export async function listStagingQueueFromDb(): Promise<StagingProductImport[]> {
  const db = assertDbConfigured();
  const rows = await db
    .select()
    .from(stagingImports)
    .orderBy(desc(stagingImports.importedAt))
    .limit(100);

  return rows.map((row) => ({
    stagingId: row.stagingCode,
    importBatchId: row.importBatchId,
    importedAt: row.importedAt.toISOString(),
    importedByUid: row.importedByUserId ?? 'unassigned',
    sourceReference: row.sourceReference,
    productName: row.productName,
    proposedSku: row.proposedSku,
    ingredientsAndComposition: row.ingredientsAndComposition,
    productCategory: row.categoryName as ProductCategory,
    productDescription: row.productDescription,
    retailPriceGbp: Number(row.retailPriceGbp),
    productImages: row.productImages,
    workflowState: row.workflowState as StagingProductImport['workflowState'],
    reviewerUid: null,
    reviewDate: null,
    complianceChecklistComplete: row.complianceChecklistComplete,
    holdingReason: row.holdingReason,
    isDemo: row.isDemo,
  }));
}

export async function listComplianceLedgerFromDb(): Promise<ProductComplianceReview[]> {
  const db = assertDbConfigured();
  const rows = await db
    .select({
      product: products,
      categoryName: productCategories.name,
      review: governanceReviews,
    })
    .from(products)
    .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
    .leftJoin(governanceReviews, eq(governanceReviews.productId, products.id))
    .orderBy(desc(products.updatedAt))
    .limit(100);

  return rows.map(({ product, categoryName, review }) => ({
    productName: product.name,
    sku: product.sku,
    ingredientsAndComposition: product.materialsAndComposition,
    productCategory: categoryName as ProductCategory,
    productDescription: product.description,
    retailPrice: product.priceGbp !== null ? Number(product.priceGbp) : null,
    productImages: [],
    workflowState: (review?.workflowState ?? product.workflowState) as GovernanceWorkflowState,
    reviewerUid: review?.reviewerUserId ?? null,
    reviewerName: null,
    reviewDate: review?.reviewedAt ? review.reviewedAt.toISOString().slice(0, 10) : null,
    reviewNotes: review?.reviewNotes ?? undefined,
    lastMaterialEditAt: review?.lastMaterialEditAt?.toISOString(),
  }));
}

export async function stageImportRecordInDb(
  payload: unknown,
  actorUid: string
): Promise<StagingValidationResult> {
  const db = assertDbConfigured();
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { accepted: false, errors: ['Staging payload must be a JSON object.'] };
  }

  const input = payload as Record<string, unknown>;
  const validation = createStagingImportRecord({
    productName: typeof input.productName === 'string' ? input.productName : '',
    proposedSku: typeof input.proposedSku === 'string' ? input.proposedSku : '',
    ingredientsAndComposition:
      typeof input.ingredientsAndComposition === 'string' ? input.ingredientsAndComposition : '',
    productCategory: input.productCategory as ProductCategory,
    productDescription:
      typeof input.productDescription === 'string' ? input.productDescription : '',
    retailPriceGbp: Number(input.retailPriceGbp),
    sourceReference:
      typeof input.sourceReference === 'string' ? input.sourceReference : undefined,
    importedByUid: actorUid,
  });

  if (!validation.accepted || !validation.record) {
    return validation;
  }

  const record = validation.record;
  // Strictly enforce PENDING_REVIEW and publicationBlocked = true at PostgreSQL persistence layer
  await db.insert(stagingImports).values({
    stagingCode: record.stagingId,
    importBatchId: record.importBatchId,
    sourceReference: record.sourceReference,
    importedByUserId: null,
    productName: record.productName,
    proposedSku: record.proposedSku,
    ingredientsAndComposition: record.ingredientsAndComposition,
    categoryName: record.productCategory,
    productDescription: record.productDescription,
    retailPriceGbp: record.retailPriceGbp.toFixed(2),
    productImages: record.productImages,
    workflowState: 'PENDING_REVIEW',
    publicationBlocked: true,
    complianceChecklistComplete: false,
    holdingReason: record.holdingReason,
    isDemo: record.isDemo,
  });

  return validation;
}

export async function getAuditLogFromDb(productId?: string): Promise<GovernanceAuditEvent[]> {
  const db = assertDbConfigured();
  const baseQuery = db
    .select()
    .from(governanceAuditLog)
    .orderBy(desc(governanceAuditLog.createdAt))
    .limit(100);

  const rows = productId
    ? await db
        .select()
        .from(governanceAuditLog)
        .where(eq(governanceAuditLog.productId, productId))
        .orderBy(desc(governanceAuditLog.createdAt))
        .limit(100)
    : await baseQuery;

  return rows.map((row) => ({
    eventId: row.id,
    actorUid: row.actorUserId ?? 'system',
    actorRole: row.actorRole as UserRole,
    timestamp: row.createdAt.toISOString(),
    productId: row.productId ?? row.entityLabel ?? 'system',
    action: row.action as GovernanceAuditEvent['action'],
    fromState: (row.fromState ?? 'PENDING_REVIEW') as GovernanceWorkflowState,
    toState: (row.toState ?? 'PENDING_REVIEW') as GovernanceWorkflowState,
    reason: row.reason,
  }));
}

export async function transitionProductWorkflowInDb(params: {
  productId: string;
  targetState: GovernanceWorkflowState;
  actorUid: string;
  actorEmail?: string;
  actorRole: UserRole;
  reason: string;
}): Promise<{ ok: boolean; statusCode: number; error?: string; auditEvent?: GovernanceAuditEvent }> {
  const db = assertDbConfigured();

  const txResult = await db.transaction(async (tx) => {
    const rows = await tx
      .select({
        product: products,
        categoryName: productCategories.name,
        review: governanceReviews,
      })
      .from(products)
      .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
      .leftJoin(governanceReviews, eq(governanceReviews.productId, products.id))
      .where(eq(products.id, params.productId))
      .limit(1);

    const row = rows[0];
    if (!row) {
      return {
        ok: false as const,
        statusCode: 404,
        error: 'Governed product record not found.',
      };
    }

    const currentRecord: GovernedProductRecord = {
      id: row.product.id,
      slug: row.product.slug,
      sku: row.product.sku,
      name: row.product.name,
      subtitle: row.product.subtitle,
      category: row.categoryName as ProductCategory,
      description: row.product.description,
      details: row.product.details,
      materialsAndComposition: row.product.materialsAndComposition,
      currency: 'GBP',
      priceGbp: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
      salePriceGbp: row.product.salePriceGbp !== null ? Number(row.product.salePriceGbp) : null,
      images: [],
      variants: [],
      inventory: {
        totalQuantity: 0,
        lowStockThreshold: 5,
        trackInventory: true,
        availability: 'DEMO_ONLY',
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
        productImages: [],
        workflowState: (row.review?.workflowState ?? row.product.workflowState) as GovernanceWorkflowState,
        reviewerUid: row.review?.reviewerUserId ?? null,
        reviewerName: null,
        reviewDate: row.review?.reviewedAt ? row.review.reviewedAt.toISOString().slice(0, 10) : null,
        reviewNotes: row.review?.reviewNotes ?? '',
      },
    };

    if (
      params.targetState === 'PUBLISHED' &&
      row.review &&
      !row.review.legalEligibilityVerified
    ) {
      return {
        ok: false as const,
        statusCode: 400,
        error: 'Product cannot be published without verified human legal eligibility review.',
      };
    }

    const outcome = transitionGovernanceState({
      record: currentRecord,
      targetState: params.targetState,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      reason: params.reason,
    });

    if (!outcome.ok || !outcome.updatedRecord || !outcome.auditEvent) {
      return {
        ok: false as const,
        statusCode: outcome.forbidden ? 403 : 400,
        error: outcome.error ?? 'Transition rejected.',
      };
    }

    const now = new Date();
    const isApprovedDecision = params.targetState === 'APPROVED';

    await tx
      .update(products)
      .set({
        workflowState: params.targetState,
        seoNoIndex: params.targetState !== 'PUBLISHED',
        updatedAt: now,
      })
      .where(eq(products.id, row.product.id));

    if (row.review) {
      await tx
        .update(governanceReviews)
        .set({
          workflowState: params.targetState,
          reviewerUserId: isApprovedDecision ? params.actorUid : row.review.reviewerUserId,
          legalEligibilityVerified:
            isApprovedDecision
              ? true
              : params.targetState === 'REJECTED' || params.targetState === 'PENDING_REVIEW'
                ? false
                : row.review.legalEligibilityVerified,
          reviewNotes: outcome.auditEvent.reason,
          reviewedAt: isApprovedDecision || params.targetState === 'REJECTED' ? now : row.review.reviewedAt,
          updatedAt: now,
        })
        .where(eq(governanceReviews.id, row.review.id));
    } else {
      await tx.insert(governanceReviews).values({
        productId: row.product.id,
        reviewerUserId: isApprovedDecision ? params.actorUid : null,
        workflowState: params.targetState,
        legalEligibilityVerified: isApprovedDecision,
        controlledSubstanceCleared: isApprovedDecision,
        reviewNotes: outcome.auditEvent.reason,
        reviewedAt: isApprovedDecision ? now : null,
      });
    }

    const [insertedAudit] = await tx
      .insert(governanceAuditLog)
      .values({
        entityType: 'PRODUCT',
        entityLabel: `${row.product.name} (${row.product.sku})`,
        productId: row.product.id,
        actorUserId: params.actorUid,
        actorEmail: params.actorEmail ?? '',
        actorRole: params.actorRole,
        action: outcome.auditEvent.action,
        fromState: outcome.auditEvent.fromState,
        toState: outcome.auditEvent.toState,
        reason: outcome.auditEvent.reason,
        revisionSnapshot: {
          sku: row.product.sku,
          name: row.product.name,
          materialsAndComposition: row.product.materialsAndComposition,
          priceGbp: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
        },
      })
      .returning();

    return {
      ok: true as const,
      statusCode: 200,
      productName: row.product.name,
      sku: row.product.sku,
      auditEvent: {
        ...outcome.auditEvent,
        eventId: insertedAudit.id,
      },
    };
  });

  if (!txResult.ok) {
    return txResult;
  }

  // Send admin notification outside the DB transaction; email errors never roll back compliance state.
  try {
    await sendAdminProductReviewNotification({
      auditEventId: txResult.auditEvent.eventId,
      productId: params.productId,
      productName: txResult.productName,
      sku: txResult.sku,
      action: txResult.auditEvent.action,
      fromState: txResult.auditEvent.fromState,
      toState: txResult.auditEvent.toState,
      actorRole: params.actorRole,
      reason: params.reason,
    });
  } catch {
    // Outbox failure already logged or isolated; never fail primary transition
  }

  return {
    ok: true,
    statusCode: 200,
    auditEvent: txResult.auditEvent,
  };
}

export async function editMaterialComplianceFieldsInDb(params: {
  productId: string;
  updates: Partial<
    Pick<
      GovernedProductRecord,
      'name' | 'sku' | 'category' | 'description' | 'materialsAndComposition'
    >
  >;
  actorUid: string;
  actorRole: UserRole;
  reason: string;
}): Promise<{ ok: boolean; statusCode: number; error?: string; auditEvent?: GovernanceAuditEvent | null }> {
  const db = assertDbConfigured();

  return db.transaction(async (tx) => {
    const rows = await tx
      .select({
        product: products,
        categoryName: productCategories.name,
        review: governanceReviews,
      })
      .from(products)
      .innerJoin(productCategories, eq(products.categoryId, productCategories.id))
      .leftJoin(governanceReviews, eq(governanceReviews.productId, products.id))
      .where(eq(products.id, params.productId))
      .limit(1);

    const row = rows[0];
    if (!row) {
      return { ok: false, statusCode: 404, error: 'Product record not found.' };
    }

    const currentRecord: GovernedProductRecord = {
      id: row.product.id,
      slug: row.product.slug,
      sku: row.product.sku,
      name: row.product.name,
      subtitle: row.product.subtitle,
      category: row.categoryName as ProductCategory,
      description: row.product.description,
      details: row.product.details,
      materialsAndComposition: row.product.materialsAndComposition,
      currency: 'GBP',
      priceGbp: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
      salePriceGbp: row.product.salePriceGbp !== null ? Number(row.product.salePriceGbp) : null,
      images: [],
      variants: [],
      inventory: {
        totalQuantity: 0,
        lowStockThreshold: 5,
        trackInventory: true,
        availability: 'DEMO_ONLY',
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
        productImages: [],
        workflowState: (row.review?.workflowState ?? row.product.workflowState) as GovernanceWorkflowState,
        reviewerUid: row.review?.reviewerUserId ?? null,
        reviewerName: null,
        reviewDate: row.review?.reviewedAt ? row.review.reviewedAt.toISOString().slice(0, 10) : null,
        reviewNotes: row.review?.reviewNotes ?? '',
      },
    };

    const { updatedRecord, auditEvent } = applyMaterialComplianceEdit({
      record: currentRecord,
      updates: params.updates,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      reason: params.reason,
    });

    let nextCategoryId = row.product.categoryId;
    if (params.updates.category && params.updates.category !== row.categoryName) {
      const catRows = await tx
        .select({ id: productCategories.id })
        .from(productCategories)
        .where(eq(productCategories.name, params.updates.category))
        .limit(1);
      if (!catRows[0]) {
        return { ok: false, statusCode: 400, error: 'Invalid product category.' };
      }
      nextCategoryId = catRows[0].id;
    }

    const now = new Date();
    const nextState = updatedRecord.complianceReview.workflowState;

    await tx
      .update(products)
      .set({
        name: updatedRecord.name,
        sku: updatedRecord.sku,
        categoryId: nextCategoryId,
        description: updatedRecord.description,
        materialsAndComposition: updatedRecord.materialsAndComposition,
        workflowState: nextState,
        seoNoIndex: nextState !== 'PUBLISHED',
        updatedAt: now,
      })
      .where(eq(products.id, row.product.id));

    if (row.review) {
      await tx
        .update(governanceReviews)
        .set({
          workflowState: nextState,
          legalEligibilityVerified:
            nextState === 'PENDING_REVIEW' ? false : row.review.legalEligibilityVerified,
          lastMaterialEditAt: now,
          reviewNotes: updatedRecord.complianceReview.reviewNotes ?? row.review.reviewNotes,
          updatedAt: now,
        })
        .where(eq(governanceReviews.id, row.review.id));
    }

    let persistedAudit: GovernanceAuditEvent | null = null;
    if (auditEvent) {
      const [inserted] = await tx
        .insert(governanceAuditLog)
        .values({
          entityType: 'PRODUCT',
          entityLabel: `${updatedRecord.name} (${updatedRecord.sku})`,
          productId: row.product.id,
          actorUserId: params.actorUid,
          actorRole: params.actorRole,
          action: auditEvent.action,
          fromState: auditEvent.fromState,
          toState: auditEvent.toState,
          reason: auditEvent.reason,
          revisionSnapshot: {
            previousName: row.product.name,
            previousSku: row.product.sku,
            previousMaterialsAndComposition: row.product.materialsAndComposition,
            newName: updatedRecord.name,
            newSku: updatedRecord.sku,
            newMaterialsAndComposition: updatedRecord.materialsAndComposition,
          },
        })
        .returning();

      persistedAudit = {
        ...auditEvent,
        eventId: inserted.id,
      };
    }

    return { ok: true, statusCode: 200, auditEvent: persistedAudit };
  });
}

export interface BulkTransitionParams {
  productIds?: string[];
  selectAllMatching?: {
    q?: string;
    status?: string;
    categoryId?: string;
  };
  targetState: GovernanceWorkflowState;
  autoStartReview?: boolean;
  actorUid: string;
  actorEmail?: string;
  actorRole: UserRole;
  reason: string;
}

export interface BulkTransitionResult {
  ok: boolean;
  statusCode: number;
  error?: string;
  updatedCount: number;
  skippedCount: number;
  targetState: GovernanceWorkflowState;
}

const BULK_STATE_TO_ACTION: Record<GovernanceWorkflowState, string> = {
  PENDING_REVIEW: 'SUBMITTED_TO_STAGING',
  UNDER_REVIEW: 'REVIEW_STARTED',
  NEEDS_MORE_INFORMATION: 'REQUESTED_INFORMATION',
  APPROVED: 'APPROVED',
  PUBLISHED: 'PUBLISHED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
};

/**
 * High-speed batched SQL bulk workflow transition for the Compliance Review Workspace.
 * Executes inside a single transaction using `inArray` batch updates so 200+ items
 * complete well within Vercel's serverless timeout.
 */
export async function bulkTransitionProductWorkflowsInDb(
  params: BulkTransitionParams
): Promise<BulkTransitionResult> {
  const db = assertDbConfigured();

  if (
    params.targetState === 'PUBLISHED' &&
    params.actorRole !== 'OWNER_ADMIN'
  ) {
    return {
      ok: false,
      statusCode: 403,
      error: 'Only OWNER_ADMIN may bulk publish approved products.',
      updatedCount: 0,
      skippedCount: 0,
      targetState: params.targetState,
    };
  }

  if (
    params.actorRole !== 'OWNER_ADMIN' &&
    params.actorRole !== 'COMPLIANCE_REVIEWER'
  ) {
    return {
      ok: false,
      statusCode: 403,
      error: 'Only OWNER_ADMIN or COMPLIANCE_REVIEWER may perform compliance review actions.',
      updatedCount: 0,
      skippedCount: 0,
      targetState: params.targetState,
    };
  }

  const cleanReason = params.reason.trim();
  if (cleanReason.length < 8) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Compliance audit reason must be at least 8 characters.',
      updatedCount: 0,
      skippedCount: 0,
      targetState: params.targetState,
    };
  }

  return db.transaction(async (tx) => {
    const conditions = [eq(products.archived, false)];

    if (params.productIds && params.productIds.length > 0) {
      conditions.push(inArray(products.id, params.productIds));
    } else if (params.selectAllMatching) {
      const { q, status, categoryId } = params.selectAllMatching;
      if (categoryId && categoryId !== 'ALL') {
        conditions.push(eq(products.categoryId, categoryId));
      }
      if (status && status !== 'ALL') {
        conditions.push(eq(products.workflowState, status as GovernanceWorkflowState));
      }
      if (q && q.trim().length > 0) {
        const pattern = `%${q.trim()}%`;
        const expr = or(ilike(products.name, pattern), ilike(products.sku, pattern));
        if (expr) conditions.push(expr);
      }
    } else {
      return {
        ok: false,
        statusCode: 400,
        error: 'Provide productIds or selectAllMatching filter.',
        updatedCount: 0,
        skippedCount: 0,
        targetState: params.targetState,
      };
    }

    const candidates = await tx
      .select({
        product: products,
        review: governanceReviews,
      })
      .from(products)
      .leftJoin(governanceReviews, eq(governanceReviews.productId, products.id))
      .where(and(...conditions));

    if (candidates.length === 0) {
      return {
        ok: true,
        statusCode: 200,
        updatedCount: 0,
        skippedCount: 0,
        targetState: params.targetState,
      };
    }

    const eligible: typeof candidates = [];
    for (const row of candidates) {
      const currentState = (row.review?.workflowState ??
        row.product.workflowState) as GovernanceWorkflowState;

      if (params.targetState === 'UNDER_REVIEW') {
        if (
          currentState === 'PENDING_REVIEW' ||
          currentState === 'NEEDS_MORE_INFORMATION' ||
          currentState === 'SUSPENDED'
        ) {
          eligible.push(row);
        }
      } else if (params.targetState === 'APPROVED') {
        if (
          currentState === 'UNDER_REVIEW' ||
          (params.autoStartReview &&
            (currentState === 'PENDING_REVIEW' ||
              currentState === 'NEEDS_MORE_INFORMATION' ||
              currentState === 'SUSPENDED'))
        ) {
          eligible.push(row);
        }
      } else if (params.targetState === 'PUBLISHED') {
        const isVerified = row.review ? Boolean(row.review.legalEligibilityVerified) : false;
        if (currentState === 'APPROVED' && isVerified) {
          eligible.push(row);
        }
      } else if (params.targetState === 'REJECTED') {
        if (
          currentState === 'PENDING_REVIEW' ||
          currentState === 'UNDER_REVIEW' ||
          currentState === 'NEEDS_MORE_INFORMATION' ||
          currentState === 'SUSPENDED'
        ) {
          eligible.push(row);
        }
      } else if (params.targetState === 'SUSPENDED') {
        if (
          currentState === 'APPROVED' ||
          currentState === 'PUBLISHED' ||
          currentState === 'UNDER_REVIEW' ||
          currentState === 'PENDING_REVIEW'
        ) {
          eligible.push(row);
        }
      }
    }

    const skippedCount = candidates.length - eligible.length;
    if (eligible.length === 0) {
      return {
        ok: true,
        statusCode: 200,
        updatedCount: 0,
        skippedCount,
        targetState: params.targetState,
      };
    }

    const now = new Date();
    const eligibleIds = eligible.map((r) => r.product.id);
    const isApproved = params.targetState === 'APPROVED';
    const isRejected = params.targetState === 'REJECTED';

    await tx
      .update(products)
      .set({
        workflowState: params.targetState,
        seoNoIndex: params.targetState !== 'PUBLISHED',
        updatedAt: now,
      })
      .where(inArray(products.id, eligibleIds));

    const existingReviewProductIds = eligible
      .filter((r) => Boolean(r.review))
      .map((r) => r.product.id);
    const missingReviewRows = eligible.filter((r) => !r.review);

    if (existingReviewProductIds.length > 0) {
      await tx
        .update(governanceReviews)
        .set({
          workflowState: params.targetState,
          ...(isApproved
            ? {
                reviewerUserId: params.actorUid,
                legalEligibilityVerified: true,
                controlledSubstanceCleared: true,
                reviewedAt: now,
              }
            : isRejected
              ? {
                  reviewerUserId: params.actorUid,
                  legalEligibilityVerified: false,
                  reviewedAt: now,
                }
              : {}),
          reviewNotes: cleanReason,
          updatedAt: now,
        })
        .where(inArray(governanceReviews.productId, existingReviewProductIds));
    }

    if (missingReviewRows.length > 0) {
      await tx.insert(governanceReviews).values(
        missingReviewRows.map((r) => ({
          productId: r.product.id,
          reviewerUserId: isApproved || isRejected ? params.actorUid : null,
          workflowState: params.targetState,
          legalEligibilityVerified: isApproved,
          controlledSubstanceCleared: isApproved,
          reviewNotes: cleanReason,
          reviewedAt: isApproved || isRejected ? now : null,
        }))
      );
    }

    const auditAction = BULK_STATE_TO_ACTION[params.targetState];
    await tx.insert(governanceAuditLog).values(
      eligible.map((r) => ({
        entityType: 'PRODUCT' as const,
        entityLabel: `${r.product.name} (${r.product.sku})`,
        productId: r.product.id,
        actorUserId: params.actorUid,
        actorEmail: params.actorEmail ?? '',
        actorRole: params.actorRole,
        action: auditAction,
        fromState: (r.review?.workflowState ??
          r.product.workflowState) as GovernanceWorkflowState,
        toState: params.targetState,
        reason: cleanReason,
        revisionSnapshot: {
          bulkAction: true,
          autoStartReview: Boolean(params.autoStartReview),
          sku: r.product.sku,
          name: r.product.name,
          priceGbp: r.product.priceGbp !== null ? Number(r.product.priceGbp) : null,
        },
      }))
    );

    return {
      ok: true,
      statusCode: 200,
      updatedCount: eligible.length,
      skippedCount,
      targetState: params.targetState,
    };
  });
}
