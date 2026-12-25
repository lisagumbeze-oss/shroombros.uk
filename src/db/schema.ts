import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

/**
 * Shroom Bros UK — Neon PostgreSQL Relational Schema (Drizzle ORM)
 *
 * Designed for:
 * - Vercel Serverless Functions (lhr1) + Neon PostgreSQL (aws-eu-west-2)
 * - Strict separation of public catalogue reads from governance/staging/audit tables
 * - Better Auth session, account, verification, and owner-controlled staff RBAC
 * - Resend transactional email outbox reliability
 */

export const governanceWorkflowStateEnum = pgEnum('governance_workflow_state', [
  'PENDING_REVIEW',
  'UNDER_REVIEW',
  'APPROVED',
  'PUBLISHED',
  'NEEDS_MORE_INFORMATION',
  'REJECTED',
  'SUSPENDED',
]);

export const userRoleEnum = pgEnum('user_role', [
  'OWNER_ADMIN',
  'COMPLIANCE_REVIEWER',
  'CATALOGUE_MANAGER',
  'CUSTOMER',
]);

export const productAvailabilityEnum = pgEnum('product_availability', [
  'IN_STOCK',
  'LOW_STOCK',
  'OUT_OF_STOCK',
  'DEMO_ONLY',
]);

export const newsletterStatusEnum = pgEnum('newsletter_status', [
  'PENDING_CONFIRMATION',
  'SUBSCRIBED',
  'UNSUBSCRIBED',
]);

export const emailDeliveryStatusEnum = pgEnum('email_delivery_status', [
  'QUEUED',
  'SENT',
  'FAILED',
  'SKIPPED_UNCONFIGURED',
]);

export const completenessStateEnum = pgEnum('completeness_state', [
  'COMPLETE',
  'PARTIAL',
  'MISSING',
  'NOT_PROVIDED',
  'REQUIRES_VERIFICATION',
]);

export const supplierVerificationStatusEnum = pgEnum('supplier_verification_status', [
  'VERIFIED',
  'PENDING_VERIFICATION',
  'UNVERIFIED',
  'REJECTED',
]);

export const imageRightsStatusEnum = pgEnum('image_rights_status', [
  'LICENSED',
  'OWNER_CREATED',
  'SUPPLIER_AUTHORISED',
  'REQUIRES_VERIFICATION',
  'PROHIBITED_UNLICENSED',
]);

export const duplicateResolutionStatusEnum = pgEnum('duplicate_resolution_status', [
  'OPEN',
  'MERGED',
  'RETAINED_SEPARATELY',
  'REJECTED_MATCH',
]);

// --- 1-5: Product Catalogue & Inventory ---

export const productCategories = pgTable(
  'product_categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    parentId: uuid('parent_id').references((): AnyPgColumn => productCategories.id, {
      onDelete: 'set null',
    }),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull().unique(),
    description: text('description').notNull().default(''),
    sourceReference: text('source_reference').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_product_categories_sort').on(table.sortOrder),
    index('idx_product_categories_active').on(table.active),
    index('idx_product_categories_parent').on(table.parentId),
  ]
);

