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

export const MATERIAL_COMPLIANCE_FIELDS = [
  'name',
  'description',
  'materialsAndComposition',
  'category',
  'publicComplianceNotice',
] as const;

const BLOCKLISTED_TERMS = [
  'psilocybin',
  'psilocin',
  'dmt',
  'dimethyltryptamine',
  'lsd',
  'lysergic',
  'magic mushroom',
  'magic mushrooms',
  'mescaline',
  'ayahuasca',
  'ibogaine',
];

export function containsIntakeBlocklistedTerms(input: string): boolean {
  const lower = input.toLowerCase();
  return BLOCKLISTED_TERMS.some((term) => lower.includes(term));
}

export function formatGbp(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '£0.00';
  }
  return `£${amount.toFixed(2)}`;
}

export function formatGbpOrEnquiry(
  amount: number | null | undefined,
  enquiryOnly = false
): string {
  if (enquiryOnly || amount === null || amount === undefined || !Number.isFinite(amount)) {
    return 'Price on Enquiry';
  }
  return `£${amount.toFixed(2)}`;
}

export function getProductPriceDisplay(product: PublicProduct): {
  label: string;
  hasRange: boolean;
  hasSale: boolean;
  strikePrice: number | null;
  variantCount: number;
} {
  const variantPrices = product.variants
    .map((v) => v.salePriceGbp ?? v.priceGbp)
    .filter((p): p is number => p !== null && p !== undefined && Number.isFinite(p));

  const variantCount = product.variants.length;

  if (variantPrices.length > 0) {
    const min = Math.min(...variantPrices);
    const max = Math.max(...variantPrices);
    if (max > min) {
      return {
        label: `£${min.toFixed(2)} – £${max.toFixed(2)}`,
        hasRange: true,
        hasSale: false,
        strikePrice: null,
        variantCount,
      };
    }
    const first = product.variants[0];
    const base = first?.priceGbp ?? product.priceGbp;
    const isSale = base !== null && Number.isFinite(base) && min < base;
    return {
      label: formatGbpOrEnquiry(min, product.enquiryOnly),
      hasRange: false,
      hasSale: isSale,
      strikePrice: isSale ? base : null,
      variantCount,
    };
  }

  const effective = product.salePriceGbp ?? product.priceGbp;
  const base = product.priceGbp;
  const isSale =
    effective !== null && base !== null && Number.isFinite(effective) && effective < base;
  return {
    label: formatGbpOrEnquiry(effective, product.enquiryOnly ?? effective === null),
    hasRange: false,
    hasSale: isSale,
    strikePrice: isSale ? base : null,
    variantCount,
  };
}

export function isPublishableRecord(record: GovernedProductRecord): boolean {
  return record.complianceReview.workflowState === 'PUBLISHED';
}

export function toPublicProduct(record: GovernedProductRecord): PublicProduct {
  return {
    id: record.id,
    slug: record.slug,
    sku: record.sku,
    name: record.name,
    subtitle: record.subtitle,
    category: record.category,
    description: record.description,
    details: record.details,
    materialsAndComposition: record.materialsAndComposition,
    currency: 'GBP',
    priceGbp: record.priceGbp,
    salePriceGbp: record.salePriceGbp,
    enquiryOnly: record.enquiryOnly ?? record.priceGbp === null,
    images: record.images,
    variants: record.variants,
    inventory: record.inventory,
    searchMetadata: record.searchMetadata,
    seoMetadata: record.seoMetadata,
    isDemo: record.isDemo,
    featured: record.featured,
    publicComplianceNotice: record.publicComplianceNotice,
  };
}

export function applyMaterialComplianceEdit(params: {
  record: GovernedProductRecord;
  updates: Partial<
    Pick<
      GovernedProductRecord,
      'name' | 'description' | 'materialsAndComposition' | 'category' | 'publicComplianceNotice'
    >
  >;
  actorUid: string;
  actorRole: UserRole;
  reason?: string;
}): {
  updatedRecord: GovernedProductRecord;
  auditEvent: GovernanceAuditEvent;
} {
  const prevState = params.record.complianceReview.workflowState;
  const now = new Date().toISOString();
  const updatedRecord: GovernedProductRecord = {
    ...params.record,
    ...params.updates,
    updatedAt: now,
    complianceReview: {
      ...params.record.complianceReview,
      productName: params.updates.name ?? params.record.complianceReview.productName,
      productDescription:
        params.updates.description ?? params.record.complianceReview.productDescription,
      ingredientsAndComposition:
        params.updates.materialsAndComposition ??
        params.record.complianceReview.ingredientsAndComposition,
      productCategory: params.updates.category ?? params.record.complianceReview.productCategory,
      workflowState: 'PENDING_REVIEW',
      lastMaterialEditAt: now,
      reviewNotes:
        params.reason?.trim() ||
        'Material compliance fields modified; automatically reset to PENDING_REVIEW.',
    },
  };

  return {
    updatedRecord,
    auditEvent: {
      eventId: crypto.randomUUID(),
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      timestamp: now,
      productId: updatedRecord.id,
      action: 'MATERIAL_EDIT_REQUIRES_REREVIEW',
      fromState: prevState,
      toState: 'PENDING_REVIEW',
      reason: params.reason?.trim() || 'Material compliance edit triggered mandatory re-review.',
    },
  };
}

