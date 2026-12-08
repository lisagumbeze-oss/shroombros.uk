import type { GovernanceWorkflowState, ProductCategory } from '../shared/types.ts';

export interface ValidationOutcome<T> {
  valid: boolean;
  errors: string[];
  data?: T;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const VALID_CATEGORIES: ReadonlySet<ProductCategory> = new Set<ProductCategory>([
  'Carry Goods',
  'Homeware',
  'Stationery',
  'Apparel',
  'Gifting',
  'Art & Prints',
]);

const VALID_WORKFLOW_STATES: ReadonlySet<GovernanceWorkflowState> = new Set<GovernanceWorkflowState>([
  'PENDING_REVIEW',
  'UNDER_REVIEW',
  'APPROVED',
  'PUBLISHED',
  'REJECTED',
  'SUSPENDED',
  'NEEDS_MORE_INFORMATION',
]);

export function validateNewsletterPayload(body: unknown): ValidationOutcome<{ email: string }> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const rawEmail = (body as Record<string, unknown>).email;
  if (typeof rawEmail !== 'string') {
    return { valid: false, errors: ['Email address is required.'] };
  }
  const email = rawEmail.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    return { valid: false, errors: ['Please enter a valid UK or international email address.'] };
  }
  return { valid: true, errors: [], data: { email } };
}

export interface ContactInquiryInput {
  name: string;
  email: string;
  topic: string;
  message: string;
}

const ALLOWED_TOPICS = new Set([
  'General Storefront Inquiry',
  'Merchandise & Sizing',
  'Compliance & Governance',
  'Press & Partnerships',
]);

export function validateContactPayload(body: unknown): ValidationOutcome<ContactInquiryInput> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }

  const record = body as Record<string, unknown>;
  const errors: string[] = [];

  const name = typeof record.name === 'string' ? record.name.trim() : '';
  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  const topic = typeof record.topic === 'string' ? record.topic.trim() : '';
  const message = typeof record.message === 'string' ? record.message.trim() : '';

  if (name.length < 2 || name.length > 100) {
    errors.push('Full name must be between 2 and 100 characters.');
  }
  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    errors.push('Please provide a valid email address.');
  }
  if (!ALLOWED_TOPICS.has(topic)) {
    errors.push('Please select a valid inquiry topic.');
  }
  if (message.length < 10 || message.length > 2000) {
    errors.push('Message must be between 10 and 2000 characters.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: { name, email, topic, message },
  };
}

export function validateGovernanceTransitionPayload(body: unknown): ValidationOutcome<{
  targetState: GovernanceWorkflowState;
  reason: string;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const record = body as Record<string, unknown>;
  const targetState = record.targetState;
  const reason = typeof record.reason === 'string' ? record.reason.trim() : '';
  const errors: string[] = [];

  if (
    typeof targetState !== 'string' ||
    !VALID_WORKFLOW_STATES.has(targetState as GovernanceWorkflowState)
  ) {
    errors.push('A valid target governance workflow state is required.');
  }
  if (reason.length < 8 || reason.length > 500) {
    errors.push('Audit reason must be between 8 and 500 characters.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: { targetState: targetState as GovernanceWorkflowState, reason },
  };
}

export function sanitizeSearchQuery(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, 80).toLowerCase();
}

export function sanitizeCategoryQuery(raw: unknown): ProductCategory | 'All' | null {
  if (raw === undefined) return null;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed === 'All') return 'All';
  if (VALID_CATEGORIES.has(trimmed as ProductCategory)) {
    return trimmed as ProductCategory;
  }
  return null;
}