export const products = pgTable(
  'products',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => productCategories.id, { onDelete: 'restrict' }),
    subcategoryId: uuid('subcategory_id').references(() => productCategories.id, {
      onDelete: 'set null',
    }),
    parentProductId: uuid('parent_product_id').references((): AnyPgColumn => products.id, {
      onDelete: 'set null',
    }),
    slug: text('slug').notNull().unique(),
    sku: text('sku').notNull().unique(),
    name: text('name').notNull(),
    brand: text('brand').notNull().default('Shroom Bros UK'),
    productType: text('product_type').notNull().default('Physical Merchandise'),
    supplierProductRef: text('supplier_product_ref').notNull().default(''),
    originalSourceRef: text('original_source_ref').notNull().default(''),
    sourceName: text('source_name').notNull().default(''),
    subtitle: text('subtitle').notNull(),
    shortDescription: text('short_description').notNull().default(''),
    description: text('description').notNull(),
    details: jsonb('details').$type<string[]>().notNull().default([]),
    specifications: jsonb('specifications').$type<Record<string, string>>().notNull().default({}),
    materialsAndComposition: text('materials_and_composition').notNull(),
    usageInstructions: text('usage_instructions').notNull().default(''),
    warnings: text('warnings').notNull().default(''),
    storageInfo: text('storage_info').notNull().default(''),
    additionalNotes: text('additional_notes').notNull().default(''),
    currency: text('currency').notNull().default('GBP'),
    priceGbp: numeric('price_gbp', { precision: 10, scale: 2 }),
    salePriceGbp: numeric('sale_price_gbp', { precision: 10, scale: 2 }),
    enquiryOnly: boolean('enquiry_only').notNull().default(false),
    searchKeywords: jsonb('search_keywords').$type<string[]>().notNull().default([]),
    searchTags: jsonb('search_tags').$type<string[]>().notNull().default([]),
    materialSummary: text('material_summary').notNull().default(''),
    searchableText: text('searchable_text').notNull().default(''),
    seoTitle: text('seo_title').notNull(),
    seoDescription: text('seo_description').notNull(),
    seoNoIndex: boolean('seo_no_index').notNull().default(true),
    workflowState: governanceWorkflowStateEnum('workflow_state')
      .notNull()
      .default('PENDING_REVIEW'),
    archived: boolean('archived').notNull().default(false),
    isDemo: boolean('is_demo').notNull().default(false),
    featured: boolean('featured').notNull().default(false),
    publicComplianceNotice: text('public_compliance_notice')
      .notNull()
      .default('Verified lawful UK retail merchandise.'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_products_workflow_state').on(table.workflowState),
    index('idx_products_category_id').on(table.categoryId),
    index('idx_products_featured').on(table.featured),
    index('idx_products_archived').on(table.archived),
    check('chk_products_currency_gbp', sql`${table.currency} = 'GBP'`),
    check(
      'chk_products_price_positive',
      sql`${table.priceGbp} IS NULL OR ${table.priceGbp} >= 0`
    ),
    check(
      'chk_products_sale_price_valid',
      sql`${table.salePriceGbp} IS NULL OR ${table.salePriceGbp} >= 0`
    ),
  ]
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sku: text('sku').notNull().unique(),
    supplierRef: text('supplier_ref').notNull().default(''),
    label: text('label').notNull(),
    optionName: text('option_name').notNull(),
    optionValue: text('option_value').notNull(),
    priceGbp: numeric('price_gbp', { precision: 10, scale: 2 }),
    salePriceGbp: numeric('sale_price_gbp', { precision: 10, scale: 2 }),
    availability: productAvailabilityEnum('availability').notNull().default('DEMO_ONLY'),
    variantImageUrl: text('variant_image_url'),
    weightGrams: integer('weight_grams'),
    dimensions: text('dimensions'),
    active: boolean('active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_product_variants_product_id').on(table.productId),
    check(
      'chk_variants_price_positive',
      sql`${table.priceGbp} IS NULL OR ${table.priceGbp} >= 0`
    ),
  ]
);

export const productImages = pgTable(
  'product_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
    url: text('url').notNull(),
    alt: text('alt').notNull(),
    aspectRatio: text('aspect_ratio').notNull().default('4:3'),
    imageRole: text('image_role').notNull().default('GALLERY'),
    source: text('source').notNull().default(''),
    usageRightsStatus: imageRightsStatusEnum('usage_rights_status')
      .notNull()
      .default('REQUIRES_VERIFICATION'),
    rightsEvidence: text('rights_evidence').notNull().default(''),
    isPrimary: boolean('is_primary').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('idx_product_images_product_id').on(table.productId)]
);

export const inventory = pgTable(
  'inventory',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id')
      .notNull()
      .unique()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').notNull().default(0),
    lowStockThreshold: integer('low_stock_threshold').notNull().default(5),
    trackInventory: boolean('track_inventory').notNull().default(true),
    availability: productAvailabilityEnum('availability').notNull().default('DEMO_ONLY'),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_inventory_product_id').on(table.productId),
    check('chk_inventory_quantity_non_negative', sql`${table.quantity} >= 0`),
  ]
);

export const inventoryAdjustments = pgTable(
  'inventory_adjustments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    inventoryId: uuid('inventory_id')
      .notNull()
      .references(() => inventory.id, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id')
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    sku: text('sku').notNull(),
    previousQuantity: integer('previous_quantity').notNull(),
    quantityDelta: integer('quantity_delta').notNull(),
    newQuantity: integer('new_quantity').notNull(),
    reason: text('reason').notNull(),
    actorUserId: text('actor_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    actorEmail: text('actor_email').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_inventory_adj_product_id').on(table.productId),
    index('idx_inventory_adj_variant_id').on(table.variantId),
    index('idx_inventory_adj_created_at').on(table.createdAt),
    check('chk_inventory_adj_new_qty_non_negative', sql`${table.newQuantity} >= 0`),
  ]
);

