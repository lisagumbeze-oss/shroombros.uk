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
  priceGbp: number;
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
  priceGbp: number;
  salePriceGbp: number | null;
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
  priceGbp: number;
  salePriceGbp: number | null;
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
  priceGbp: number;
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
