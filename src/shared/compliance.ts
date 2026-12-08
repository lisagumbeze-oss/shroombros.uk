import type {
  GovernanceAuditAction,
  GovernanceAuditEvent,
  GovernedProductRecord,
  GovernanceWorkflowState,
  ProductCategory,
  PublicProduct,
  StagingProductImport,
  StagingValidationResult,
  UserRole,
} from './types.ts';

/**
 * Deterministic Compliance & Governance Rules for Shroom Bros UK.
 *
 * IMPORTANT:
 * - Intake keyword screening is a basic hygiene check ONLY, never legal verification.
 * - No automated or AI-generated legal approval is permitted.
 * - Only authorised human reviewers (COMPLIANCE_REVIEWER / OWNER_ADMIN) may approve products.
 * - Public storefront routes must project records through `toPublicProduct` and pass
 *   `isPublishableRecord` so governance/reviewer metadata never reaches public APIs.
 */

const INTAKE_HYGIENE_BLOCKLIST: RegExp[] = [
  /\bpsilocybin\b/i,
  /\bpsilocin\b/i,
  /\bdmt\b/i,
  /\b5-meo-dmt\b/i,
  /\blsd\b/i,
  /\blysergic\b/i,
  /\bmescaline\b/i,
  /\bmagic\s*mushroom/i,
  /\bcontrolled\s*drug/i,
];

const ALLOWED_CATEGORIES: ReadonlySet<ProductCategory> = new Set<ProductCategory>([
  'Carry Goods',
  'Homeware',
  'Stationery',
  'Apparel',
  'Gifting',
  'Art & Prints',
]);

export const ALLOWED_STATE_TRANSITIONS: Record<
  GovernanceWorkflowState,
  ReadonlySet<GovernanceWorkflowState>
> = {
  PENDING_REVIEW: new Set(['UNDER_REVIEW', 'NEEDS_MORE_INFORMATION', 'REJECTED']),
  UNDER_REVIEW: new Set(['APPROVED', 'NEEDS_MORE_INFORMATION', 'REJECTED']),
  NEEDS_MORE_INFORMATION: new Set(['UNDER_REVIEW', 'REJECTED']),
  APPROVED: new Set(['PUBLISHED', 'SUSPENDED', 'PENDING_REVIEW']),
  PUBLISHED: new Set(['SUSPENDED', 'PENDING_REVIEW']),
  SUSPENDED: new Set(['UNDER_REVIEW', 'REJECTED']),
  REJECTED: new Set([]),
};

export const MATERIAL_COMPLIANCE_FIELDS = [
  'name',
  'sku',
  'category',
  'description',
  'materialsAndComposition',
] as const;

export function containsIntakeBlocklistedTerms(text: string): string | null {
  for (const pattern of INTAKE_HYGIENE_BLOCKLIST) {
    const match = text.match(pattern);
    if (match) {
      return match[0];
    }
  }
  return null;
}

/**
 * Public publication gate:
 * Only manually approved products in the PUBLISHED state with a recorded human reviewer
 * are eligible for public catalogue projection.
 */
export function isPublishableRecord(record: GovernedProductRecord): boolean {
  const review = record.complianceReview;
  if (!review) return false;
  if (review.workflowState !== 'PUBLISHED') return false;
  if (!review.reviewerUid || review.reviewerUid.trim().length === 0) return false;
  if (!review.reviewDate || review.reviewDate.trim().length === 0) return false;

  const combinedText = [
    record.name,
    record.description,
    record.materialsAndComposition,
    review.ingredientsAndComposition,
    review.productDescription,
  ].join(' ');

  return containsIntakeBlocklistedTerms(combinedText) === null;
}

/**
 * Strips all internal governance, reviewer, and audit fields from a product
 * before sending it over any public endpoint.
 */
export function toPublicProduct(record: GovernedProductRecord): PublicProduct {
  return {
    id: record.id,
    slug: record.slug,
    sku: record.sku,
    name: record.name,
    subtitle: record.subtitle,
    category: record.category,
    description: record.description,
    details: [...record.details],
    materialsAndComposition: record.materialsAndComposition,
    currency: record.currency,
    priceGbp: record.priceGbp,
    salePriceGbp: record.salePriceGbp,
    images: record.images.map((img) => ({ ...img })),
    variants: record.variants.map((v) => ({ ...v })),
    inventory: { ...record.inventory },
    searchMetadata: {
      keywords: [...record.searchMetadata.keywords],
      tags: [...record.searchMetadata.tags],
      materialSummary: record.searchMetadata.materialSummary,
      searchableText: record.searchMetadata.searchableText,
    },
    seoMetadata: { ...record.seoMetadata },
    isDemo: record.isDemo,
    featured: record.featured,
    publicComplianceNotice: record.publicComplianceNotice,
  };
}