// --- 9-13: Better Auth Core Tables & Owner-Controlled Staff RBAC ---

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
});

export const sessions = pgTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    token: text('token').notNull().unique(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [index('idx_sessions_user_id').on(table.userId)]
);

export const accounts = pgTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', {
      withTimezone: true,
      mode: 'date',
    }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', {
      withTimezone: true,
      mode: 'date',
    }),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [index('idx_accounts_user_id').on(table.userId)]
);

export const verifications = pgTable(
  'verifications',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [index('idx_verifications_identifier').on(table.identifier)]
);

export const staffRoles = pgTable(
  'staff_roles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: userRoleEnum('role').notNull().default('CUSTOMER'),
    assignedByUserId: text('assigned_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    active: boolean('active').notNull().default(true),
    assignedAt: timestamp('assigned_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('idx_staff_roles_role_active').on(table.role, table.active)]
);

// --- 6-8: Isolated Staging, Compliance Governance & Immutable Audit History ---

export const stagingImports = pgTable(
  'staging_imports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    stagingCode: text('staging_code').notNull().unique(),
    importBatchId: text('import_batch_id').notNull(),
    sourceReference: text('source_reference').notNull(),
    supplierName: text('supplier_name').notNull().default(''),
    supportingDocumentation: text('supporting_documentation').notNull().default(''),
    importedByUserId: text('imported_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    productName: text('product_name').notNull(),
    proposedSku: text('proposed_sku').notNull(),
    ingredientsAndComposition: text('ingredients_and_composition').notNull(),
    categoryName: text('category_name').notNull(),
    productDescription: text('product_description').notNull(),
    retailPriceGbp: numeric('retail_price_gbp', { precision: 10, scale: 2 }).notNull(),
    productImages: jsonb('product_images').$type<string[]>().notNull().default([]),
    workflowState: governanceWorkflowStateEnum('workflow_state')
      .notNull()
      .default('PENDING_REVIEW'),
    publicationBlocked: boolean('publication_blocked').notNull().default(true),
    complianceChecklistComplete: boolean('compliance_checklist_complete').notNull().default(false),
    holdingReason: text('holding_reason').notNull(),
    isDemo: boolean('is_demo').notNull().default(true),
    importedAt: timestamp('imported_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_staging_imports_state').on(table.workflowState),
    index('idx_staging_imports_batch').on(table.importBatchId),
    check('chk_staging_price_positive', sql`${table.retailPriceGbp} >= 0`),
    check(
      'chk_staging_never_published',
      sql`${table.workflowState} <> 'PUBLISHED' AND ${table.publicationBlocked} = true`
    ),
  ]
);

export const governanceReviews = pgTable(
  'governance_reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .unique()
      .references(() => products.id, { onDelete: 'cascade' }),
    reviewerUserId: text('reviewer_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    workflowState: governanceWorkflowStateEnum('workflow_state')
      .notNull()
      .default('PENDING_REVIEW'),
    legalEligibilityVerified: boolean('legal_eligibility_verified').notNull().default(false),
    controlledSubstanceCleared: boolean('controlled_substance_cleared').notNull().default(false),
    reviewNotes: text('review_notes').notNull().default(''),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true, mode: 'date' }),
    lastMaterialEditAt: timestamp('last_material_edit_at', {
      withTimezone: true,
      mode: 'date',
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('idx_governance_reviews_state').on(table.workflowState)]
);

export const governanceAuditLog = pgTable(
  'governance_audit_log',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    entityType: text('entity_type').notNull().default('PRODUCT'),
    entityLabel: text('entity_label').notNull().default(''),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'cascade' }),
    actorUserId: text('actor_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    actorEmail: text('actor_email').notNull().default(''),
    actorRole: userRoleEnum('actor_role').notNull(),
    action: text('action').notNull(),
    fromState: governanceWorkflowStateEnum('from_state'),
    toState: governanceWorkflowStateEnum('to_state'),
    reason: text('reason').notNull(),
    revisionSnapshot: jsonb('revision_snapshot').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_governance_audit_product_id').on(table.productId),
    index('idx_governance_audit_entity_type').on(table.entityType),
    index('idx_governance_audit_created_at').on(table.createdAt),
  ]
);

// --- 14-16: Newsletter, Contact Submissions & Resend Email Outbox ---