export function sanitizePaginationQuery(rawPage: unknown, rawLimit: unknown): {
  page: number;
  limit: number;
} {
  const parsedPage = typeof rawPage === 'string' ? Number(rawPage) : 1;
  const parsedLimit = typeof rawLimit === 'string' ? Number(rawLimit) : 24;
  return {
    page: Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1,
    limit:
      Number.isFinite(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 50
        ? Math.floor(parsedLimit)
        : 24,
  };
}

const ASSIGNABLE_ROLES = new Set([
  'OWNER_ADMIN',
  'COMPLIANCE_REVIEWER',
  'CATALOGUE_MANAGER',
  'CUSTOMER',
]);

export function validateStaffRoleAssignmentPayload(body: unknown): ValidationOutcome<{
  targetEmail: string;
  role: 'OWNER_ADMIN' | 'COMPLIANCE_REVIEWER' | 'CATALOGUE_MANAGER' | 'CUSTOMER';
  active: boolean;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const record = body as Record<string, unknown>;
  const targetEmail = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  const role = typeof record.role === 'string' ? record.role.trim() : '';
  const active = typeof record.active === 'boolean' ? record.active : true;
  const errors: string[] = [];

  if (targetEmail.length > 254 || !EMAIL_REGEX.test(targetEmail)) {
    errors.push('A valid staff user email address is required.');
  }
  if (!ASSIGNABLE_ROLES.has(role)) {
    errors.push('A valid RBAC role identifier is required.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: {
      targetEmail,
      role: role as 'OWNER_ADMIN' | 'COMPLIANCE_REVIEWER' | 'CATALOGUE_MANAGER' | 'CUSTOMER',
      active,
    },
  };
}

export function validateMaterialEditPayload(body: unknown): ValidationOutcome<{
  updates: Partial<{
    name: string;
    sku: string;
    category: ProductCategory;
    description: string;
    materialsAndComposition: string;
  }>;
  reason: string;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const record = body as Record<string, unknown>;
  const reason = typeof record.reason === 'string' ? record.reason.trim() : '';
  const errors: string[] = [];
  const updates: Partial<{
    name: string;
    sku: string;
    category: ProductCategory;
    description: string;
    materialsAndComposition: string;
  }> = {};

  if (typeof record.name === 'string' && record.name.trim().length > 0) {
    updates.name = record.name.trim();
  }
  if (typeof record.sku === 'string' && record.sku.trim().length > 0) {
    updates.sku = record.sku.trim().toUpperCase();
  }
  if (typeof record.category === 'string') {
    if (!VALID_CATEGORIES.has(record.category as ProductCategory)) {
      errors.push('Invalid product category.');
    } else {
      updates.category = record.category as ProductCategory;
    }
  }
  if (typeof record.description === 'string' && record.description.trim().length > 0) {
    updates.description = record.description.trim();
  }
  if (
    typeof record.materialsAndComposition === 'string' &&
    record.materialsAndComposition.trim().length > 0
  ) {
    updates.materialsAndComposition = record.materialsAndComposition.trim();
  }

  if (Object.keys(updates).length === 0) {
    errors.push('At least one product compliance field update is required.');
  }
  if (reason.length < 8 || reason.length > 500) {
    errors.push('Substantive audit reason (8–500 characters) is required.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, errors: [], data: { updates, reason } };
}

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SKU_REGEX = /^[A-Z0-9-]{4,36}$/;

function isSafeImagePath(url: string): boolean {
  const clean = url.trim();
  if (!clean) return false;
  if (clean.startsWith('/')) return true;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface AdminProductPayload {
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
  images: Array<{ url: string; alt: string; isPrimary: boolean }>;
  variants: Array<{
    sku: string;
    label: string;
    optionName: string;
    optionValue: string;
    priceGbp: number;
    salePriceGbp: number | null;
    quantity: number;
    lowStockThreshold: number;
    availability: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'DEMO_ONLY';
  }>;
  reason?: string;
}

const VALID_AVAILABILITY = new Set(['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'DEMO_ONLY']);

export function validateAdminProductPayload(
  body: unknown,
  requireReason = false
): ValidationOutcome<AdminProductPayload> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const errors: string[] = [];

  const name = typeof r.name === 'string' ? r.name.trim() : '';
  const slug = typeof r.slug === 'string' ? r.slug.trim().toLowerCase() : '';
  const sku = typeof r.sku === 'string' ? r.sku.trim().toUpperCase() : '';
  const categoryId = typeof r.categoryId === 'string' ? r.categoryId.trim() : '';
  const subtitle = typeof r.subtitle === 'string' ? r.subtitle.trim() : '';
  const description = typeof r.description === 'string' ? r.description.trim() : '';
  const materialsAndComposition =
    typeof r.materialsAndComposition === 'string' ? r.materialsAndComposition.trim() : '';
  const priceGbp = Number(r.priceGbp);
  const salePriceGbp =
    r.salePriceGbp === null || r.salePriceGbp === undefined || r.salePriceGbp === ''
      ? null
      : Number(r.salePriceGbp);
  const seoTitle = typeof r.seoTitle === 'string' ? r.seoTitle.trim() : '';
  const seoDescription = typeof r.seoDescription === 'string' ? r.seoDescription.trim() : '';
  const featured = Boolean(r.featured);
  const reason = typeof r.reason === 'string' ? r.reason.trim() : undefined;

  if (name.length < 3 || name.length > 140) errors.push('Product name must be 3–140 characters.');
  if (!SLUG_REGEX.test(slug) || slug.length > 120) {
    errors.push('Slug must use lowercase letters, numbers, and hyphens only.');
  }
  if (!SKU_REGEX.test(sku)) {
    errors.push('SKU must be 4–36 uppercase alphanumeric characters or hyphens.');
  }
  if (categoryId.length < 8) errors.push('Valid category ID is required.');
  if (subtitle.length < 3 || subtitle.length > 180) {
    errors.push('Short description must be 3–180 characters.');
  }
  if (description.length < 15 || description.length > 2500) {
    errors.push('Full description must be 15–2500 characters.');
  }
  if (materialsAndComposition.length < 5 || materialsAndComposition.length > 600) {
    errors.push('Materials / ingredients composition must be 5–600 characters.');
  }
  if (!Number.isFinite(priceGbp) || priceGbp <= 0 || priceGbp > 10000) {
    errors.push('Price in GBP must be greater than 0 and up to 10000.');
  }
  if (
    salePriceGbp !== null &&
    (!Number.isFinite(salePriceGbp) || salePriceGbp < 0 || salePriceGbp >= priceGbp)
  ) {
    errors.push('Sale price must be non-negative and lower than standard GBP price.');
  }
  if (seoTitle.length > 120) errors.push('SEO title cannot exceed 120 characters.');
  if (seoDescription.length > 320) errors.push('SEO description cannot exceed 320 characters.');

  if (requireReason && (!reason || reason.length < 5)) {
    errors.push('Please provide a brief edit reason (at least 5 characters).');
  }

  const rawImages = Array.isArray(r.images) ? r.images : [];
  const images = rawImages
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((img, idx) => ({
      url: typeof img.url === 'string' ? img.url.trim() : '',
      alt: typeof img.alt === 'string' ? img.alt.trim() : name,
      isPrimary: typeof img.isPrimary === 'boolean' ? img.isPrimary : idx === 0,
    }))
    .filter((img) => isSafeImagePath(img.url));

  const rawVariants = Array.isArray(r.variants) ? r.variants : [];
  const variants = rawVariants
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((v) => ({
      sku: typeof v.sku === 'string' ? v.sku.trim().toUpperCase() : '',
      label: typeof v.label === 'string' ? v.label.trim() : 'Standard',
      optionName: typeof v.optionName === 'string' ? v.optionName.trim() : 'Edition',
      optionValue: typeof v.optionValue === 'string' ? v.optionValue.trim() : 'Standard',
      priceGbp: Number.isFinite(Number(v.priceGbp)) && Number(v.priceGbp) > 0 ? Number(v.priceGbp) : priceGbp,
      salePriceGbp:
        v.salePriceGbp === null || v.salePriceGbp === undefined || v.salePriceGbp === ''
          ? salePriceGbp
          : Number(v.salePriceGbp),
      quantity: Math.max(0, Math.floor(Number(v.quantity) || 0)),
      lowStockThreshold: Math.max(0, Math.floor(Number(v.lowStockThreshold ?? 5) || 5)),
      availability: VALID_AVAILABILITY.has(String(v.availability))
        ? (String(v.availability) as AdminProductPayload['variants'][number]['availability'])
        : 'OUT_OF_STOCK',
    }));

  if (variants.length === 0) {
    variants.push({
      sku: `${sku}-STD`,
      label: 'Standard',
      optionName: 'Edition',
      optionValue: 'Standard',
      priceGbp,
      salePriceGbp,
      quantity: Math.max(0, Math.floor(Number(r.stockQuantity ?? 0) || 0)),
      lowStockThreshold: Math.max(0, Math.floor(Number(r.lowStockThreshold ?? 5) || 5)),
      availability: VALID_AVAILABILITY.has(String(r.availability))
        ? (String(r.availability) as AdminProductPayload['variants'][number]['availability'])
        : 'OUT_OF_STOCK',
    });
  } else {
    for (const v of variants) {
      if (!SKU_REGEX.test(v.sku)) {
        errors.push(`Variant SKU "${v.sku || '(empty)'}" must be 4–36 uppercase characters or hyphens.`);
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: {
      name,
      slug,
      sku,
      categoryId,
      subtitle,
      description,
      materialsAndComposition,
      priceGbp: Math.round(priceGbp * 100) / 100,
      salePriceGbp: salePriceGbp !== null ? Math.round(salePriceGbp * 100) / 100 : null,
      seoTitle: seoTitle || `${name} | Shroom Bros UK`,
      seoDescription: seoDescription || subtitle,
      featured,
      images,
      variants,
      reason,
    },
  };
}

export function validateAdminCategoryPayload(body: unknown): ValidationOutcome<{
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  active: boolean;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const errors: string[] = [];

  const name = typeof r.name === 'string' ? r.name.trim() : '';
  const slug = typeof r.slug === 'string' ? r.slug.trim().toLowerCase() : '';
  const description = typeof r.description === 'string' ? r.description.trim() : '';
  const sortOrder = Math.max(0, Math.floor(Number(r.sortOrder ?? 0) || 0));
  const active = typeof r.active === 'boolean' ? r.active : true;

  if (name.length < 2 || name.length > 80) errors.push('Category name must be 2–80 characters.');
  if (!SLUG_REGEX.test(slug) || slug.length > 80) {
    errors.push('Category slug must use lowercase letters, numbers, and hyphens only.');
  }
  if (description.length > 400) errors.push('Category description cannot exceed 400 characters.');

  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, errors: [], data: { name, slug, description, sortOrder, active } };
}

export function validateInventoryAdjustmentPayload(body: unknown): ValidationOutcome<{
  quantityDelta: number;
  lowStockThreshold?: number;
  availability?: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'DEMO_ONLY';
  reason: string;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const errors: string[] = [];

  const quantityDelta = Number(r.quantityDelta);
  const reason = typeof r.reason === 'string' ? r.reason.trim() : '';
  const lowStockThreshold =
    r.lowStockThreshold !== undefined ? Math.floor(Number(r.lowStockThreshold)) : undefined;
  const availability =
    typeof r.availability === 'string' && VALID_AVAILABILITY.has(r.availability)
      ? (r.availability as 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'DEMO_ONLY')
      : undefined;

  if (!Number.isInteger(quantityDelta) || Math.abs(quantityDelta) > 100000) {
    errors.push('Quantity adjustment delta must be a valid integer.');
  }
  if (
    lowStockThreshold !== undefined &&
    (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > 10000)
  ) {
    errors.push('Low-stock threshold must be a non-negative integer.');
  }
  if (reason.length < 5 || reason.length > 400) {
    errors.push('Adjustment reason must be between 5 and 400 characters.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: { quantityDelta, lowStockThreshold, availability, reason },
  };
}

export function validateStagingUpdatePayload(body: unknown): ValidationOutcome<{
  productName: string;
  proposedSku: string;
  ingredientsAndComposition: string;
  categoryName: string;
  productDescription: string;
  retailPriceGbp: number;
  supplierName: string;
  sourceReference: string;
  supportingDocumentation: string;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const errors: string[] = [];

  const productName = typeof r.productName === 'string' ? r.productName.trim() : '';
  const proposedSku = typeof r.proposedSku === 'string' ? r.proposedSku.trim().toUpperCase() : '';
  const ingredientsAndComposition =
    typeof r.ingredientsAndComposition === 'string' ? r.ingredientsAndComposition.trim() : '';
  const categoryName = typeof r.categoryName === 'string' ? r.categoryName.trim() : '';
  const productDescription =
    typeof r.productDescription === 'string' ? r.productDescription.trim() : '';
  const retailPriceGbp = Number(r.retailPriceGbp);
  const supplierName = typeof r.supplierName === 'string' ? r.supplierName.trim() : '';
  const sourceReference = typeof r.sourceReference === 'string' ? r.sourceReference.trim() : '';
  const supportingDocumentation =
    typeof r.supportingDocumentation === 'string' ? r.supportingDocumentation.trim() : '';

  if (productName.length < 3 || productName.length > 140) {
    errors.push('Product name must be 3–140 characters.');
  }
  if (!SKU_REGEX.test(proposedSku)) {
    errors.push('Proposed SKU must be 4–36 uppercase characters or hyphens.');
  }
  if (ingredientsAndComposition.length < 5 || ingredientsAndComposition.length > 600) {
    errors.push('Ingredients and composition must be 5–600 characters.');
  }
  if (categoryName.length < 2 || categoryName.length > 80) {
    errors.push('Category name is required.');
  }
  if (productDescription.length < 15 || productDescription.length > 1500) {
    errors.push('Product description must be 15–1500 characters.');
  }
  if (!Number.isFinite(retailPriceGbp) || retailPriceGbp <= 0 || retailPriceGbp > 10000) {
    errors.push('Retail price in GBP must be greater than 0.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: {
      productName,
      proposedSku,
      ingredientsAndComposition,
      categoryName,
      productDescription,
      retailPriceGbp: Math.round(retailPriceGbp * 100) / 100,
      supplierName,
      sourceReference,
      supportingDocumentation,
    },
  };
}

export function validateStaffProvisionPayload(body: unknown): ValidationOutcome<{
  name: string;
  email: string;
  role: 'OWNER_ADMIN' | 'COMPLIANCE_REVIEWER' | 'CATALOGUE_MANAGER' | 'CUSTOMER';
  reason: string;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const errors: string[] = [];
  const name = typeof r.name === 'string' ? r.name.trim() : '';
  const email = typeof r.email === 'string' ? r.email.trim().toLowerCase() : '';
  const role = typeof r.role === 'string' ? r.role.trim() : '';
  const reason = typeof r.reason === 'string' ? r.reason.trim() : '';

  if (name.length < 2 || name.length > 100) errors.push('Staff full name must be 2–100 characters.');
  if (email.length > 254 || !EMAIL_REGEX.test(email)) errors.push('Valid email address is required.');
  if (!ASSIGNABLE_ROLES.has(role)) errors.push('Valid RBAC role is required.');
  if (reason.length < 8 || reason.length > 400) {
    errors.push('Substantive audit reason (8–400 characters) is required.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: {
      name,
      email,
      role: role as 'OWNER_ADMIN' | 'COMPLIANCE_REVIEWER' | 'CATALOGUE_MANAGER' | 'CUSTOMER',
      reason,
    },
  };
}


