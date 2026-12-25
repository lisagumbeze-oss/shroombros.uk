import type { GovernanceWorkflowState, ProductAvailability, UserRole } from '../shared/types';

export interface AdminPrincipal {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  emailVerified: boolean;
}

export interface AdminOverviewMetrics {
  totalPublishedProducts: number;
  draftProducts: number;
  pendingProductReviews: number;
  productsUnderReview: number;
  approvedAwaitingPublication: number;
  rejectedProducts: number;
  suspendedProducts: number;
  archivedProducts: number;
  totalInventoryItems: number;
  totalUnitsOnHand: number;
  lowStockProducts: number;
  totalOrders?: number;
  pendingOrders?: number;
  totalRevenueGbp?: number;
}

export interface AdminActivityItem {
  id: string;
  entityType: string;
  entityLabel: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  fromState: GovernanceWorkflowState | null;
  toState: GovernanceWorkflowState | null;
  reason: string;
  createdAt: string;
}

export interface AdminOverviewResponse {
  metrics: AdminOverviewMetrics;
  recentActivities: AdminActivityItem[];
}

export interface AdminProductImage {
  id?: string;
  url: string;
  alt: string;
  isPrimary: boolean;
}

export interface AdminProductVariant {
  id?: string;
  sku: string;
  label: string;
  optionName: string;
  optionValue: string;
  priceGbp: number | null;
  salePriceGbp: number | null;
  quantity: number;
  lowStockThreshold: number;
  availability: ProductAvailability;
}

export interface AdminProductItem {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  materialsAndComposition: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  priceGbp: number | null;
  salePriceGbp: number | null;
  enquiryOnly?: boolean;
  seoTitle: string;
  seoDescription: string;
  seoNoIndex: boolean;
  workflowState: GovernanceWorkflowState;
  archived: boolean;
  featured: boolean;
  isDemo: boolean;
  totalStock: number;
  images: AdminProductImage[];
  variants: AdminProductVariant[];
  review: {
    legalEligibilityVerified: boolean;
    controlledSubstanceCleared: boolean;
    reviewNotes: string;
    reviewedAt: string | null;
    lastMaterialEditAt: string | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProductInput {
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  subtitle: string;
  description: string;
  materialsAndComposition: string;
  priceGbp: number | null;
  salePriceGbp: number | null;
  enquiryOnly?: boolean;
  publishNow?: boolean;
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
  images: AdminProductImage[];
  variants: AdminProductVariant[];
  reason?: string;
}

export interface AdminCategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  active: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminInventoryItem {
  inventoryId: string;
  productId: string;
  variantId: string;
  productName: string;
  productSlug: string;
  productState: GovernanceWorkflowState;
  sku: string;
  variantLabel: string;
  quantity: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  availability: ProductAvailability;
  isLowStock: boolean;
  updatedAt: string;
}

export interface AdminInventoryAdjustment {
  id: string;
  sku: string;
  previousQuantity: number;
  quantityDelta: number;
  newQuantity: number;
  reason: string;
  actorEmail: string;
  createdAt: string;
}

export interface AdminStagingItem {
  id: string;
  stagingCode: string;
  importBatchId: string;
  sourceReference: string;
  supplierName: string;
  supportingDocumentation: string;
  productName: string;
  proposedSku: string;
  ingredientsAndComposition: string;
  categoryName: string;
  productDescription: string;
  retailPriceGbp: number;
  workflowState: 'PENDING_REVIEW' | 'UNDER_REVIEW' | 'NEEDS_MORE_INFORMATION' | 'REJECTED';
  publicationBlocked: boolean;
  complianceChecklistComplete: boolean;
  holdingReason: string;
  importedAt: string;
  updatedAt: string;
}

export interface AdminReviewItem {
  productId: string;
  sku: string;
  name: string;
  categoryName: string;
  description: string;
  materialsAndComposition: string;
  priceGbp: number | null;
  workflowState: GovernanceWorkflowState;
  legalEligibilityVerified: boolean;
  controlledSubstanceCleared: boolean;
  reviewNotes: string;
  reviewedAt: string | null;
  supplierName: string;
  sourceReference: string;
  supportingDocumentation: string;
  history: Array<{
    id: string;
    action: string;
    fromState: GovernanceWorkflowState | null;
    toState: GovernanceWorkflowState | null;
    actorEmail: string;
    actorRole: UserRole;
    reason: string;
    createdAt: string;
  }>;
}

export interface AdminAuditEvent {
  eventId: string;
  entityType: string;
  entityLabel: string;
  productId: string | null;
  actorUid: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  fromState: GovernanceWorkflowState | null;
  toState: GovernanceWorkflowState | null;
  reason: string;
  revisionSnapshot: Record<string, unknown> | null;
  timestamp: string;
}

export interface AdminStaffMember {
  userId: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  active: boolean;
  assignedAt: string | null;
  createdAt: string;
  actionCount: number;
  lastActivityAt: string | null;
}

export interface AdminEmailOutboxItem {
  id: string;
  eventId: string;
  recipient: string;
  sender: string;
  subject: string;
  templateId: string;
  deliveryStatus: 'QUEUED' | 'SENT' | 'FAILED' | 'SKIPPED_UNCONFIGURED';
  resendMessageId: string | null;
  retryCount: number;
  failureReason: string | null;
  createdAt: string;
  lastAttemptAt: string | null;
}

export class AdminApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = code;
  }
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    errors?: string[];
    code?: string;
    message?: string;
  };

  if (!response.ok) {
    const message =
      payload.error ??
      (Array.isArray(payload.errors) && payload.errors.length > 0 ? payload.errors.join(' ') : undefined) ??
      payload.message ??
      `Request failed with HTTP ${response.status}.`;
    throw new AdminApiError(message, response.status, payload.code);
  }

  return payload as T;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const sp = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val === undefined || val === '' || val === 'ALL') continue;
    sp.set(key, String(val));
  }
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export async function fetchAdminSession(): Promise<{
  authenticated: boolean;
  user: AdminPrincipal;
}> {
  return apiRequest('/api/admin/session');
}