export function createStagingImportRecord(input: {
  sourceReference?: string;
  productName: string;
  proposedSku: string;
  ingredientsAndComposition: string;
  productCategory: ProductCategory;
  productDescription: string;
  retailPriceGbp: number;
  importedByUid: string;
}): StagingValidationResult {
  const errors: string[] = [];
  if (!input.productName.trim()) errors.push('productName is required.');
  if (!input.proposedSku.trim()) errors.push('proposedSku is required.');
  if (!input.productDescription.trim()) errors.push('productDescription is required.');
  if (!Number.isFinite(input.retailPriceGbp) || input.retailPriceGbp < 0) {
    errors.push('retailPriceGbp must be a non-negative number.');
  }
  if (errors.length > 0) {
    return { accepted: false, errors };
  }

  const blocked = containsIntakeBlocklistedTerms(
    `${input.productName} ${input.ingredientsAndComposition} ${input.productDescription}`
  );
  const record: StagingProductImport = {
    stagingId: `STG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    importBatchId: `BATCH-${Date.now()}`,
    importedAt: new Date().toISOString(),
    importedByUid: input.importedByUid,
    sourceReference: input.sourceReference?.trim() || 'Manual Staging Intake',
    productName: input.productName.trim(),
    proposedSku: input.proposedSku.trim(),
    ingredientsAndComposition: input.ingredientsAndComposition.trim(),
    productCategory: input.productCategory,
    productDescription: input.productDescription.trim(),
    retailPriceGbp: input.retailPriceGbp,
    productImages: [],
    workflowState: 'PENDING_REVIEW',
    reviewerUid: null,
    reviewDate: null,
    complianceChecklistComplete: !blocked,
    holdingReason: blocked
      ? 'Flagged during automated intake screening for controlled-substance terminology.'
      : 'Staged for human compliance review prior to publication.',
    isDemo: false,
  };

  return { accepted: true, errors: [], record };
}

const ALLOWED_TRANSITIONS: Record<GovernanceWorkflowState, GovernanceWorkflowState[]> = {
  PENDING_REVIEW: ['UNDER_REVIEW', 'NEEDS_MORE_INFORMATION', 'REJECTED', 'SUSPENDED'],
  UNDER_REVIEW: ['APPROVED', 'NEEDS_MORE_INFORMATION', 'REJECTED', 'SUSPENDED'],
  NEEDS_MORE_INFORMATION: ['UNDER_REVIEW', 'PENDING_REVIEW', 'REJECTED', 'SUSPENDED'],
  APPROVED: ['PUBLISHED', 'UNDER_REVIEW', 'SUSPENDED', 'REJECTED'],
  PUBLISHED: ['SUSPENDED', 'UNDER_REVIEW', 'PENDING_REVIEW'],
  REJECTED: ['PENDING_REVIEW'],
  SUSPENDED: ['UNDER_REVIEW', 'PENDING_REVIEW', 'REJECTED'],
};

const STATE_TO_AUDIT_ACTION: Record<GovernanceWorkflowState, GovernanceAuditAction> = {
  PENDING_REVIEW: 'SUBMITTED_TO_STAGING',
  UNDER_REVIEW: 'REVIEW_STARTED',
  NEEDS_MORE_INFORMATION: 'REQUESTED_INFORMATION',
  APPROVED: 'APPROVED',
  PUBLISHED: 'PUBLISHED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
};

export function transitionGovernanceState(params: {
  record: GovernedProductRecord;
  targetState: GovernanceWorkflowState;
  actorUid: string;
  actorRole: UserRole;
  reason?: string;
}): {
  ok: boolean;
  forbidden?: boolean;
  error?: string;
  updatedRecord?: GovernedProductRecord;
  auditEvent?: GovernanceAuditEvent;
} {
  const fromState = params.record.complianceReview.workflowState;
  const allowed = ALLOWED_TRANSITIONS[fromState] ?? [];
  if (!allowed.includes(params.targetState)) {
    return {
      ok: false,
      error: `Invalid workflow transition from ${fromState} to ${params.targetState}.`,
    };
  }

  if (
    (params.targetState === 'APPROVED' || params.targetState === 'REJECTED') &&
    params.actorRole !== 'OWNER_ADMIN' &&
    params.actorRole !== 'COMPLIANCE_REVIEWER'
  ) {
    return {
      ok: false,
      forbidden: true,
      error: 'Only OWNER_ADMIN or COMPLIANCE_REVIEWER may approve or reject products.',
    };
  }

  const now = new Date().toISOString();
  const updatedRecord: GovernedProductRecord = {
    ...params.record,
    updatedAt: now,
    complianceReview: {
      ...params.record.complianceReview,
      workflowState: params.targetState,
      reviewerUid: params.actorUid,
      reviewDate: now.slice(0, 10),
      reviewNotes: params.reason?.trim() || params.record.complianceReview.reviewNotes,
    },
  };

  return {
    ok: true,
    updatedRecord,
    auditEvent: {
      eventId: crypto.randomUUID(),
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      timestamp: now,
      productId: params.record.id,
      action: STATE_TO_AUDIT_ACTION[params.targetState],
      fromState,
      toState: params.targetState,
      reason: params.reason?.trim() || `Transitioned from ${fromState} to ${params.targetState}.`,
    },
  };
}