export const newsletterSubscribers = pgTable(
  'newsletter_subscribers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: text('email').notNull().unique(),
    status: newsletterStatusEnum('status').notNull().default('PENDING_CONFIRMATION'),
    consentRecorded: boolean('consent_recorded').notNull().default(true),
    consentSource: text('consent_source').notNull().default('storefront_footer'),
    unsubscribeToken: text('unsubscribe_token').notNull().unique(),
    consentedAt: timestamp('consented_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    unsubscribedAt: timestamp('unsubscribed_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('idx_newsletter_status').on(table.status)]
);

export const contactSubmissions = pgTable(
  'contact_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    referenceCode: text('reference_code').notNull().unique(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    topic: text('topic').notNull(),
    message: text('message').notNull(),
    dedupeHash: text('dedupe_hash').notNull(),
    status: text('status').notNull().default('RECEIVED'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_contact_dedupe_hash').on(table.dedupeHash),
    index('idx_contact_created_at').on(table.createdAt),
  ]
);

export const emailOutbox = pgTable(
  'email_outbox',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventId: text('event_id').notNull().unique(),
    recipient: text('recipient').notNull(),
    sender: text('sender').notNull(),
    subject: text('subject').notNull(),
    templateId: text('template_id').notNull(),
    deliveryStatus: emailDeliveryStatusEnum('delivery_status').notNull().default('QUEUED'),
    resendMessageId: text('resend_message_id'),
    retryCount: integer('retry_count').notNull().default(0),
    failureReason: text('failure_reason'),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    lastAttemptAt: timestamp('last_attempt_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    index('idx_email_outbox_status').on(table.deliveryStatus),
    index('idx_email_outbox_created_at').on(table.createdAt),
  ]
);

// --- 17-22: Phase 4 Catalogue Acquisition, Normalisation, Deduplication & Review Staging ---

export const catalogueSuppliers = pgTable(
  'catalogue_suppliers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    website: text('website').notNull().default(''),
    contactReference: text('contact_reference').notNull().default(''),
    supportingDocumentation: text('supporting_documentation').notNull().default(''),
    verificationStatus: supplierVerificationStatusEnum('verification_status')
      .notNull()
      .default('PENDING_VERIFICATION'),
    lastVerificationDate: timestamp('last_verification_date', { withTimezone: true, mode: 'date' }),
    notes: text('notes').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('idx_catalogue_suppliers_status').on(table.verificationStatus)]
);

export const catalogueImportBatches = pgTable(
  'catalogue_import_batches',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    batchCode: text('batch_code').notNull().unique(),
    sourceName: text('source_name').notNull(),
    sourceUrl: text('source_url').notNull().default(''),
    sourceType: text('source_type').notNull().default('AUTHORISED_SUPPLIER_FEED'),
    sourceRightsStatus: text('source_rights_status').notNull().default('REQUIRES_VERIFICATION'),
    importedByUserId: text('imported_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    importedByEmail: text('imported_by_email').notNull().default(''),
    recordsDiscovered: integer('records_discovered').notNull().default(0),
    recordsCreated: integer('records_created').notNull().default(0),
    recordsUpdated: integer('records_updated').notNull().default(0),
    recordsSkipped: integer('records_skipped').notNull().default(0),
    recordsFailed: integer('records_failed').notNull().default(0),
    recordsRestrictedExcluded: integer('records_restricted_excluded').notNull().default(0),
    reviewStatus: text('review_status').notNull().default('PENDING_REVIEW'),
    errorLog: jsonb('error_log')
      .$type<Array<{ sourceReference: string; sku?: string; error: string }>>()
      .notNull()
      .default([]),
    summaryNotes: text('summary_notes').notNull().default(''),
    importMetrics: jsonb('import_metrics').$type<Record<string, unknown>>().notNull().default({}),
    startedAt: timestamp('started_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_catalogue_import_batches_started').on(table.startedAt),
    index('idx_catalogue_import_batches_status').on(table.reviewStatus),
  ]
);

