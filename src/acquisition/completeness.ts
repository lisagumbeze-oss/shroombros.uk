import type {
  CompletenessState,
  NormalisedImageRecord,
  NormalisedVariantRecord,
  ProductCompletenessDimensions,
  ProductCompletenessReport,
} from './types.ts';

export interface CompletenessInput {
  productName: string;
  brand: string;
  proposedSku: string;
  originalSourceRef: string;
  primaryCategory: string;
  subcategory: string;
  authorisedSourceDescription: string;
  storefrontDescription: string;
  shortDescription: string;
  fullDescription: string;
  ingredientsAndComposition: string;
  variants: NormalisedVariantRecord[];
  proposedGbpPrice: number | null;
  priceStatus: string;
  images: NormalisedImageRecord[];
  supplierName: string;
  supportingDocumentation: string;
  sourceVerificationStatus: string;
  isRestrictedExcluded: boolean;
  complianceStatus: string;
  seoTitle: string;
  metaDescription: string;
  proposedSlug: string;
}

export function evaluateProductCompleteness(input: CompletenessInput): ProductCompletenessReport {
  const missingFields: string[] = [];
  const verificationRequiredFields: string[] = [];
  const notProvidedFields: string[] = [];

  // 1. Identity completeness
  let identity: CompletenessState = 'COMPLETE';
  if (!input.productName || !input.originalSourceRef || !input.proposedSlug) {
    identity = 'MISSING';
    if (!input.productName) missingFields.push('productName');
    if (!input.originalSourceRef) missingFields.push('originalSourceRef');
    if (!input.proposedSlug) missingFields.push('proposedSlug');
  } else if (!input.brand) {
    identity = 'PARTIAL';
    notProvidedFields.push('brand');
  }

  // 2. Classification completeness
  let classification: CompletenessState = 'COMPLETE';
  if (!input.primaryCategory) {
    classification = 'MISSING';
    missingFields.push('primaryCategory');
  } else if (!input.subcategory) {
    classification = 'PARTIAL';
    notProvidedFields.push('subcategory');
  }

  // 3. Description completeness
  let description: CompletenessState = 'COMPLETE';
  if (input.isRestrictedExcluded) {
    description = 'REQUIRES_VERIFICATION';
    verificationRequiredFields.push('restrictedScreeningExclusion');
  } else if (!input.authorisedSourceDescription && !input.fullDescription) {
    description = 'MISSING';
    missingFields.push('description');
  } else if (
    !input.shortDescription ||
    !input.storefrontDescription ||
    !input.ingredientsAndComposition
  ) {
    description = 'PARTIAL';
    if (!input.shortDescription) missingFields.push('shortDescription');
    if (!input.storefrontDescription) missingFields.push('storefrontDescription');
    if (!input.ingredientsAndComposition) missingFields.push('ingredientsAndComposition');
  }

  // 4. Variant completeness
  let variant: CompletenessState = 'COMPLETE';
  if (input.isRestrictedExcluded) {
    variant = 'NOT_PROVIDED';
    notProvidedFields.push('variants (withheld on restricted screening)');
  } else if (input.variants.length === 0) {
    variant = 'NOT_PROVIDED';
    notProvidedFields.push('variants');
  } else {
    const anyVariantMissingPrice = input.variants.some((v) => v.priceGbp === null);
    const anyVariantUnverifiedStock = input.variants.some((v) => v.inventoryQuantity === null);
    if (anyVariantMissingPrice || anyVariantUnverifiedStock) {
      variant = 'PARTIAL';
      if (anyVariantMissingPrice) missingFields.push('variant.priceGbp');
      if (anyVariantUnverifiedStock) verificationRequiredFields.push('variant.inventoryQuantity');
    }
  }

  // 5. SKU completeness
  let sku: CompletenessState = 'COMPLETE';
  if (!input.proposedSku) {
    sku = 'MISSING';
    missingFields.push('proposedSku');
  } else if (input.variants.some((v) => !v.sku)) {
    sku = 'PARTIAL';
    missingFields.push('variant.sku');
  }

  // 6. Pricing completeness
  let pricing: CompletenessState = 'COMPLETE';
  if (input.isRestrictedExcluded) {
    pricing = 'NOT_PROVIDED';
  } else if (input.priceStatus === 'SOURCE_NON_GBP_NEEDS_REVIEW') {
    pricing = 'REQUIRES_VERIFICATION';
    verificationRequiredFields.push('gbpPricingConversion');
  } else if (input.proposedGbpPrice === null || input.priceStatus === 'MISSING') {
    pricing = 'MISSING';
    missingFields.push('proposedGbpPrice');
  }

  // 7. Image completeness
  let image: CompletenessState = 'COMPLETE';
  if (input.isRestrictedExcluded) {
    image = 'NOT_PROVIDED';
  } else if (input.images.length === 0) {
    image = 'MISSING';
    missingFields.push('images');
  } else if (
    input.images.some(
      (img) =>
        img.usageRightsStatus === 'REQUIRES_VERIFICATION' ||
        img.usageRightsStatus === 'PROHIBITED_UNLICENSED' ||
        !img.imageUrl
    )
  ) {
    image = 'REQUIRES_VERIFICATION';
    verificationRequiredFields.push('imageUsageRights');
  }

  // 8. Supplier completeness
  let supplier: CompletenessState = 'COMPLETE';
  if (!input.supplierName) {
    supplier = 'MISSING';
    missingFields.push('supplierName');
  } else if (
    !input.supportingDocumentation ||
    input.sourceVerificationStatus !== 'VERIFIED'
  ) {
    supplier = 'REQUIRES_VERIFICATION';
    verificationRequiredFields.push('supplierVerification');
  }

  // 9. Compliance completeness
  let compliance: CompletenessState = 'REQUIRES_VERIFICATION';
  if (input.complianceStatus === 'CLEARED_LAWFUL_MERCHANDISE') {
    compliance = 'COMPLETE';
  } else if (input.complianceStatus === 'NEEDS_LEGAL_EVIDENCE') {
    compliance = 'REQUIRES_VERIFICATION';
    verificationRequiredFields.push('ingredientLegalEvidence');
  } else if (input.complianceStatus === 'RESTRICTED_EXCLUDED_SCREENING') {
    compliance = 'REQUIRES_VERIFICATION';
    verificationRequiredFields.push('restrictedSubstanceExclusion');
  } else {
    verificationRequiredFields.push('humanComplianceApproval');
  }

  // 10. SEO completeness
  let seo: CompletenessState = 'COMPLETE';
  if (input.isRestrictedExcluded) {
    seo = 'NOT_PROVIDED';
  } else if (!input.seoTitle && !input.metaDescription) {
    seo = 'MISSING';
    missingFields.push('seoTitle', 'metaDescription');
  } else if (!input.seoTitle || !input.metaDescription || !input.proposedSlug) {
    seo = 'PARTIAL';
    if (!input.seoTitle) missingFields.push('seoTitle');
    if (!input.metaDescription) missingFields.push('metaDescription');
  }

  const dimensions: ProductCompletenessDimensions = {
    identity,
    classification,
    description,
    variant,
    sku,
    pricing,
    image,
    supplier,
    compliance,
    seo,
  };

  const values = Object.values(dimensions);
  let overall: CompletenessState = 'COMPLETE';
  if (values.includes('MISSING')) {
    overall = 'MISSING';
  } else if (values.includes('REQUIRES_VERIFICATION')) {
    overall = 'REQUIRES_VERIFICATION';
  } else if (values.includes('PARTIAL') || values.includes('NOT_PROVIDED')) {
    overall = 'PARTIAL';
  }

  return {
    dimensions,
    overall,
    missingFields: Array.from(new Set(missingFields)),
    verificationRequiredFields: Array.from(new Set(verificationRequiredFields)),
    notProvidedFields: Array.from(new Set(notProvidedFields)),
  };
}
