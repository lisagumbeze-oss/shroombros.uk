/**
 * Shroom Bros UK — Phase 4 Catalogue Acquisition, Normalisation & Completeness Types
 */

import type { GovernanceWorkflowState } from '../shared/types.ts';

export type CompletenessState =
  | 'COMPLETE'
  | 'PARTIAL'
  | 'MISSING'
  | 'NOT_PROVIDED'
  | 'REQUIRES_VERIFICATION';

export type SupplierVerificationStatus =
  | 'VERIFIED'
  | 'PENDING_VERIFICATION'
  | 'UNVERIFIED'
  | 'REJECTED';

export type ImageRightsStatus =
  | 'LICENSED'
  | 'OWNER_CREATED'
  | 'SUPPLIER_AUTHORISED'
  | 'REQUIRES_VERIFICATION'
  | 'PROHIBITED_UNLICENSED';

export type DuplicateResolutionStatus =
  | 'OPEN'
  | 'MERGED'
  | 'RETAINED_SEPARATELY'
  | 'REJECTED_MATCH';

export type PriceStatus =
  | 'VERIFIED_GBP'
  | 'DISCOUNTED_VERIFIED'
  | 'SOURCE_NON_GBP_NEEDS_REVIEW'
  | 'MISSING';

export type PricingReviewStatus = 'APPROVED' | 'PENDING_REVIEW' | 'MISSING_PRICE';

export type ComplianceAcquisitionStatus =
  | 'PENDING_REVIEW'
  | 'CLEARED_LAWFUL_MERCHANDISE'
  | 'NEEDS_LEGAL_EVIDENCE'
  | 'RESTRICTED_EXCLUDED_SCREENING'
  | 'REJECTED';

export interface ProductCompletenessDimensions {
  identity: CompletenessState;
  classification: CompletenessState;
  description: CompletenessState;
  variant: CompletenessState;
  sku: CompletenessState;
  pricing: CompletenessState;
  image: CompletenessState;
  supplier: CompletenessState;
  compliance: CompletenessState;
  seo: CompletenessState;
}

export interface ProductCompletenessReport {
  dimensions: ProductCompletenessDimensions;
  overall: CompletenessState;
  missingFields: string[];
  verificationRequiredFields: string[];
  notProvidedFields: string[];
}

export interface RawAcquisitionVariant {
  variantExternalId?: string;
  variantName: string;
  optionValues: Record<string, string>;
  sku: string;
  supplierReference?: string;
  priceGbp?: number | null;
  sourceCurrency?: string;
  stockStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'UNVERIFIED';
  inventoryQuantity?: number | null;
  variantImageRef?: string;
  weightGrams?: number | null;
  dimensions?: string;
  active?: boolean;
  rawSourceMetadata?: Record<string, unknown>;
}

export interface RawAcquisitionImage {
  imageReference: string;
  imageUrl?: string;
  imageRole?: 'HERO' | 'GALLERY' | 'VARIANT' | 'PACKAGING' | 'DETAIL';
  displayOrder?: number;
  altText?: string;
  source?: string;
  usageRightsStatus?: ImageRightsStatus;
  rightsEvidence?: string;
  variantSkuRef?: string;
}

export interface RawAcquisitionRecord {
  // Identity
  productName: string;
  brand?: string;
  productType?: string;
  parentProductRef?: string;
  proposedSlug?: string;
  proposedSku: string;
  supplierProductRef?: string;
  originalSourceRef: string;
  sourceUrl?: string;
  sourceName?: string;

  // Classification
  primaryCategory: string;
  subcategory?: string;
  additionalCategories?: string[];
  tags?: string[];
  collections?: string[];
  attributes?: Record<string, string>;

  // Descriptions & Content (source vs authored)
  authorisedSourceDescription?: string;
  originalFactualInfo?: string;
  storefrontDescription?: string;
  shortDescription?: string;
  fullDescription?: string;
  keyFeatures?: string[];
  specifications?: Record<string, string>;
  ingredientsAndComposition?: string;
  usageOrCareInstructions?: string;
  warnings?: string;
  storageInfo?: string;
  additionalNotes?: string;

  // Variations (if provided by authorised source)
  variants?: RawAcquisitionVariant[];

  // Pricing (never invented if omitted)
  sourcePrice?: number | null;
  sourceCurrency?: string;
  originalPrice?: number | null;
  discountedPrice?: number | null;
  proposedGbpPrice?: number | null;
  priceLastVerifiedAt?: string | null;

  // Images & Rights
  images?: RawAcquisitionImage[];

  // Supplier & Sourcing
  supplierName?: string;
  supplierWebsite?: string;
  supplierContactRef?: string;
  supportingDocumentation?: string;
  sourceVerificationStatus?: SupplierVerificationStatus;
  supplierLastVerifiedAt?: string | null;

  // Inventory meta
  inventorySource?: string;
  lowStockThreshold?: number;

  // SEO
  seoTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  structuredAttributes?: Record<string, string>;

