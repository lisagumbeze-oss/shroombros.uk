/**
 * Shared Domain Types for Shroom Bros UK
 *
 * Strictly separates public storefront projections (`PublicProduct`)
 * from server-side compliance, staging, RBAC, and audit records.
 */

export type ProductCategory =
  | 'Carry Goods'
  | 'Homeware'
  | 'Stationery'
  | 'Apparel'
  | 'Gifting'
  | 'Art & Prints';

export type UserRole =
  | 'OWNER_ADMIN'
  | 'COMPLIANCE_REVIEWER'
  | 'CATALOGUE_MANAGER'
  | 'CUSTOMER';

/**
 * Documented Product Governance State-Transition Model:
 * Primary flow: PENDING_REVIEW -> UNDER_REVIEW -> APPROVED -> PUBLISHED
 * Terminal / Holding states: REJECTED | SUSPENDED | NEEDS_MORE_INFORMATION
 */
export type GovernanceWorkflowState =
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'NEEDS_MORE_INFORMATION';

export type GovernanceAuditAction =
  | 'SUBMITTED_TO_STAGING'
  | 'REVIEW_STARTED'
  | 'REQUESTED_INFORMATION'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'MATERIAL_EDIT_REQUIRES_REREVIEW';

export type ProductAvailability =
  | 'IN_STOCK'
  | 'LOW_STOCK'
  | 'OUT_OF_STOCK'
  | 'DEMO_ONLY';

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  aspectRatio: '4:3' | '16:9' | '1:1';
  isPrimary: boolean;
  source?: string;
  licence?: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  label: string;
  optionName: string;
  optionValue: string;
  priceGbp: number | null;
  salePriceGbp?: number | null;
  inventoryQuantity: number;
  availability: ProductAvailability;
}

export interface ProductInventory {
  totalQuantity: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  availability: ProductAvailability;
}

export interface ProductSearchMetadata {
  keywords: string[];
  tags: string[];
  materialSummary: string;
  searchableText: string;
}

export interface ProductSeoMetadata {
  metaTitle: string;
  metaDescription: string;
  canonicalSlug: string;
  noIndex: boolean;
}

/**
 * Public Storefront Product Projection.
 * Deliberately excludes internal reviewer identities, review dates,
 * compliance notes, and staging workflow metadata.
 */
export interface PublicProduct {
  id: string;
  slug: string;
  sku: string;
  name: string;
  brand?: string;
  subtitle: string;
  category: ProductCategory;
  description: string;
  details: string[];
  specifications?: Record<string, string>;
  materialsAndComposition: string;
  currency: 'GBP';
  priceGbp: number | null;
  salePriceGbp: number | null;
  enquiryOnly?: boolean;
  images: ProductImage[];
  variants: ProductVariant[];
  inventory: ProductInventory;
  searchMetadata: ProductSearchMetadata;
  seoMetadata: ProductSeoMetadata;
  isDemo: boolean;
  featured: boolean;
  publicComplianceNotice: string;
}

/**
 * Server-Side Internal Compliance & Review Record.
 * Never returned on public catalogue API routes.
 */
export interface ProductComplianceReview {
  productName: string;
  sku: string;
  ingredientsAndComposition: string;
  productCategory: ProductCategory;
  productDescription: string;
  retailPrice: number | null;
  productImages: string[];
  workflowState: GovernanceWorkflowState;
  reviewerUid: string | null;
  reviewerName: string | null;
  reviewDate: string | null;
  reviewNotes?: string;
  lastMaterialEditAt?: string;
}

export interface GovernedProductRecord extends PublicProduct {
  complianceReview: ProductComplianceReview;
  createdAt: string;
  updatedAt: string;
}

export interface GovernanceAuditEvent {
  eventId: string;
  actorUid: string;
  actorRole: UserRole;
  timestamp: string;
  productId: string;
  action: GovernanceAuditAction;
  fromState: GovernanceWorkflowState;
  toState: GovernanceWorkflowState;
  reason: string;
}

/**
 * Isolated Server-Side Product-Import Staging Structure.
 * Imported records default strictly to PENDING_REVIEW and are never published automatically.
 */
export interface StagingProductImport {
  stagingId: string;
  importBatchId: string;
  importedAt: string;
  importedByUid: string;
  sourceReference: string;
  productName: string;
  proposedSku: string;
  ingredientsAndComposition: string;
  productCategory: ProductCategory;
  productDescription: string;
  retailPriceGbp: number;
  productImages: string[];
  workflowState: 'PENDING_REVIEW' | 'UNDER_REVIEW' | 'NEEDS_MORE_INFORMATION' | 'REJECTED';
  reviewerUid: string | null;
  reviewDate: string | null;
  complianceChecklistComplete: boolean;
  holdingReason: string;
  isDemo: boolean;
}

export interface StagingValidationResult {
  accepted: boolean;
  errors: string[];
  record?: StagingProductImport;
}