export const stagedCatalogueProducts = pgTable(
  'staged_catalogue_products',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    stagingCode: text('staging_code').notNull().unique(),
    importBatchId: uuid('import_batch_id')
      .notNull()
      .references(() => catalogueImportBatches.id, { onDelete: 'restrict' }),
    supplierId: uuid('supplier_id').references(() => catalogueSuppliers.id, {
      onDelete: 'set null',
    }),
    promotedProductId: uuid('promoted_product_id').references(() => products.id, {
      onDelete: 'set null',
    }),

    // A. Identity
    productName: text('product_name').notNull(),
    normalizedName: text('normalized_name').notNull(),
    brand: text('brand').notNull().default(''),
    productType: text('product_type').notNull().default('Physical Merchandise'),
    parentProductRef: text('parent_product_ref').notNull().default(''),
    proposedSlug: text('proposed_slug').notNull(),
    proposedSku: text('proposed_sku').notNull(),
    supplierProductRef: text('supplier_product_ref').notNull().default(''),
    originalSourceRef: text('original_source_ref').notNull().unique(),
    sourceUrl: text('source_url').notNull().default(''),
    sourceName: text('source_name').notNull().default(''),
    workflowState: governanceWorkflowStateEnum('workflow_state')
      .notNull()
      .default('PENDING_REVIEW'),
    publicationBlocked: boolean('publication_blocked').notNull().default(true),

    // B. Classification
    primaryCategory: text('primary_category').notNull(),
    subcategory: text('subcategory').notNull().default(''),
    additionalCategories: jsonb('additional_categories').$type<string[]>().notNull().default([]),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    collections: jsonb('collections').$type<string[]>().notNull().default([]),
    attributes: jsonb('attributes').$type<Record<string, string>>().notNull().default({}),

    // C. Descriptions & Content (strictly separating source vs newly authored content)
    authorisedSourceDescription: text('authorised_source_description').notNull().default(''),
    originalFactualInfo: text('original_factual_info').notNull().default(''),
    storefrontDescription: text('storefront_description').notNull().default(''),
    shortDescription: text('short_description').notNull().default(''),
    fullDescription: text('full_description').notNull().default(''),
    keyFeatures: jsonb('key_features').$type<string[]>().notNull().default([]),
    specifications: jsonb('specifications').$type<Record<string, string>>().notNull().default({}),
    ingredientsAndComposition: text('ingredients_and_composition').notNull().default(''),
    usageOrCareInstructions: text('usage_or_care_instructions').notNull().default(''),
    warnings: text('warnings').notNull().default(''),
    storageInfo: text('storage_info').notNull().default(''),
    additionalNotes: text('additional_notes').notNull().default(''),

    // E. Pricing (never invented when missing)
    sourcePrice: numeric('source_price', { precision: 10, scale: 2 }),
    sourceCurrency: text('source_currency').notNull().default(''),
    originalPrice: numeric('original_price', { precision: 10, scale: 2 }),
    discountedPrice: numeric('discounted_price', { precision: 10, scale: 2 }),
    priceStatus: text('price_status').notNull().default('MISSING'),
    proposedGbpPrice: numeric('proposed_gbp_price', { precision: 10, scale: 2 }),
    pricingReviewStatus: text('pricing_review_status').notNull().default('MISSING_PRICE'),
    priceLastVerifiedAt: timestamp('price_last_verified_at', { withTimezone: true, mode: 'date' }),

    // G. Supplier & Sourcing snapshot
    supplierName: text('supplier_name').notNull().default(''),
    supplierWebsite: text('supplier_website').notNull().default(''),
    supplierContactRef: text('supplier_contact_ref').notNull().default(''),
    supportingDocumentation: text('supporting_documentation').notNull().default(''),
    sourceVerificationStatus: supplierVerificationStatusEnum('source_verification_status')
      .notNull()
      .default('PENDING_VERIFICATION'),
    supplierLastVerifiedAt: timestamp('supplier_last_verified_at', {
      withTimezone: true,
      mode: 'date',
    }),

    // H. Inventory metadata
    inventorySource: text('inventory_source').notNull().default('NOT_PROVIDED'),
    lowStockThreshold: integer('low_stock_threshold').notNull().default(5),
    lastInventoryUpdate: timestamp('last_inventory_update', { withTimezone: true, mode: 'date' }),

    // I. SEO metadata
    seoTitle: text('seo_title').notNull().default(''),
    metaDescription: text('meta_description').notNull().default(''),
    canonicalUrl: text('canonical_url').notNull().default(''),
    structuredAttributes: jsonb('structured_attributes')
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    indexingStatus: text('indexing_status').notNull().default('NOINDEX_STAGING'),

    // Compliance, Rights, Completeness & Idempotency
    isRestrictedExcluded: boolean('is_restricted_excluded').notNull().default(false),
    complianceStatus: text('compliance_status').notNull().default('PENDING_REVIEW'),
    complianceScreeningNotes: text('compliance_screening_notes').notNull().default(''),
    rightsReviewStatus: text('rights_review_status').notNull().default('REQUIRES_VERIFICATION'),
    completenessStatus: completenessStateEnum('completeness_status')
      .notNull()
      .default('PARTIAL'),
    completenessReport: jsonb('completeness_report')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    contentHash: text('content_hash').notNull(),
    isFixture: boolean('is_fixture').notNull().default(false),
    rawSourceMetadata: jsonb('raw_source_metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    changeHistory: jsonb('change_history')
      .$type<
        Array<{
          timestamp: string;
          actorEmail: string;
          batchCode?: string;
          action: string;
          summary: string;
        }>
      >()
      .notNull()
      .default([]),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_staged_cat_products_state').on(table.workflowState),
    index('idx_staged_cat_products_norm_name').on(table.normalizedName),
    index('idx_staged_cat_products_sku').on(table.proposedSku),
    index('idx_staged_cat_products_batch').on(table.importBatchId),
    index('idx_staged_cat_products_completeness').on(table.completenessStatus),
    check(
      'chk_staged_cat_never_published',
      sql`${table.workflowState} <> 'PUBLISHED' AND ${table.publicationBlocked} = true`
    ),
    check(
      'chk_staged_cat_prices_non_negative',
      sql`(${table.sourcePrice} IS NULL OR ${table.sourcePrice} >= 0) AND (${table.proposedGbpPrice} IS NULL OR ${table.proposedGbpPrice} >= 0)`
    ),
  ]
);