export interface TransitionRequest {
  record: GovernedProductRecord;
  targetState: GovernanceWorkflowState;
  actorUid: string;
  actorRole: UserRole;
  reason: string;
}

export interface TransitionOutcome {
  ok: boolean;
  forbidden?: boolean;
  error?: string;
  updatedRecord?: GovernedProductRecord;
  auditEvent?: GovernanceAuditEvent;
}

const REVIEWER_ONLY_TARGET_STATES: ReadonlySet<GovernanceWorkflowState> = new Set([
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
  'NEEDS_MORE_INFORMATION',
]);

const ACTION_BY_STATE: Record<GovernanceWorkflowState, GovernanceAuditAction> = {
  PENDING_REVIEW: 'MATERIAL_EDIT_REQUIRES_REREVIEW',
  UNDER_REVIEW: 'REVIEW_STARTED',
  NEEDS_MORE_INFORMATION: 'REQUESTED_INFORMATION',
  APPROVED: 'APPROVED',
  PUBLISHED: 'PUBLISHED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
};

/**
 * Enforces state-machine transitions, RBAC role rules, and mandatory audit logging.
 */
export function transitionGovernanceState(req: TransitionRequest): TransitionOutcome {
  const fromState = req.record.complianceReview.workflowState;
  const toState = req.targetState;
  const cleanReason = req.reason.trim();

  if (cleanReason.length < 8) {
    return { ok: false, error: 'A substantive audit reason (at least 8 characters) is required.' };
  }

  if (REVIEWER_ONLY_TARGET_STATES.has(toState)) {
    if (req.actorRole !== 'COMPLIANCE_REVIEWER' && req.actorRole !== 'OWNER_ADMIN') {
      return {
        ok: false,
        forbidden: true,
        error: `Role ${req.actorRole} is not authorised to transition product state to ${toState}.`,
      };
    }
  }

  if (toState === 'PUBLISHED') {
    if (req.actorRole !== 'CATALOGUE_MANAGER' && req.actorRole !== 'OWNER_ADMIN') {
      return {
        ok: false,
        forbidden: true,
        error: `Role ${req.actorRole} is not authorised to publish approved products.`,
      };
    }
  }

  if (!ALLOWED_STATE_TRANSITIONS[fromState].has(toState)) {
    return {
      ok: false,
      error: `Invalid state transition from ${fromState} to ${toState}.`,
    };
  }

  if (toState === 'PUBLISHED' && fromState !== 'APPROVED') {
    return {
      ok: false,
      error: 'Only manually APPROVED products may transition to PUBLISHED.',
    };
  }

  const timestamp = new Date().toISOString();
  const isApprovalDecision = toState === 'APPROVED' || toState === 'REJECTED';

  const updatedRecord: GovernedProductRecord = {
    ...req.record,
    updatedAt: timestamp,
    complianceReview: {
      ...req.record.complianceReview,
      workflowState: toState,
      reviewerUid: isApprovalDecision ? req.actorUid : req.record.complianceReview.reviewerUid,
      reviewDate: isApprovalDecision
        ? timestamp.slice(0, 10)
        : req.record.complianceReview.reviewDate,
      reviewNotes: cleanReason,
    },
  };

  const auditEvent: GovernanceAuditEvent = {
    eventId: `AUD-${Date.now().toString(36).toUpperCase()}`,
    actorUid: req.actorUid,
    actorRole: req.actorRole,
    timestamp,
    productId: req.record.id,
    action: ACTION_BY_STATE[toState],
    fromState,
    toState,
    reason: cleanReason,
  };

  return { ok: true, updatedRecord, auditEvent };
}

/**
 * Forces re-review whenever material compliance fields are modified after approval/publication.
 */
export function applyMaterialComplianceEdit(params: {
  record: GovernedProductRecord;
  updates: Partial<Pick<GovernedProductRecord, 'name' | 'sku' | 'category' | 'description' | 'materialsAndComposition'>>;
  actorUid: string;
  actorRole: UserRole;
  reason: string;
}): { updatedRecord: GovernedProductRecord; auditEvent: GovernanceAuditEvent | null } {
  const { record, updates, actorUid, actorRole, reason } = params;
  const materialChanged = MATERIAL_COMPLIANCE_FIELDS.some(
    (field) => updates[field] !== undefined && updates[field] !== record[field]
  );

  const timestamp = new Date().toISOString();
  const previousState = record.complianceReview.workflowState;
  const mustResetToPending =
    materialChanged && (previousState === 'APPROVED' || previousState === 'PUBLISHED');

  const nextState: GovernanceWorkflowState = mustResetToPending ? 'PENDING_REVIEW' : previousState;

  const updatedRecord: GovernedProductRecord = {
    ...record,
    ...updates,
    updatedAt: timestamp,
    complianceReview: {
      ...record.complianceReview,
      productName: updates.name ?? record.complianceReview.productName,
      sku: updates.sku ?? record.complianceReview.sku,
      productCategory: updates.category ?? record.complianceReview.productCategory,
      productDescription: updates.description ?? record.complianceReview.productDescription,
      ingredientsAndComposition:
        updates.materialsAndComposition ?? record.complianceReview.ingredientsAndComposition,
      workflowState: nextState,
      lastMaterialEditAt: materialChanged ? timestamp : record.complianceReview.lastMaterialEditAt,
      reviewNotes: mustResetToPending
        ? `Re-review required after material compliance edit: ${reason}`
        : record.complianceReview.reviewNotes,
    },
  };

  const auditEvent: GovernanceAuditEvent | null = mustResetToPending
    ? {
        eventId: `AUD-${Date.now().toString(36).toUpperCase()}`,
        actorUid,
        actorRole,
        timestamp,
        productId: record.id,
        action: 'MATERIAL_EDIT_REQUIRES_REREVIEW',
        fromState: previousState,
        toState: 'PENDING_REVIEW',
        reason: `Material edit triggered mandatory compliance re-review: ${reason}`,
      }
    : null;

  return { updatedRecord, auditEvent };
}