  // Legal / Source attestation & Unmapped Raw Source Preservation
  legalEligibilityDossierRef?: string;
  isFixture?: boolean;
  rawSourceMetadata?: Record<string, unknown>;
}

export interface EligibilityScreeningResult {
  outcome: 'ELIGIBLE_FOR_STAGING' | 'NEEDS_LEGAL_EVIDENCE' | 'RESTRICTED_EXCLUDED';
  complianceStatus: ComplianceAcquisitionStatus;
  flaggedTerm: string | null;
  reason: string;
  requiresIngredientLegalReview: boolean;
  isOrdinaryLawfulMerch?: boolean;
}

export interface NormalisedVariantRecord {
  variantExternalId: string;
  variantName: string;
  optionValues: Record<string, string>;
  sku: string;
  supplierReference: string;
  priceGbp: number | null;
  sourceCurrency: string;
  stockStatus: string;
  inventoryQuantity: number | null;
  variantImageRef: string;
  weightGrams: number | null;
  dimensions: string;
  active: boolean;
  sortOrder: number;
  rawSourceMetadata: Record<string, unknown>;
}

export interface NormalisedImageRecord {
  imageReference: string;
  imageUrl: string;
  imageRole: string;
  displayOrder: number;
  altText: string;
  source: string;
  usageRightsStatus: ImageRightsStatus;
  rightsEvidence: string;
  variantSkuRef: string;
}

export interface NormalisedStagedProduct {
  productName: string;
  normalizedName: string;
  brand: string;
  productType: string;
  parentProductRef: string;
  proposedSlug: string;
  proposedSku: string;
  supplierProductRef: string;
  originalSourceRef: string;
  sourceUrl: string;
  sourceName: string;
  workflowState: Exclude<GovernanceWorkflowState, 'PUBLISHED' | 'APPROVED'>;
  publicationBlocked: true;

  primaryCategory: string;
  subcategory: string;
  additionalCategories: string[];
  tags: string[];
  collections: string[];
  attributes: Record<string, string>;

  authorisedSourceDescription: string;
  originalFactualInfo: string;
  storefrontDescription: string;
  shortDescription: string;
  fullDescription: string;
  keyFeatures: string[];
  specifications: Record<string, string>;
  ingredientsAndComposition: string;
  usageOrCareInstructions: string;
  warnings: string;
  storageInfo: string;
  additionalNotes: string;

  sourcePrice: number | null;
  sourceCurrency: string;
  originalPrice: number | null;
  discountedPrice: number | null;
  priceStatus: PriceStatus;
  proposedGbpPrice: number | null;
  pricingReviewStatus: PricingReviewStatus;
  priceLastVerifiedAt: Date | null;

  supplierName: string;
  supplierWebsite: string;
  supplierContactRef: string;
  supportingDocumentation: string;
  sourceVerificationStatus: SupplierVerificationStatus;
  supplierLastVerifiedAt: Date | null;

  inventorySource: string;
  lowStockThreshold: number;
  lastInventoryUpdate: Date | null;

  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  structuredAttributes: Record<string, string>;
  indexingStatus: 'NOINDEX_STAGING' | 'NOINDEX_REVIEW';

  isRestrictedExcluded: boolean;
  complianceStatus: ComplianceAcquisitionStatus;
  complianceScreeningNotes: string;
  rightsReviewStatus: 'REQUIRES_VERIFICATION' | 'CLEARED' | 'MISSING_EVIDENCE' | 'RESTRICTED';
  completenessStatus: CompletenessState;
  completenessReport: ProductCompletenessReport;
  contentHash: string;
  isFixture: boolean;

  variants: NormalisedVariantRecord[];
  images: NormalisedImageRecord[];
  rawSourceMetadata: Record<string, unknown>;
}

export interface ImportBatchMetrics {
  sourceFormat: 'CSV' | 'XLSX' | 'XML' | 'JSON' | 'FIXTURE';
  sourceRowsCount: number;
  eligibleProductRecords: number;
  parentProducts: number;
  variantsCount: number;
  categoriesCount: number;
  imagesCount: number;
  importedRecords: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  duplicateCandidatesCreated: number;
  validationErrorsCount: number;
  missingFieldsCount: number;
  complianceHoldsCount: number;
  imageRightsHoldsCount: number;
  pricingHoldsCount: number;
  databasePersistenceVerified: boolean;
  importDurationMs: number;
}

export interface DeduplicationFieldDiff {
  field: string;
  primaryValue: string;
  candidateValue: string;
}

export interface DuplicateCandidateMatch {
  primarySourceRef: string;
  candidateSourceRef: string;
  matchReasons: string[];
  confidenceScore: number;
  fieldDiffs: DeduplicationFieldDiff[];
}

export interface SourceInspectionEntry {
  sourceName: string;
  url: string;
  inspectionOutcome: string;
  authorisedForAcquisition: boolean;
  reason: string;
  discoveredCategories: string[];
  eligibleProductCount: number;
}