export async function fetchAdminOverview(): Promise<AdminOverviewResponse> {
  return apiRequest('/api/admin/overview');
}

export async function fetchAdminProducts(params: {
  q?: string;
  categoryId?: string;
  status?: string;
  includeArchived?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ items: AdminProductItem[]; total: number; page: number; limit: number }> {
  return apiRequest(`/api/admin/products${buildQuery(params)}`);
}

export async function createAdminProductRequest(
  input: AdminProductInput
): Promise<{ accepted: boolean; productId: string }> {
  return apiRequest('/api/admin/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateAdminProductRequest(
  id: string,
  input: AdminProductInput
): Promise<{ accepted: boolean; resetToPending: boolean; workflowState: GovernanceWorkflowState }> {
  return apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function toggleAdminProductStatusRequest(
  id: string,
  active: boolean,
  reason?: string
): Promise<{ accepted: boolean; workflowState: GovernanceWorkflowState }> {
  return apiRequest(`/api/admin/products/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ active, reason }),
  });
}

export async function deleteAdminProductRequest(
  id: string,
  reason: string
): Promise<{ accepted: boolean }> {
  return apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason }),
  });
}

export async function archiveAdminProductRequest(
  id: string,
  reason: string
): Promise<{ accepted: boolean }> {
  return apiRequest(`/api/admin/products/${encodeURIComponent(id)}/archive`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function transitionAdminProductRequest(
  id: string,
  targetState: GovernanceWorkflowState,
  reason: string
): Promise<{ accepted: boolean }> {
  return apiRequest(`/api/admin/products/${encodeURIComponent(id)}/transition`, {
    method: 'POST',
    body: JSON.stringify({ targetState, reason }),
  });
}

export async function bulkTransitionAdminReviewsRequest(payload: {
  productIds?: string[];
  selectAllMatching?: { q?: string; status?: string; categoryId?: string };
  targetState: GovernanceWorkflowState;
  autoStartReview?: boolean;
  reason: string;
}): Promise<{
  accepted: boolean;
  updatedCount: number;
  skippedCount: number;
  targetState: GovernanceWorkflowState;
}> {
  return apiRequest('/api/admin/reviews/bulk-transition', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminCategories(): Promise<{ categories: AdminCategoryItem[] }> {
  return apiRequest('/api/admin/categories');
}

export async function createAdminCategoryRequest(input: {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  active: boolean;
}): Promise<{ accepted: boolean; category: AdminCategoryItem }> {
  return apiRequest('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateAdminCategoryRequest(
  id: string,
  input: {
    name: string;
    slug: string;
    description: string;
    sortOrder: number;
    active: boolean;
  }
): Promise<{ accepted: boolean; category: AdminCategoryItem }> {
  return apiRequest(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function deleteAdminCategoryRequest(
  id: string,
  reassignToCategoryId?: string
): Promise<{ accepted: boolean; reassignedCount: number }> {
  return apiRequest(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    body: JSON.stringify({ reassignToCategoryId }),
  });
}

export async function fetchAdminInventory(params: {
  q?: string;
  lowStockOnly?: boolean;
  page?: number;
  limit?: number;
}): Promise<{
  items: AdminInventoryItem[];
  adjustments: AdminInventoryAdjustment[];
  total: number;
  page: number;
  limit: number;
}> {
  return apiRequest(`/api/admin/inventory${buildQuery(params)}`);
}

export async function adjustInventoryRequest(
  variantId: string,
  input: {
    quantityDelta: number;
    lowStockThreshold?: number;
    availability?: ProductAvailability;
    reason: string;
  }
): Promise<{ accepted: boolean; newQuantity: number; availability: ProductAvailability }> {
  return apiRequest(`/api/admin/inventory/${encodeURIComponent(variantId)}/adjust`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchAdminStaging(params: {
  q?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: AdminStagingItem[]; total: number; page: number; limit: number }> {
  return apiRequest(`/api/admin/staging${buildQuery(params)}`);
}

export async function createAdminStagingRequest(input: {
  sourceReference: string;
  supplierName?: string;
  supportingDocumentation?: string;
  productName: string;
  proposedSku: string;
  ingredientsAndComposition: string;
  productCategory: string;
  productDescription: string;
  retailPriceGbp: number;
  productImages?: string[];
}): Promise<{ accepted: boolean }> {
  return apiRequest('/api/admin/staging', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateAdminStagingRequest(
  id: string,
  input: {
    productName: string;
    proposedSku: string;
    ingredientsAndComposition: string;
    categoryName: string;
    productDescription: string;
    retailPriceGbp: number;
    supplierName: string;
    sourceReference: string;
    supportingDocumentation: string;
  }
): Promise<{ accepted: boolean }> {
  return apiRequest(`/api/admin/staging/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function submitStagingForReviewRequest(
  id: string
): Promise<{ accepted: boolean; productId: string }> {
  return apiRequest(`/api/admin/staging/${encodeURIComponent(id)}/submit-review`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function rejectAdminStagingRequest(
  id: string,
  reason: string
): Promise<{ accepted: boolean }> {
  return apiRequest(`/api/admin/staging/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function fetchAdminReviews(params: {
  q?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: AdminReviewItem[]; total: number; page: number; limit: number }> {
  return apiRequest(`/api/admin/reviews${buildQuery(params)}`);
}

export async function fetchAdminAudit(params: {
  q?: string;
  actorRole?: string;
  entityType?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: AdminAuditEvent[]; total: number; page: number; limit: number }> {
  return apiRequest(`/api/admin/audit${buildQuery(params)}`);
}

export async function fetchAdminStaff(): Promise<{ staff: AdminStaffMember[] }> {
  return apiRequest('/api/admin/staff');
}

export async function assignStaffRoleRequest(input: {
  email: string;
  role: UserRole;
  active: boolean;
  reason?: string;
}): Promise<{ accepted: boolean; emailNotificationStatus?: string }> {
  return apiRequest('/api/admin/staff/role', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function provisionStaffRequest(input: {
  name: string;
  email: string;
  role: UserRole;
  reason: string;
}): Promise<{ accepted: boolean; emailNotificationStatus?: string }> {
  return apiRequest('/api/admin/staff/provision', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchAdminEmailOutbox(params: {
  q?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: AdminEmailOutboxItem[]; total: number; page: number; limit: number }> {
  return apiRequest(`/api/admin/email-outbox${buildQuery(params)}`);
}

export async function retryEmailOutboxRequest(eventId?: string): Promise<{
  retriedCount: number;
  results: Array<{ eventId: string; status: string }>;
}> {
  return apiRequest('/api/admin/email-outbox/retry', {
    method: 'POST',
    body: JSON.stringify(eventId ? { eventId } : {}),
  });
}

// --- Phase 4 Catalogue Acquisition & Review Center ---

export type AcquisitionCompletenessState =
  | 'COMPLETE'
  | 'PARTIAL'
  | 'MISSING'
  | 'NOT_PROVIDED'
  | 'REQUIRES_VERIFICATION';

export interface AcquisitionOverviewResponse {
  summary: {
    totalEligibleDiscovered: number;
    totalBatches: number;
    importedProducts: number;
    parentProducts: number;
    promotedProducts: number;
    variantsCount: number;
    categoriesCount: number;
    subcategoriesCount: number;
    missingInformationCount: number;
    duplicateCandidatesCount: number;
    complianceReviewQueueCount: number;
    rightsReviewQueueCount: number;
    pricingReviewQueueCount: number;
    publicationReadyCount: number;
    restrictedExcludedCount: number;
  };
  sourceInspectionLedger: Array<{
    sourceName: string;
    url: string;
    inspectionOutcome: string;
    authorisedForAcquisition: boolean;
    reason: string;
    discoveredCategories: string[];
    eligibleProductCount: number;
  }>;
}

export interface StagedCatalogueVariantItem {
  id: string;
  stagedProductId: string;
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
  rawSourceMetadata?: Record<string, unknown>;
}

export interface StagedCatalogueImageItem {
  id: string;
  stagedProductId: string;
  imageReference: string;
  imageUrl: string;
  imageRole: string;
  displayOrder: number;
  altText: string;
  source: string;
  usageRightsStatus:
    | 'OWNER_CREATED'
    | 'LICENSED'
    | 'SUPPLIER_AUTHORISED'
    | 'REQUIRES_VERIFICATION'
    | 'PROHIBITED_UNLICENSED';
  rightsEvidence: string;
  variantSkuRef: string;
}

export interface StagedCatalogueProductItem {
  id: string;
  stagingCode: string;
  importBatchId: string;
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
  workflowState: GovernanceWorkflowState;
  publicationBlocked: boolean;
  promotedProductId: string | null;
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
  priceStatus: string;
  proposedGbpPrice: number | null;
  pricingReviewStatus: string;
  supplierName: string;
  supplierWebsite: string;
  supplierContactRef: string;
  supportingDocumentation: string;
  sourceVerificationStatus:
    | 'VERIFIED'
    | 'PENDING_VERIFICATION'
    | 'UNVERIFIED'
    | 'REJECTED';
  inventorySource: string;
  lowStockThreshold: number;
  seoTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  indexingStatus: string;
  isRestrictedExcluded: boolean;
  complianceStatus: string;
  complianceScreeningNotes: string;
  rightsReviewStatus: string;
  completenessStatus: AcquisitionCompletenessState;
  completenessReport: {
    overall: AcquisitionCompletenessState;
    missingFields: string[];
    verificationRequiredFields: string[];
    notProvidedFields: string[];
    dimensions: Record<string, { state: AcquisitionCompletenessState; detail?: string } | AcquisitionCompletenessState>;
  } | null;
  isFixture: boolean;
  rawSourceMetadata?: Record<string, unknown>;
  changeHistory: Array<{
    timestamp: string;
    actorEmail: string;
    batchCode?: string;
    action: string;
    summary: string;
  }>;
  variants: StagedCatalogueVariantItem[];
  images: StagedCatalogueImageItem[];
  createdAt: string;
  updatedAt: string;
}

export interface StagedVariantReviewRow {
  id: string;
  stagedProductId: string;
  parentName: string;
  parentSku: string;
  parentPriceGbp: number | null;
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
  hasSkuConflict: boolean;
  hasPriceDiscrepancy: boolean;
}

export interface StagedDuplicateCandidateItem {
  id: string;
  matchReasons: string[];
  confidenceScore: number;
  fieldDiffs: Array<{ field: string; primaryValue: string; candidateValue: string }>;
  resolutionStatus: 'OPEN' | 'MERGED' | 'RETAINED_SEPARATELY' | 'REJECTED_MATCH';
  resolvedByEmail: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
  primary: {
    id: string;
    stagingCode: string;
    productName: string;
    proposedSku: string;
    supplierName: string;
    originalSourceRef: string;
    proposedGbpPrice: number | null;
    completenessStatus: AcquisitionCompletenessState;
  } | null;
  candidate: {
    id: string;
    stagingCode: string;
    productName: string;
    proposedSku: string;
    supplierName: string;
    originalSourceRef: string;
    proposedGbpPrice: number | null;
    completenessStatus: AcquisitionCompletenessState;
  } | null;
}

export interface AcquisitionCategoryHierarchyResponse {
  categories: Array<{
    id: string;
    parentId: string | null;
    slug: string;
    name: string;
    description: string;
    active: boolean;
    productCount: number;
  }>;
  stagedTaxonomyBreakdown: Array<{
    primaryCategory: string;
    subcategory: string;
    stagedCount: number;
  }>;
  duplicateCategoryAlerts: Array<{
    a: string;
    b: string;
    reason: string;
  }>;
}

export interface AcquisitionImportBatchMetrics {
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

export interface AcquisitionImportBatchItem {
  id: string;
  batchCode: string;
  sourceName: string;
  sourceUrl: string;
  sourceType: string;
  sourceRightsStatus: string;
  importedByEmail: string;
  recordsDiscovered: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsSkipped: number;
  recordsFailed: number;
  recordsRestrictedExcluded: number;
  reviewStatus: string;
  errorLog: Array<{ sourceReference: string; sku?: string; error: string }>;
  summaryNotes: string;
  importMetrics?: Partial<AcquisitionImportBatchMetrics>;
  startedAt: string;
  completedAt: string;
}

export interface SupplierFileInspectResponse {
  format: 'CSV' | 'XLSX' | 'XML' | 'JSON';
  fileName: string;
  totalSourceRows: number;
  detectedColumns: string[];
  sampleRows: Array<Record<string, unknown>>;
  suggestedMapping: Record<string, string>;
  unmappedColumns: string[];
}

export interface SupplierFileImportResponse {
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
  publishedCount?: number;
  publishedProductIds?: string[];
  unmappedColumns?: string[];
  metrics: AcquisitionImportBatchMetrics;
  previewRecords: Array<{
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
    completenessStatus: AcquisitionCompletenessState;
    missingFields: string[];
    unmappedFieldCount: number;
  }>;
  errors: Array<{ sourceReference: string; sku?: string; error: string }>;
}

export interface LiveDiscoverResponse extends SupplierFileImportResponse {
  sourcesChecked: Array<{
    id: string;
    name: string;
    url: string;
    discoveredCount: number;
    status: string;
  }>;
  discoveryErrors: Array<{ source: string; error: string }>;
}

export async function fetchAcquisitionOverview(): Promise<AcquisitionOverviewResponse> {
  return apiRequest('/api/admin/acquisition/overview');
}

export async function fetchAcquisitionProducts(params: {
  q?: string;
  completeness?: string;
  complianceStatus?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: StagedCatalogueProductItem[]; total: number; page: number; limit: number }> {
  return apiRequest(`/api/admin/acquisition/products${buildQuery(params)}`);
}

export async function updateAcquisitionProductRequest(
  id: string,
  input: {
    storefrontDescription?: string;
    shortDescription?: string;
    proposedGbpPrice?: number | null;
    supplierName?: string;
    supportingDocumentation?: string;
    sourceVerificationStatus?:
      | 'VERIFIED'
      | 'PENDING_VERIFICATION'
      | 'UNVERIFIED'
      | 'REJECTED';
    seoTitle?: string;
    metaDescription?: string;
    imageRightsUpdates?: Array<{
      imageId: string;
      usageRightsStatus: StagedCatalogueImageItem['usageRightsStatus'];
      rightsEvidence: string;
    }>;
    reason: string;
  }
): Promise<{ accepted: boolean; completeness: StagedCatalogueProductItem['completenessReport'] }> {
  return apiRequest(`/api/admin/acquisition/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function promoteAcquisitionProductRequest(
  id: string,
  publishImmediately = false
): Promise<{ accepted: boolean; productId: string }> {
  return apiRequest(`/api/admin/acquisition/products/${encodeURIComponent(id)}/promote`, {
    method: 'POST',
    body: JSON.stringify({ publishImmediately }),
  });
}

export async function discoverLiveUkEuProductsRequest(input: {
  includeWellcome: boolean;
  includePrintful: boolean;
  limitPerSource: number;
  dryRun: boolean;
  autoPublish: boolean;
}): Promise<LiveDiscoverResponse> {
  return apiRequest('/api/admin/acquisition/discover-live', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function runAcquisitionFixtureImportRequest(params: {
  dryRun?: boolean;
}): Promise<{
  ok: boolean;
  batchCode: string;
  dryRun: boolean;
  recordsDiscovered: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsSkipped: number;
  recordsFailed: number;
  recordsRestrictedExcluded: number;
  duplicateCandidatesCreated: number;
}> {
  return apiRequest('/api/admin/acquisition/import', {
    method: 'POST',
    body: JSON.stringify({
      sourceName: 'Phase 4 Non-Production Test Fixtures',
      sourceType: 'NON_PRODUCTION_TEST_FIXTURE',
      useFixtures: true,
      dryRun: Boolean(params.dryRun),
    }),
  });
}

export async function fetchAcquisitionVariants(params: {
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: StagedVariantReviewRow[]; total: number; page: number; limit: number }> {
  return apiRequest(`/api/admin/acquisition/variants${buildQuery(params)}`);
}

export async function fetchAcquisitionDuplicates(
  status?: string
): Promise<{ items: StagedDuplicateCandidateItem[] }> {
  return apiRequest(`/api/admin/acquisition/duplicates${buildQuery({ status })}`);
}

export async function resolveAcquisitionDuplicateRequest(
  id: string,
  decision: 'MERGED' | 'RETAINED_SEPARATELY' | 'REJECTED_MATCH',
  notes: string
): Promise<{ accepted: boolean }> {
  return apiRequest(`/api/admin/acquisition/duplicates/${encodeURIComponent(id)}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ decision, notes }),
  });
}

export async function fetchAcquisitionCategories(): Promise<AcquisitionCategoryHierarchyResponse> {
  return apiRequest('/api/admin/acquisition/categories');
}

export async function fetchAcquisitionBatches(params: {
  page?: number;
  limit?: number;
}): Promise<{ items: AcquisitionImportBatchItem[]; total: number; page: number; limit: number }> {
  return apiRequest(`/api/admin/acquisition/batches${buildQuery(params)}`);
}

export async function inspectSupplierFileRequest(input: {
  fileName: string;
  fileContentBase64: string;
  explicitFormat?: 'CSV' | 'XLSX' | 'XML' | 'JSON';
}): Promise<SupplierFileInspectResponse> {
  return apiRequest('/api/admin/acquisition/inspect-file', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function importSupplierFileRequest(input: {
  fileName: string;
  fileContentBase64: string;
  explicitFormat?: 'CSV' | 'XLSX' | 'XML' | 'JSON';
  sourceName: string;
  sourceUrl?: string;
  supplierName?: string;
  dryRun: boolean;
  autoPublish?: boolean;
  atomicRollbackOnError: boolean;
  columnMapping: Record<string, string>;
}): Promise<SupplierFileImportResponse> {
  return apiRequest('/api/admin/acquisition/import-file', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

// --- Orders Management ---

export type AdminOrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface AdminOrderLineItem {
  sku: string;
  name: string;
  variantLabel: string;
  quantity: number;
  unitPriceGbp: number;
}

export interface AdminOrderItem {
  id: string;
  orderReference: string;
  status: AdminOrderStatus;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  country: string;
  addressLine1: string;
  city: string;
  postcode: string;
  shippingMethod: 'uk' | 'europe' | 'international';
  shippingLabel: string;
  paymentMethod: 'bank_transfer' | 'crypto';
  subtotalGbp: number;
  shippingGbp: number;
  totalGbp: number;
  items: AdminOrderLineItem[];
  trackingNumber: string;
  customerNotes: string;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrdersResponse {
  items: AdminOrderItem[];
  total: number;
  page: number;
  limit: number;
  summary: {
    totalOrders: number;
    pendingPayment: number;
    processing: number;
    fulfilled: number;
    cancelled: number;
    totalRevenueGbp: number;
  };
}

export async function fetchAdminOrders(params: {
  q?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<AdminOrdersResponse> {
  return apiRequest(`/api/admin/orders${buildQuery(params)}`);
}

export async function updateAdminOrderRequest(
  id: string,
  patch: Partial<{
    status: AdminOrderStatus;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    country: string;
    addressLine1: string;
    city: string;
    postcode: string;
    shippingMethod: 'uk' | 'europe' | 'international';
    shippingGbp: number;
    paymentMethod: 'bank_transfer' | 'crypto';
    trackingNumber: string;
    customerNotes: string;
    adminNotes: string;
  }>
): Promise<{ order: AdminOrderItem; statusEmailStatus?: string | null }> {
  return apiRequest(`/api/admin/orders/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteAdminOrderRequest(id: string): Promise<{ deleted: boolean }> {
  return apiRequest(`/api/admin/orders/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface AdminWholesaleInquiryItem {
  id: string;
  referenceCode: string;
  name: string;
  email: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface AdminWholesaleInquiriesResponse {
  items: AdminWholesaleInquiryItem[];
}

export async function fetchAdminWholesaleInquiries(): Promise<AdminWholesaleInquiriesResponse> {
  return apiRequest('/api/admin/wholesale-inquiries');
}

export interface AdminWholesaleInvoiceItem {
  id: string;
  invoiceNumber: string;
  status: string;
  buyerEmail: string | null;
  buyerName: string | null;
  buyerNotes: string | null;
  totalUnits: number;
  appliedTierLabel: string;
  appliedDiscountPercent: number;
  retailSubtotalGbp: number;
  bulkSavingsGbp: number;
  grandTotalGbp: number;
  sentCopyToStore: boolean;
  resumeToken: string;
  createdAt: string;
  expiresAt: string;
}

export interface AdminWholesaleInvoicesResponse {
  items: AdminWholesaleInvoiceItem[];
}

export async function fetchAdminWholesaleInvoices(): Promise<AdminWholesaleInvoicesResponse> {
  return apiRequest('/api/admin/wholesale-invoices');
}

export type OrderUpdateType = 'payment' | 'tracking' | 'message' | 'request';

export interface OrderUpdatePreviewResponse {
  previewId: string;
  orderReference: string;
  customerName: string;
  recipient: string;
  subject: string;
  html: string;
  text: string;
  renderedHtmlHash: string;
  attachments: Array<{ name: string; contentType: string; sizeBytes: number }>;
  warnings: string[];
  linkedStatusChange: AdminOrderStatus | null;
}

export interface OrderCommunicationsResponse {
  orderReference: string;
  manualUpdates: Array<{
    id: string;
    updateId: string;
    type: OrderUpdateType;
    subtype: string;
    subject: string;
    recipient: string;
    adminEmail: string;
    note: string;
    attachments: Array<{ name: string; contentType: string; sizeBytes: number }>;
    linkedStatusChange: string | null;
    copyToAdmin: boolean;
    isTest: boolean;
    status: string;
    resendEmailId: string | null;
    lastError: string | null;
    renderedHtml: string;
    createdAt: string;
  }>;
  automaticEmails: Array<{
    id: string;
    eventId: string;
    templateId: string;
    subject: string;
    recipient: string;
    deliveryStatus: string;
    failureReason: string | null;
    createdAt: string;
  }>;
}

export async function fetchAdminOrderCommunications(
  orderId: string
): Promise<OrderCommunicationsResponse> {
  return apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/updates`);
}

export async function previewAdminOrderUpdate(
  orderId: string,
  payload: {
    type: OrderUpdateType;
    subtype: string;
    subject?: string;
    note?: string;
    linkedStatusChange?: AdminOrderStatus | null;
    copyToAdmin?: boolean;
    attachOrderReceiptPdf?: boolean;
    attachments?: Array<{ name: string; contentType: string; base64: string }>;
    structuredFields: Record<string, unknown>;
  }
): Promise<OrderUpdatePreviewResponse> {
  return apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/updates/preview`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function sendAdminOrderUpdate(
  orderId: string,
  payload: {
    previewId: string;
    updateId: string;
    paymentDetailsChecked?: boolean;
    sendTestToMe?: boolean;
  }
): Promise<{
  idempotentReplay: boolean;
  update: { id: string; status: string; lastError?: string | null };
}> {
  return apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/updates/send`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface LiveAutoBlogEntry {
  id: string;
  week: number;
  publishDate: string;
  publishDay: string;
  keyword: string;
  intent: string;
  contentType: string;
  workingTitle: string;
  slug: string;
  targetPage: string;
  status: string;
  url: string;
  livePublishedAt: string | null;
  quarantineReason?: string;
}

export interface LiveAutoBlogResponse {
  todayUtc: string;
  enabled: boolean;
  cadence: string;
  killSwitchEnv: string;
  totalBlogPostsInDb: number;
  entries: LiveAutoBlogEntry[];
}

export async function fetchAdminAutoBlogCalendar(): Promise<LiveAutoBlogResponse> {
  return apiRequest('/api/admin/auto-blog');
}

export async function triggerPublishDueAutoBlogs(): Promise<{
  checkedAt: string;
  todayUtc: string;
  dueCount: number;
  publishedSlugs: string[];
  alreadyPublishedCount: number;
}> {
  return apiRequest('/api/admin/auto-blog/publish-due', { method: 'POST' });
}