export interface StagingImportInput {
  productName: string;
  proposedSku: string;
  ingredientsAndComposition: string;
  productCategory: ProductCategory;
  productDescription: string;
  retailPriceGbp: number;
  productImages?: string[];
  sourceReference?: string;
  importedByUid?: string;
}

/**
 * Validates and constructs a staged product import record.
 * Strictly forces PENDING_REVIEW regardless of client input.
 */
export function createStagingImportRecord(
  input: Partial<StagingImportInput>
): StagingValidationResult {
  const errors: string[] = [];

  const productName = typeof input.productName === 'string' ? input.productName.trim() : '';
  const proposedSku =
    typeof input.proposedSku === 'string' ? input.proposedSku.trim().toUpperCase() : '';
  const ingredientsAndComposition =
    typeof input.ingredientsAndComposition === 'string'
      ? input.ingredientsAndComposition.trim()
      : '';
  const productDescription =
    typeof input.productDescription === 'string' ? input.productDescription.trim() : '';
  const productCategory = input.productCategory;
  const retailPriceGbp = Number(input.retailPriceGbp);
  const sourceReference =
    typeof input.sourceReference === 'string' && input.sourceReference.trim().length > 0
      ? input.sourceReference.trim()
      : 'Manual Staging Submission';

  if (productName.length < 3 || productName.length > 120) {
    errors.push('Product name must be between 3 and 120 characters.');
  }
  if (!/^[A-Z0-9-]{4,32}$/.test(proposedSku)) {
    errors.push('SKU must be 4–32 uppercase alphanumeric characters or hyphens.');
  }
  if (ingredientsAndComposition.length < 5 || ingredientsAndComposition.length > 500) {
    errors.push('Ingredients and composition must be specified (5–500 characters).');
  }
  if (!productCategory || !ALLOWED_CATEGORIES.has(productCategory)) {
    errors.push('A valid non-controlled merchandise category is required.');
  }
  if (productDescription.length < 15 || productDescription.length > 1000) {
    errors.push('Product description must be between 15 and 1000 characters.');
  }
  if (!Number.isFinite(retailPriceGbp) || retailPriceGbp <= 0 || retailPriceGbp > 10000) {
    errors.push('Retail price must be a valid positive GBP amount.');
  }

  const combinedText = `${productName} ${ingredientsAndComposition} ${productDescription}`;
  const flaggedTerm = containsIntakeBlocklistedTerms(combinedText);
  if (flaggedTerm) {
    errors.push(
      `Intake pre-screening rejected controlled-substance reference ("${flaggedTerm}"). Passing intake screening does not constitute UK legal approval.`
    );
  }

  if (errors.length > 0) {
    return { accepted: false, errors };
  }

  const nowIso = new Date().toISOString();
  const safeImages = Array.isArray(input.productImages)
    ? input.productImages.filter((img) => typeof img === 'string' && img.startsWith('/'))
    : [];

  const record: StagingProductImport = {
    stagingId: `STG-${Date.now().toString(36).toUpperCase()}`,
    importBatchId: 'BATCH-PHASE1-STAGING',
    importedAt: nowIso,
    importedByUid: input.importedByUid ?? 'unassigned-staff-uid',
    sourceReference,
    productName,
    proposedSku,
    ingredientsAndComposition,
    productCategory: productCategory as ProductCategory,
    productDescription,
    retailPriceGbp: Math.round(retailPriceGbp * 100) / 100,
    productImages: safeImages,
    workflowState: 'PENDING_REVIEW',
    reviewerUid: null,
    reviewDate: null,
    complianceChecklistComplete: false,
    holdingReason:
      'Awaiting manual human legal review and UK retail compliance verification before publication.',
    isDemo: true,
  };

  return {
    accepted: true,
    errors: [],
    record,
  };
}

export function formatGbp(amount: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