export const stagedCatalogueVariants = pgTable(
  'staged_catalogue_variants',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    stagedProductId: uuid('staged_product_id')
      .notNull()
      .references(() => stagedCatalogueProducts.id, { onDelete: 'cascade' }),
    variantExternalId: text('variant_external_id').notNull().default(''),
    variantName: text('variant_name').notNull(),
    optionValues: jsonb('option_values').$type<Record<string, string>>().notNull().default({}),
    sku: text('sku').notNull(),
    supplierReference: text('supplier_reference').notNull().default(''),
    priceGbp: numeric('price_gbp', { precision: 10, scale: 2 }),
    sourceCurrency: text('source_currency').notNull().default(''),
    stockStatus: text('stock_status').notNull().default('UNVERIFIED'),
    inventoryQuantity: integer('inventory_quantity'),
    variantImageRef: text('variant_image_ref').notNull().default(''),
    weightGrams: integer('weight_grams'),
    dimensions: text('dimensions').notNull().default(''),
    active: boolean('active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    rawSourceMetadata: jsonb('raw_source_metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_staged_cat_variants_product').on(table.stagedProductId),
    index('idx_staged_cat_variants_sku').on(table.sku),
    check(
      'chk_staged_variant_qty_non_negative',
      sql`${table.inventoryQuantity} IS NULL OR ${table.inventoryQuantity} >= 0`
    ),
  ]
);

export const stagedCatalogueImages = pgTable(
  'staged_catalogue_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    stagedProductId: uuid('staged_product_id')
      .notNull()
      .references(() => stagedCatalogueProducts.id, { onDelete: 'cascade' }),
    imageReference: text('image_reference').notNull(),
    imageUrl: text('image_url').notNull().default(''),
    imageRole: text('image_role').notNull().default('GALLERY'),
    displayOrder: integer('display_order').notNull().default(0),
    altText: text('alt_text').notNull().default(''),
    source: text('source').notNull().default(''),
    usageRightsStatus: imageRightsStatusEnum('usage_rights_status')
      .notNull()
      .default('REQUIRES_VERIFICATION'),
    rightsEvidence: text('rights_evidence').notNull().default(''),
    variantSkuRef: text('variant_sku_ref').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('idx_staged_cat_images_product').on(table.stagedProductId)]
);

export const stagedDuplicateCandidates = pgTable(
  'staged_duplicate_candidates',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    primaryStagedId: uuid('primary_staged_id')
      .notNull()
      .references(() => stagedCatalogueProducts.id, { onDelete: 'cascade' }),
    candidateStagedId: uuid('candidate_staged_id')
      .notNull()
      .references(() => stagedCatalogueProducts.id, { onDelete: 'cascade' }),
    matchReasons: jsonb('match_reasons').$type<string[]>().notNull().default([]),
    confidenceScore: integer('confidence_score').notNull().default(0),
    fieldDiffs: jsonb('field_diffs')
      .$type<Array<{ field: string; primaryValue: string; candidateValue: string }>>()
      .notNull()
      .default([]),
    resolutionStatus: duplicateResolutionStatusEnum('resolution_status')
      .notNull()
      .default('OPEN'),
    resolvedByUserId: text('resolved_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    resolvedByEmail: text('resolved_by_email').notNull().default(''),
    resolutionNotes: text('resolution_notes').notNull().default(''),
    resolvedAt: timestamp('resolved_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_staged_dup_primary').on(table.primaryStagedId),
    index('idx_staged_dup_candidate').on(table.candidateStagedId),
    index('idx_staged_dup_status').on(table.resolutionStatus),
  ]
);

