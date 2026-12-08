import { sql } from 'drizzle-orm';
import {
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

// --- 1-5: Product Catalogue & Inventory ---

export const productCategories = pgTable(
  'product_categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull().unique(),
    description: text('description').notNull().default(''),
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
  ]
);

export const products = pgTable(
  'products',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => productCategories.id, { onDelete: 'restrict' }),
    slug: text('slug').notNull().unique(),
    sku: text('sku').notNull().unique(),
    name: text('name').notNull(),
    subtitle: text('subtitle').notNull(),
    description: text('description').notNull(),
    details: jsonb('details').$type<string[]>().notNull().default([]),
    materialsAndComposition: text('materials_and_composition').notNull(),
    currency: text('currency').notNull().default('GBP'),
    priceGbp: numeric('price_gbp', { precision: 10, scale: 2 }).notNull(),
    salePriceGbp: numeric('sale_price_gbp', { precision: 10, scale: 2 }),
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
    check('chk_products_price_positive', sql`${table.priceGbp} >= 0`),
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
    label: text('label').notNull(),
    optionName: text('option_name').notNull(),
    optionValue: text('option_value').notNull(),
    priceGbp: numeric('price_gbp', { precision: 10, scale: 2 }).notNull(),
    salePriceGbp: numeric('sale_price_gbp', { precision: 10, scale: 2 }),
    availability: productAvailabilityEnum('availability').notNull().default('DEMO_ONLY'),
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
    check('chk_variants_price_positive', sql`${table.priceGbp} >= 0`),
  ]
);

export const productImages = pgTable(
  'product_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    alt: text('alt').notNull(),
    aspectRatio: text('aspect_ratio').notNull().default('4:3'),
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
