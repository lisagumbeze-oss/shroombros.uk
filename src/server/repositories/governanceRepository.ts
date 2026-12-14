import { desc, eq } from 'drizzle-orm';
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
