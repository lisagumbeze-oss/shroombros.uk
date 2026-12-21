import {
  MAX_SUPPLIER_FILE_BYTES,
  TARGET_ACQUISITION_FIELDS,
  type ColumnMappingConfig,
  type TargetAcquisitionField,
} from '../acquisition/supplierParser.ts';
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
  'Order & Tracking Support',
  'Merchandise & Sizing',
  'Minimum Order & Payment Enquiry',
  'Compliance & Governance',
  'General Storefront Inquiry',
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
  priceGbp: number | null;
  salePriceGbp: number | null;
  enquiryOnly: boolean;
  publishNow: boolean;
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
  images: Array<{ url: string; alt: string; isPrimary: boolean }>;
  variants: Array<{
    id?: string;
    sku: string;
    label: string;
    optionName: string;
    optionValue: string;
    priceGbp: number | null;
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
  const enquiryOnly =
    Boolean(r.enquiryOnly) || r.priceGbp === null || r.priceGbp === undefined || r.priceGbp === '';
  const priceGbp = enquiryOnly ? null : Number(r.priceGbp);
  const salePriceGbp =
    enquiryOnly || r.salePriceGbp === null || r.salePriceGbp === undefined || r.salePriceGbp === ''
      ? null
      : Number(r.salePriceGbp);
  const publishNow = Boolean(r.publishNow);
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
  if (!enquiryOnly && (priceGbp === null || !Number.isFinite(priceGbp) || priceGbp <= 0 || priceGbp > 10000)) {
    errors.push('Price in GBP must be greater than 0 and up to 10000 (or enable Price on Enquiry).');
  }
  if (
    salePriceGbp !== null &&
    (priceGbp === null || !Number.isFinite(salePriceGbp) || salePriceGbp < 0 || salePriceGbp >= priceGbp)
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
    .map((v) => {
      const vPriceNull = v.priceGbp === null || v.priceGbp === '' || v.priceGbp === undefined;
      const parsedVarPrice = vPriceNull
        ? priceGbp
        : Number.isFinite(Number(v.priceGbp)) && Number(v.priceGbp) > 0
          ? Math.round(Number(v.priceGbp) * 100) / 100
          : priceGbp;
      return {
        id: typeof v.id === 'string' && v.id.trim().length > 0 ? v.id.trim() : undefined,
        sku: typeof v.sku === 'string' ? v.sku.trim().toUpperCase() : '',
        label: typeof v.label === 'string' && v.label.trim() ? v.label.trim() : 'Standard',
        optionName: typeof v.optionName === 'string' && v.optionName.trim() ? v.optionName.trim() : 'Edition',
        optionValue: typeof v.optionValue === 'string' && v.optionValue.trim() ? v.optionValue.trim() : 'Standard',
        priceGbp: parsedVarPrice,
        salePriceGbp:
          parsedVarPrice === null || v.salePriceGbp === null || v.salePriceGbp === undefined || v.salePriceGbp === ''
            ? salePriceGbp
            : Math.round(Number(v.salePriceGbp) * 100) / 100,
        quantity: Math.max(0, Math.floor(Number(v.quantity) || 0)),
        lowStockThreshold: Math.max(0, Math.floor(Number(v.lowStockThreshold ?? 5) || 5)),
        availability: VALID_AVAILABILITY.has(String(v.availability))
          ? (String(v.availability) as AdminProductPayload['variants'][number]['availability'])
          : 'OUT_OF_STOCK',
      };
    });

  if (!Array.isArray(r.variants)) {
    variants.push({
      id: undefined,
      sku: `${sku}-STD`,
      label: 'Standard',
      optionName: 'Edition',
      optionValue: 'Standard',
      priceGbp: priceGbp !== null ? Math.round(priceGbp * 100) / 100 : null,
      salePriceGbp: salePriceGbp !== null ? Math.round(salePriceGbp * 100) / 100 : null,
      quantity: Math.max(0, Math.floor(Number(r.stockQuantity ?? 0) || 0)),
      lowStockThreshold: Math.max(0, Math.floor(Number(r.lowStockThreshold ?? 5) || 5)),
      availability: VALID_AVAILABILITY.has(String(r.availability))
        ? (String(r.availability) as AdminProductPayload['variants'][number]['availability'])
        : 'OUT_OF_STOCK',
    });
  } else {
    const seenSkus = new Set<string>();
    for (const v of variants) {
      if (!SKU_REGEX.test(v.sku)) {
        errors.push(`Variant SKU "${v.sku || '(empty)'}" must be 4–36 uppercase characters or hyphens.`);
      } else if (seenSkus.has(v.sku)) {
        errors.push(`Duplicate variant SKU "${v.sku}" in product form.`);
      }
      seenSkus.add(v.sku);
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
      priceGbp: priceGbp !== null ? Math.round(priceGbp * 100) / 100 : null,
      salePriceGbp: salePriceGbp !== null ? Math.round(salePriceGbp * 100) / 100 : null,
      enquiryOnly,
      publishNow,
      seoTitle: seoTitle || `${name} | Shroom Bros UK`,
      seoDescription: seoDescription || subtitle,
      featured,
      images,
      variants,
      reason,
    },
  };
}

export function validateProductStatusTogglePayload(body: unknown): ValidationOutcome<{
  active: boolean;
  reason: string;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  if (typeof r.active !== 'boolean') {
    return { valid: false, errors: ['Boolean "active" flag is required.'] };
  }
  const reason =
    typeof r.reason === 'string' && r.reason.trim().length >= 3
      ? r.reason.trim().slice(0, 300)
      : r.active
        ? 'Activated product visibility on storefront.'
        : 'Deactivated product visibility from storefront.';
  return { valid: true, errors: [], data: { active: r.active, reason } };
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

const VALID_DUP_DECISIONS = new Set(['MERGED', 'RETAINED_SEPARATELY', 'REJECTED_MATCH']);
const VALID_SUPPLIER_VERIFICATION = new Set([
  'VERIFIED',
  'PENDING_VERIFICATION',
  'UNVERIFIED',
  'REJECTED',
]);
const VALID_IMAGE_RIGHTS = new Set([
  'LICENSED',
  'OWNER_CREATED',
  'SUPPLIER_AUTHORISED',
  'REQUIRES_VERIFICATION',
  'PROHIBITED_UNLICENSED',
]);

export function validateAcquisitionBatchImportPayload(body: unknown): ValidationOutcome<{
  sourceName: string;
  sourceUrl: string;
  sourceType: string;
  useFixtures: boolean;
  dryRun: boolean;
  autoPublish: boolean;
  atomicRollbackOnError: boolean;
  records: unknown[];
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const useFixtures = Boolean(r.useFixtures);
  const dryRun = Boolean(r.dryRun);
  const autoPublish = Boolean(r.autoPublish) && !useFixtures;
  const atomicRollbackOnError = Boolean(r.atomicRollbackOnError);
  const sourceName =
    typeof r.sourceName === 'string' && r.sourceName.trim().length > 0
      ? r.sourceName.trim().slice(0, 140)
      : useFixtures
        ? 'Phase 4 Non-Production Test Fixtures'
        : '';
  const sourceUrl = typeof r.sourceUrl === 'string' ? r.sourceUrl.trim().slice(0, 300) : '';
  const sourceType =
    typeof r.sourceType === 'string' && r.sourceType.trim().length > 0
      ? r.sourceType.trim().slice(0, 60)
      : useFixtures
        ? 'FIXTURE_TEST'
        : 'AUTHORISED_SUPPLIER_FEED';
  const records = Array.isArray(r.records) ? r.records : [];

  const errors: string[] = [];
  if (!sourceName) {
    errors.push('sourceName is required.');
  }
  if (!useFixtures && records.length === 0) {
    errors.push('records array must contain at least 1 acquisition product item.');
  }
  if (records.length > 200) {
    errors.push('Single HTTP import batch cannot exceed 200 records.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: {
      sourceName,
      sourceUrl,
      sourceType,
      useFixtures,
      dryRun,
      autoPublish,
      atomicRollbackOnError,
      records,
    },
  };
}

export function validateStagedProductPatchPayload(body: unknown): ValidationOutcome<{
  storefrontDescription?: string;
  shortDescription?: string;
  proposedGbpPrice?: number | null;
  supplierName?: string;
  supportingDocumentation?: string;
  sourceVerificationStatus?: 'VERIFIED' | 'PENDING_VERIFICATION' | 'UNVERIFIED' | 'REJECTED';
  seoTitle?: string;
  metaDescription?: string;
  imageRightsUpdates?: Array<{
    imageId: string;
    usageRightsStatus:
      | 'LICENSED'
      | 'OWNER_CREATED'
      | 'SUPPLIER_AUTHORISED'
      | 'REQUIRES_VERIFICATION'
      | 'PROHIBITED_UNLICENSED';
    rightsEvidence: string;
  }>;
  reason: string;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const errors: string[] = [];
  const reason = typeof r.reason === 'string' ? r.reason.trim() : '';
  if (reason.length < 5 || reason.length > 400) {
    errors.push('An audit reason (5–400 characters) is required.');
  }

  let proposedGbpPrice: number | null | undefined = undefined;
  if (r.proposedGbpPrice === null || r.proposedGbpPrice === '') {
    proposedGbpPrice = null;
  } else if (r.proposedGbpPrice !== undefined) {
    const num = Number(r.proposedGbpPrice);
    if (!Number.isFinite(num) || num <= 0 || num > 10000) {
      errors.push('proposedGbpPrice must be null or a valid positive GBP amount <= 10000.');
    } else {
      proposedGbpPrice = Math.round(num * 100) / 100;
    }
  }

  let sourceVerificationStatus:
    | 'VERIFIED'
    | 'PENDING_VERIFICATION'
    | 'UNVERIFIED'
    | 'REJECTED'
    | undefined;
  if (r.sourceVerificationStatus !== undefined) {
    if (
      typeof r.sourceVerificationStatus !== 'string' ||
      !VALID_SUPPLIER_VERIFICATION.has(r.sourceVerificationStatus)
    ) {
      errors.push('Invalid sourceVerificationStatus.');
    } else {
      sourceVerificationStatus = r.sourceVerificationStatus as
        | 'VERIFIED'
        | 'PENDING_VERIFICATION'
        | 'UNVERIFIED'
        | 'REJECTED';
    }
  }

  const rawImgUpdates = Array.isArray(r.imageRightsUpdates) ? r.imageRightsUpdates : undefined;
  const imageRightsUpdates: Array<{
    imageId: string;
    usageRightsStatus:
      | 'LICENSED'
      | 'OWNER_CREATED'
      | 'SUPPLIER_AUTHORISED'
      | 'REQUIRES_VERIFICATION'
      | 'PROHIBITED_UNLICENSED';
    rightsEvidence: string;
  }> = [];

  if (rawImgUpdates) {
    for (const item of rawImgUpdates) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const imageId = typeof obj.imageId === 'string' ? obj.imageId.trim() : '';
      const status = typeof obj.usageRightsStatus === 'string' ? obj.usageRightsStatus.trim() : '';
      const rightsEvidence =
        typeof obj.rightsEvidence === 'string' ? obj.rightsEvidence.trim().slice(0, 300) : '';
      if (imageId && VALID_IMAGE_RIGHTS.has(status)) {
        imageRightsUpdates.push({
          imageId,
          usageRightsStatus: status as
            | 'LICENSED'
            | 'OWNER_CREATED'
            | 'SUPPLIER_AUTHORISED'
            | 'REQUIRES_VERIFICATION'
            | 'PROHIBITED_UNLICENSED',
          rightsEvidence,
        });
      }
    }
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: {
      storefrontDescription:
        typeof r.storefrontDescription === 'string' ? r.storefrontDescription.trim() : undefined,
      shortDescription:
        typeof r.shortDescription === 'string' ? r.shortDescription.trim() : undefined,
      proposedGbpPrice,
      supplierName: typeof r.supplierName === 'string' ? r.supplierName.trim() : undefined,
      supportingDocumentation:
        typeof r.supportingDocumentation === 'string'
          ? r.supportingDocumentation.trim()
          : undefined,
      sourceVerificationStatus,
      seoTitle: typeof r.seoTitle === 'string' ? r.seoTitle.trim().slice(0, 120) : undefined,
      metaDescription:
        typeof r.metaDescription === 'string' ? r.metaDescription.trim().slice(0, 320) : undefined,
      imageRightsUpdates: imageRightsUpdates.length > 0 ? imageRightsUpdates : undefined,
      reason,
    },
  };
}

export function validateDuplicateResolutionPayload(body: unknown): ValidationOutcome<{
  decision: 'MERGED' | 'RETAINED_SEPARATELY' | 'REJECTED_MATCH';
  notes: string;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const decision = typeof r.decision === 'string' ? r.decision.trim() : '';
  const notes = typeof r.notes === 'string' ? r.notes.trim() : '';
  const errors: string[] = [];

  if (!VALID_DUP_DECISIONS.has(decision)) {
    errors.push('Decision must be MERGED, RETAINED_SEPARATELY, or REJECTED_MATCH.');
  }
  if (notes.length < 5 || notes.length > 400) {
    errors.push('Resolution notes (5–400 characters) are required.');
  }
  if (errors.length > 0) return { valid: false, errors };

  return {
    valid: true,
    errors: [],
    data: {
      decision: decision as 'MERGED' | 'RETAINED_SEPARATELY' | 'REJECTED_MATCH',
      notes,
    },
  };
}

const VALID_FEED_FORMATS = new Set(['CSV', 'XLSX', 'XML', 'JSON']);
const TARGET_FIELD_SET = new Set<string>(TARGET_ACQUISITION_FIELDS);

export function validateSupplierFileInspectPayload(body: unknown): ValidationOutcome<{
  fileName: string;
  buffer: Buffer;
  explicitFormat?: 'CSV' | 'XLSX' | 'XML' | 'JSON';
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const errors: string[] = [];

  const fileName = typeof r.fileName === 'string' ? r.fileName.trim().slice(0, 180) : '';
  const base64 = typeof r.fileContentBase64 === 'string' ? r.fileContentBase64.trim() : '';
  const fmtRaw = typeof r.explicitFormat === 'string' ? r.explicitFormat.trim().toUpperCase() : '';

  if (!fileName) errors.push('fileName is required.');
  if (!base64) errors.push('fileContentBase64 is required.');
  if (fmtRaw && !VALID_FEED_FORMATS.has(fmtRaw)) {
    errors.push('explicitFormat must be CSV, XLSX, XML, or JSON.');
  }

  let buffer = Buffer.alloc(0);
  if (base64) {
    buffer = Buffer.from(base64, 'base64');
    if (buffer.byteLength === 0) {
      errors.push('Uploaded file content is empty or invalid base64.');
    } else if (buffer.byteLength > MAX_SUPPLIER_FILE_BYTES) {
      errors.push(`Uploaded file exceeds ${MAX_SUPPLIER_FILE_BYTES / (1024 * 1024)} MB limit.`);
    }
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: {
      fileName,
      buffer,
      explicitFormat: fmtRaw ? (fmtRaw as 'CSV' | 'XLSX' | 'XML' | 'JSON') : undefined,
    },
  };
}

export function validateSupplierFileImportPayload(body: unknown): ValidationOutcome<{
  fileName: string;
  buffer: Buffer;
  explicitFormat?: 'CSV' | 'XLSX' | 'XML' | 'JSON';
  sourceName: string;
  sourceUrl: string;
  supplierName: string;
  dryRun: boolean;
  autoPublish: boolean;
  atomicRollbackOnError: boolean;
  columnMapping: ColumnMappingConfig;
}> {
  const baseCheck = validateSupplierFileInspectPayload(body);
  if (!baseCheck.valid || !baseCheck.data) {
    return { valid: false, errors: baseCheck.errors };
  }
  const r = body as Record<string, unknown>;
  const errors: string[] = [];

  const sourceName =
    typeof r.sourceName === 'string' && r.sourceName.trim().length > 0
      ? r.sourceName.trim().slice(0, 140)
      : baseCheck.data.fileName;
  const sourceUrl = typeof r.sourceUrl === 'string' ? r.sourceUrl.trim().slice(0, 300) : '';
  const supplierName = typeof r.supplierName === 'string' ? r.supplierName.trim().slice(0, 140) : '';
  const dryRun = Boolean(r.dryRun);
  const autoPublish = Boolean(r.autoPublish);
  const atomicRollbackOnError = Boolean(r.atomicRollbackOnError);

  const columnMapping: ColumnMappingConfig = {};
  if (r.columnMapping !== undefined) {
    if (!r.columnMapping || typeof r.columnMapping !== 'object' || Array.isArray(r.columnMapping)) {
      errors.push('columnMapping must be a key-value map object.');
    } else {
      for (const [targetKey, sourceCol] of Object.entries(r.columnMapping as Record<string, unknown>)) {
        if (!TARGET_FIELD_SET.has(targetKey)) {
          errors.push(`Unknown target field in columnMapping: "${targetKey}".`);
          continue;
        }
        if (typeof sourceCol === 'string' && sourceCol.trim()) {
          columnMapping[targetKey as TargetAcquisitionField] = sourceCol.trim().slice(0, 140);
        }
      }
    }
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: {
      ...baseCheck.data,
      sourceName,
      sourceUrl,
      supplierName,
      dryRun,
      autoPublish,
      atomicRollbackOnError,
      columnMapping,
    },
  };
}

export function validateLiveDiscoverPayload(body: unknown): ValidationOutcome<{
  includeWellcome: boolean;
  includePrintful: boolean;
  limitPerSource: number;
  dryRun: boolean;
  autoPublish: boolean;
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request payload must be a JSON object.'] };
  }
  const r = body as Record<string, unknown>;
  const includeWellcome = typeof r.includeWellcome === 'boolean' ? r.includeWellcome : true;
  const includePrintful = typeof r.includePrintful === 'boolean' ? r.includePrintful : true;
  const rawLimit = Number(r.limitPerSource ?? 6);
  const limitPerSource = Number.isFinite(rawLimit) ? Math.max(1, Math.min(20, Math.floor(rawLimit))) : 6;
  const dryRun = typeof r.dryRun === 'boolean' ? r.dryRun : true;
  const autoPublish = Boolean(r.autoPublish) && !dryRun;

  if (!includeWellcome && !includePrintful) {
    return { valid: false, errors: ['Select at least one live UK/EU catalogue source to discover.'] };
  }

  return {
    valid: true,
    errors: [],
    data: {
      includeWellcome,
      includePrintful,
      limitPerSource,
      dryRun,
      autoPublish,
    },
  };
}