// --- 14-15: Blog Posts (Scheduled 3/week from Jan 2024) & Shroomdex Encyclopedia ---

export const blogPosts = pgTable(
  'blog_posts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    excerpt: text('excerpt').notNull().default(''),
    contentHtml: text('content_html').notNull().default(''),
    contentText: text('content_text').notNull().default(''),
    featuredImageUrl: text('featured_image_url').notNull().default(''),
    authorName: text('author_name').notNull().default('Shroom Bros Editorial'),
    category: text('category').notNull().default('Mushroom Guides'),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    sourceUrl: text('source_url').notNull().default(''),
    publishedAt: timestamp('published_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_blog_posts_published_at').on(table.publishedAt),
    index('idx_blog_posts_category').on(table.category),
  ]
);

export const shroomdexEntries = pgTable(
  'shroomdex_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    species: text('species').notNull().default('Psilocybe cubensis'),
    potencyLabel: text('potency_label').notNull().default('Moderate'),
    potencyLevel: integer('potency_level').notNull().default(3),
    origin: text('origin').notNull().default(''),
    visualNotes: text('visual_notes').notNull().default(''),
    effectsSummary: text('effects_summary').notNull().default(''),
    dosageGuide: text('dosage_guide').notNull().default(''),
    imageUrl: text('image_url').notNull().default(''),
    sourceUrl: text('source_url').notNull().default(''),
    featured: boolean('featured').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_shroomdex_sort_order').on(table.sortOrder),
    index('idx_shroomdex_potency').on(table.potencyLevel),
  ]
);

// --- 16: Customer Orders ---

export interface OrderLineItem {
  sku: string;
  name: string;
  variantLabel: string;
  quantity: number;
  unitPriceGbp: number;
}

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderReference: text('order_reference').notNull().unique(),
    status: text('status').notNull().default('PENDING_PAYMENT'),
    customerName: text('customer_name').notNull(),
    customerEmail: text('customer_email').notNull(),
    customerPhone: text('customer_phone').notNull().default(''),
    country: text('country').notNull().default('United Kingdom'),
    addressLine1: text('address_line_1').notNull(),
    city: text('city').notNull(),
    postcode: text('postcode').notNull(),
    shippingMethod: text('shipping_method').notNull().default('uk'),
    shippingLabel: text('shipping_label').notNull().default('UK Shipping'),
    paymentMethod: text('payment_method').notNull().default('bank_transfer'),
    subtotalGbp: numeric('subtotal_gbp', { precision: 10, scale: 2 }).notNull(),
    shippingGbp: numeric('shipping_gbp', { precision: 10, scale: 2 }).notNull().default('0.00'),
    totalGbp: numeric('total_gbp', { precision: 10, scale: 2 }).notNull(),
    items: jsonb('items').$type<OrderLineItem[]>().notNull().default([]),
    trackingNumber: text('tracking_number').notNull().default(''),
    customerNotes: text('customer_notes').notNull().default(''),
    adminNotes: text('admin_notes').notNull().default(''),
    excludeFromSocialProof: boolean('exclude_from_social_proof').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_orders_status').on(table.status),
    index('idx_orders_created_at').on(table.createdAt),
    index('idx_orders_customer_email').on(table.customerEmail),
  ]
);

// --- 17: Wholesale Proforma Invoices ---

export interface WholesaleInvoiceLineItem {
  productId: string;
  slug: string;
  sku: string;
  name: string;
  category: string;
  variantId: string;
  variantLabel: string;
  optionName: string;
  optionValue: string;
  quantity: number;
  retailUnitPriceGbp: number;
  unitPriceGbp: number;
  discountPercent: number;
  tierLabel: string;
  unitSavingsGbp: number;
  lineTotalGbp: number;
}

export const wholesaleInvoices = pgTable(
  'wholesale_invoices',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    invoiceNumber: text('invoice_number').notNull().unique(),
    resumeToken: text('resume_token').notNull().unique(),
    status: text('status').notNull().default('GENERATED'),
    buyerName: text('buyer_name').notNull().default(''),
    buyerCompany: text('buyer_company').notNull().default(''),
    buyerEmail: text('buyer_email').notNull().default(''),
    buyerPhone: text('buyer_phone').notNull().default(''),
    buyerNotes: text('buyer_notes').notNull().default(''),
    copyToStore: boolean('copy_to_store').notNull().default(false),
    totalUnits: integer('total_units').notNull().default(0),
    retailSubtotalGbp: numeric('retail_subtotal_gbp', { precision: 10, scale: 2 }).notNull(),
    tierSavingsGbp: numeric('tier_savings_gbp', { precision: 10, scale: 2 }).notNull().default('0.00'),
    subtotalGbp: numeric('subtotal_gbp', { precision: 10, scale: 2 }).notNull(),
    shippingLabel: text('shipping_label').notNull().default('Calculated at checkout'),
    grandTotalGbp: numeric('grand_total_gbp', { precision: 10, scale: 2 }).notNull(),
    currency: text('currency').notNull().default('GBP'),
    items: jsonb('items').$type<WholesaleInvoiceLineItem[]>().notNull().default([]),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_wholesale_invoices_created_at').on(table.createdAt),
    index('idx_wholesale_invoices_status').on(table.status),
  ]
);

// --- 18: Database-Stored Media Assets (Images) ---

export const mediaAssets = pgTable(
  'media_assets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sourceUrl: text('source_url').notNull().unique(),
    filename: text('filename').notNull().default('image'),
    contentType: text('content_type').notNull().default('image/jpeg'),
    sizeBytes: integer('size_bytes').notNull().default(0),
    sha256: text('sha256').notNull(),
    dataBase64: text('data_base64').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_media_assets_sha256').on(table.sha256),
  ]
);

// --- 19: Catalog Price Adjustments Audit & Rollback Ledger ---

export const priceAdjustments = pgTable(
  'price_adjustments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    adjustmentId: text('adjustment_id').notNull(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'cascade' }),
    currency: text('currency').notNull().default('GBP'),
    originalPriceGbp: numeric('original_price_gbp', { precision: 10, scale: 2 }).notNull(),
    originalSalePriceGbp: numeric('original_sale_price_gbp', { precision: 10, scale: 2 }),
    percent: numeric('percent', { precision: 5, scale: 2 }).notNull(),
    newPriceGbp: numeric('new_price_gbp', { precision: 10, scale: 2 }).notNull(),
    newSalePriceGbp: numeric('new_sale_price_gbp', { precision: 10, scale: 2 }),
    effectivePercent: numeric('effective_percent', { precision: 5, scale: 2 }).notNull(),
    mode: text('mode').notNull().default('permanent'),
    seedId: text('seed_id').notNull(),
    appliedAt: timestamp('applied_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    rolledBackAt: timestamp('rolled_back_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    index('idx_price_adjustments_run').on(table.adjustmentId),
    index('idx_price_adjustments_product').on(table.productId),
  ]
);

// --- 20: Admin Manual Order Update Emails (Immutable Audit & Delivery Ledger) ---

export interface OrderUpdateAttachmentMeta {
  name: string;
  contentType: string;
  sizeBytes: number;
}

export const orderUpdates = pgTable(
  'order_updates',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    updateId: text('update_id').notNull().unique(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    orderReference: text('order_reference').notNull(),
    adminUserId: text('admin_user_id').notNull(),
    adminEmail: text('admin_email').notNull(),
    type: text('type').notNull(), // payment | tracking | message | request
    subtype: text('subtype').notNull(),
    structuredFields: jsonb('structured_fields').$type<Record<string, unknown>>().notNull().default({}),
    note: text('note').notNull().default(''),
    subject: text('subject').notNull(),
    recipient: text('recipient').notNull(),
    attachments: jsonb('attachments').$type<OrderUpdateAttachmentMeta[]>().notNull().default([]),
    linkedStatusChange: text('linked_status_change'),
    copyToAdmin: boolean('copy_to_admin').notNull().default(false),
    isTest: boolean('is_test').notNull().default(false),
    renderedHtmlHash: text('rendered_html_hash').notNull(),
    renderedHtml: text('rendered_html').notNull(),
    status: text('status').notNull().default('QUEUED'),
    resendEmailId: text('resend_email_id'),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('idx_order_updates_order_id').on(table.orderId),
    index('idx_order_updates_created_at').on(table.createdAt),
    index('idx_order_updates_admin_email').on(table.adminEmail),
  ]
);
