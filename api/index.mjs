var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/server/app.ts
import { toNodeHandler } from "better-auth/node";
import express from "express";
import { desc as desc11, eq as eq13 } from "drizzle-orm";

// src/db/client.ts
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  accounts: () => accounts,
  blogPosts: () => blogPosts,
  catalogueImportBatches: () => catalogueImportBatches,
  catalogueSuppliers: () => catalogueSuppliers,
  completenessStateEnum: () => completenessStateEnum,
  contactSubmissions: () => contactSubmissions,
  duplicateResolutionStatusEnum: () => duplicateResolutionStatusEnum,
  emailDeliveryStatusEnum: () => emailDeliveryStatusEnum,
  emailOutbox: () => emailOutbox,
  governanceAuditLog: () => governanceAuditLog,
  governanceReviews: () => governanceReviews,
  governanceWorkflowStateEnum: () => governanceWorkflowStateEnum,
  imageRightsStatusEnum: () => imageRightsStatusEnum,
  inventory: () => inventory,
  inventoryAdjustments: () => inventoryAdjustments,
  mediaAssets: () => mediaAssets,
  newsletterStatusEnum: () => newsletterStatusEnum,
  newsletterSubscribers: () => newsletterSubscribers,
  orderUpdates: () => orderUpdates,
  orders: () => orders,
  priceAdjustments: () => priceAdjustments,
  productAvailabilityEnum: () => productAvailabilityEnum,
  productCategories: () => productCategories,
  productImages: () => productImages,
  productVariants: () => productVariants,
  products: () => products,
  sessions: () => sessions,
  shroomdexEntries: () => shroomdexEntries,
  staffRoles: () => staffRoles,
  stagedCatalogueImages: () => stagedCatalogueImages,
  stagedCatalogueProducts: () => stagedCatalogueProducts,
  stagedCatalogueVariants: () => stagedCatalogueVariants,
  stagedDuplicateCandidates: () => stagedDuplicateCandidates,
  stagingImports: () => stagingImports,
  supplierVerificationStatusEnum: () => supplierVerificationStatusEnum,
  userRoleEnum: () => userRoleEnum,
  users: () => users,
  verifications: () => verifications,
  wholesaleInvoices: () => wholesaleInvoices
});
import { sql } from "drizzle-orm";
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
  uuid
} from "drizzle-orm/pg-core";
var governanceWorkflowStateEnum = pgEnum("governance_workflow_state", [
  "PENDING_REVIEW",
  "UNDER_REVIEW",
  "APPROVED",
  "PUBLISHED",
  "NEEDS_MORE_INFORMATION",
  "REJECTED",
  "SUSPENDED"
]);
var userRoleEnum = pgEnum("user_role", [
  "OWNER_ADMIN",
  "COMPLIANCE_REVIEWER",
  "CATALOGUE_MANAGER",
  "CUSTOMER"
]);
var productAvailabilityEnum = pgEnum("product_availability", [
  "IN_STOCK",
  "LOW_STOCK",
  "OUT_OF_STOCK",
  "DEMO_ONLY"
]);
var newsletterStatusEnum = pgEnum("newsletter_status", [
  "PENDING_CONFIRMATION",
  "SUBSCRIBED",
  "UNSUBSCRIBED"
]);
var emailDeliveryStatusEnum = pgEnum("email_delivery_status", [
  "QUEUED",
  "SENT",
  "FAILED",
  "SKIPPED_UNCONFIGURED"
]);
var completenessStateEnum = pgEnum("completeness_state", [
  "COMPLETE",
  "PARTIAL",
  "MISSING",
  "NOT_PROVIDED",
  "REQUIRES_VERIFICATION"
]);
var supplierVerificationStatusEnum = pgEnum("supplier_verification_status", [
  "VERIFIED",
  "PENDING_VERIFICATION",
  "UNVERIFIED",
  "REJECTED"
]);
var imageRightsStatusEnum = pgEnum("image_rights_status", [
  "LICENSED",
  "OWNER_CREATED",
  "SUPPLIER_AUTHORISED",
  "REQUIRES_VERIFICATION",
  "PROHIBITED_UNLICENSED"
]);
var duplicateResolutionStatusEnum = pgEnum("duplicate_resolution_status", [
  "OPEN",
  "MERGED",
  "RETAINED_SEPARATELY",
  "REJECTED_MATCH"
]);
var productCategories = pgTable(
  "product_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    parentId: uuid("parent_id").references(() => productCategories.id, {
      onDelete: "set null"
    }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull().unique(),
    description: text("description").notNull().default(""),
    sourceReference: text("source_reference").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_product_categories_sort").on(table.sortOrder),
    index("idx_product_categories_active").on(table.active),
    index("idx_product_categories_parent").on(table.parentId)
  ]
);
var products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id").notNull().references(() => productCategories.id, { onDelete: "restrict" }),
    subcategoryId: uuid("subcategory_id").references(() => productCategories.id, {
      onDelete: "set null"
    }),
    parentProductId: uuid("parent_product_id").references(() => products.id, {
      onDelete: "set null"
    }),
    slug: text("slug").notNull().unique(),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull(),
    brand: text("brand").notNull().default("Shroom Bros UK"),
    productType: text("product_type").notNull().default("Physical Merchandise"),
    supplierProductRef: text("supplier_product_ref").notNull().default(""),
    originalSourceRef: text("original_source_ref").notNull().default(""),
    sourceName: text("source_name").notNull().default(""),
    subtitle: text("subtitle").notNull(),
    shortDescription: text("short_description").notNull().default(""),
    description: text("description").notNull(),
    details: jsonb("details").$type().notNull().default([]),
    specifications: jsonb("specifications").$type().notNull().default({}),
    materialsAndComposition: text("materials_and_composition").notNull(),
    usageInstructions: text("usage_instructions").notNull().default(""),
    warnings: text("warnings").notNull().default(""),
    storageInfo: text("storage_info").notNull().default(""),
    additionalNotes: text("additional_notes").notNull().default(""),
    currency: text("currency").notNull().default("GBP"),
    priceGbp: numeric("price_gbp", { precision: 10, scale: 2 }),
    salePriceGbp: numeric("sale_price_gbp", { precision: 10, scale: 2 }),
    enquiryOnly: boolean("enquiry_only").notNull().default(false),
    searchKeywords: jsonb("search_keywords").$type().notNull().default([]),
    searchTags: jsonb("search_tags").$type().notNull().default([]),
    materialSummary: text("material_summary").notNull().default(""),
    searchableText: text("searchable_text").notNull().default(""),
    seoTitle: text("seo_title").notNull(),
    seoDescription: text("seo_description").notNull(),
    seoNoIndex: boolean("seo_no_index").notNull().default(true),
    workflowState: governanceWorkflowStateEnum("workflow_state").notNull().default("PENDING_REVIEW"),
    archived: boolean("archived").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(false),
    featured: boolean("featured").notNull().default(false),
    publicComplianceNotice: text("public_compliance_notice").notNull().default("Verified lawful UK retail merchandise."),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_products_workflow_state").on(table.workflowState),
    index("idx_products_category_id").on(table.categoryId),
    index("idx_products_featured").on(table.featured),
    index("idx_products_archived").on(table.archived),
    check("chk_products_currency_gbp", sql`${table.currency} = 'GBP'`),
    check(
      "chk_products_price_positive",
      sql`${table.priceGbp} IS NULL OR ${table.priceGbp} >= 0`
    ),
    check(
      "chk_products_sale_price_valid",
      sql`${table.salePriceGbp} IS NULL OR ${table.salePriceGbp} >= 0`
    )
  ]
);
var productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    supplierRef: text("supplier_ref").notNull().default(""),
    label: text("label").notNull(),
    optionName: text("option_name").notNull(),
    optionValue: text("option_value").notNull(),
    priceGbp: numeric("price_gbp", { precision: 10, scale: 2 }),
    salePriceGbp: numeric("sale_price_gbp", { precision: 10, scale: 2 }),
    availability: productAvailabilityEnum("availability").notNull().default("DEMO_ONLY"),
    variantImageUrl: text("variant_image_url"),
    weightGrams: integer("weight_grams"),
    dimensions: text("dimensions"),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_product_variants_product_id").on(table.productId),
    check(
      "chk_variants_price_positive",
      sql`${table.priceGbp} IS NULL OR ${table.priceGbp} >= 0`
    )
  ]
);
var productImages = pgTable(
  "product_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    url: text("url").notNull(),
    alt: text("alt").notNull(),
    aspectRatio: text("aspect_ratio").notNull().default("4:3"),
    imageRole: text("image_role").notNull().default("GALLERY"),
    source: text("source").notNull().default(""),
    usageRightsStatus: imageRightsStatusEnum("usage_rights_status").notNull().default("REQUIRES_VERIFICATION"),
    rightsEvidence: text("rights_evidence").notNull().default(""),
    isPrimary: boolean("is_primary").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [index("idx_product_images_product_id").on(table.productId)]
);
var inventory = pgTable(
  "inventory",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").notNull().unique().references(() => productVariants.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
    trackInventory: boolean("track_inventory").notNull().default(true),
    availability: productAvailabilityEnum("availability").notNull().default("DEMO_ONLY"),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_inventory_product_id").on(table.productId),
    check("chk_inventory_quantity_non_negative", sql`${table.quantity} >= 0`)
  ]
);
var inventoryAdjustments = pgTable(
  "inventory_adjustments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inventoryId: uuid("inventory_id").notNull().references(() => inventory.id, { onDelete: "cascade" }),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").notNull().references(() => productVariants.id, { onDelete: "cascade" }),
    sku: text("sku").notNull(),
    previousQuantity: integer("previous_quantity").notNull(),
    quantityDelta: integer("quantity_delta").notNull(),
    newQuantity: integer("new_quantity").notNull(),
    reason: text("reason").notNull(),
    actorUserId: text("actor_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    actorEmail: text("actor_email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_inventory_adj_product_id").on(table.productId),
    index("idx_inventory_adj_variant_id").on(table.variantId),
    index("idx_inventory_adj_created_at").on(table.createdAt),
    check("chk_inventory_adj_new_qty_non_negative", sql`${table.newQuantity} >= 0`)
  ]
);
var users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
});
var sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [index("idx_sessions_user_id").on(table.userId)]
);
var accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
      mode: "date"
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
      mode: "date"
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [index("idx_accounts_user_id").on(table.userId)]
);
var verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [index("idx_verifications_identifier").on(table.identifier)]
);
var staffRoles = pgTable(
  "staff_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
    role: userRoleEnum("role").notNull().default("CUSTOMER"),
    assignedByUserId: text("assigned_by_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    active: boolean("active").notNull().default(true),
    assignedAt: timestamp("assigned_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [index("idx_staff_roles_role_active").on(table.role, table.active)]
);
var stagingImports = pgTable(
  "staging_imports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stagingCode: text("staging_code").notNull().unique(),
    importBatchId: text("import_batch_id").notNull(),
    sourceReference: text("source_reference").notNull(),
    supplierName: text("supplier_name").notNull().default(""),
    supportingDocumentation: text("supporting_documentation").notNull().default(""),
    importedByUserId: text("imported_by_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    productName: text("product_name").notNull(),
    proposedSku: text("proposed_sku").notNull(),
    ingredientsAndComposition: text("ingredients_and_composition").notNull(),
    categoryName: text("category_name").notNull(),
    productDescription: text("product_description").notNull(),
    retailPriceGbp: numeric("retail_price_gbp", { precision: 10, scale: 2 }).notNull(),
    productImages: jsonb("product_images").$type().notNull().default([]),
    workflowState: governanceWorkflowStateEnum("workflow_state").notNull().default("PENDING_REVIEW"),
    publicationBlocked: boolean("publication_blocked").notNull().default(true),
    complianceChecklistComplete: boolean("compliance_checklist_complete").notNull().default(false),
    holdingReason: text("holding_reason").notNull(),
    isDemo: boolean("is_demo").notNull().default(true),
    importedAt: timestamp("imported_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_staging_imports_state").on(table.workflowState),
    index("idx_staging_imports_batch").on(table.importBatchId),
    check("chk_staging_price_positive", sql`${table.retailPriceGbp} >= 0`),
    check(
      "chk_staging_never_published",
      sql`${table.workflowState} <> 'PUBLISHED' AND ${table.publicationBlocked} = true`
    )
  ]
);
var governanceReviews = pgTable(
  "governance_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().unique().references(() => products.id, { onDelete: "cascade" }),
    reviewerUserId: text("reviewer_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    workflowState: governanceWorkflowStateEnum("workflow_state").notNull().default("PENDING_REVIEW"),
    legalEligibilityVerified: boolean("legal_eligibility_verified").notNull().default(false),
    controlledSubstanceCleared: boolean("controlled_substance_cleared").notNull().default(false),
    reviewNotes: text("review_notes").notNull().default(""),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "date" }),
    lastMaterialEditAt: timestamp("last_material_edit_at", {
      withTimezone: true,
      mode: "date"
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [index("idx_governance_reviews_state").on(table.workflowState)]
);
var governanceAuditLog = pgTable(
  "governance_audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entityType: text("entity_type").notNull().default("PRODUCT"),
    entityLabel: text("entity_label").notNull().default(""),
    productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    actorEmail: text("actor_email").notNull().default(""),
    actorRole: userRoleEnum("actor_role").notNull(),
    action: text("action").notNull(),
    fromState: governanceWorkflowStateEnum("from_state"),
    toState: governanceWorkflowStateEnum("to_state"),
    reason: text("reason").notNull(),
    revisionSnapshot: jsonb("revision_snapshot").$type(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_governance_audit_product_id").on(table.productId),
    index("idx_governance_audit_entity_type").on(table.entityType),
    index("idx_governance_audit_created_at").on(table.createdAt)
  ]
);
var newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull().unique(),
    status: newsletterStatusEnum("status").notNull().default("PENDING_CONFIRMATION"),
    consentRecorded: boolean("consent_recorded").notNull().default(true),
    consentSource: text("consent_source").notNull().default("storefront_footer"),
    unsubscribeToken: text("unsubscribe_token").notNull().unique(),
    consentedAt: timestamp("consented_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [index("idx_newsletter_status").on(table.status)]
);
var contactSubmissions = pgTable(
  "contact_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceCode: text("reference_code").notNull().unique(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    topic: text("topic").notNull(),
    message: text("message").notNull(),
    dedupeHash: text("dedupe_hash").notNull(),
    status: text("status").notNull().default("RECEIVED"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_contact_dedupe_hash").on(table.dedupeHash),
    index("idx_contact_created_at").on(table.createdAt)
  ]
);
var emailOutbox = pgTable(
  "email_outbox",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: text("event_id").notNull().unique(),
    recipient: text("recipient").notNull(),
    sender: text("sender").notNull(),
    subject: text("subject").notNull(),
    templateId: text("template_id").notNull(),
    deliveryStatus: emailDeliveryStatusEnum("delivery_status").notNull().default("QUEUED"),
    resendMessageId: text("resend_message_id"),
    retryCount: integer("retry_count").notNull().default(0),
    failureReason: text("failure_reason"),
    payload: jsonb("payload").$type().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true, mode: "date" })
  },
  (table) => [
    index("idx_email_outbox_status").on(table.deliveryStatus),
    index("idx_email_outbox_created_at").on(table.createdAt)
  ]
);
var catalogueSuppliers = pgTable(
  "catalogue_suppliers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    website: text("website").notNull().default(""),
    contactReference: text("contact_reference").notNull().default(""),
    supportingDocumentation: text("supporting_documentation").notNull().default(""),
    verificationStatus: supplierVerificationStatusEnum("verification_status").notNull().default("PENDING_VERIFICATION"),
    lastVerificationDate: timestamp("last_verification_date", { withTimezone: true, mode: "date" }),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [index("idx_catalogue_suppliers_status").on(table.verificationStatus)]
);
var catalogueImportBatches = pgTable(
  "catalogue_import_batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    batchCode: text("batch_code").notNull().unique(),
    sourceName: text("source_name").notNull(),
    sourceUrl: text("source_url").notNull().default(""),
    sourceType: text("source_type").notNull().default("AUTHORISED_SUPPLIER_FEED"),
    sourceRightsStatus: text("source_rights_status").notNull().default("REQUIRES_VERIFICATION"),
    importedByUserId: text("imported_by_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    importedByEmail: text("imported_by_email").notNull().default(""),
    recordsDiscovered: integer("records_discovered").notNull().default(0),
    recordsCreated: integer("records_created").notNull().default(0),
    recordsUpdated: integer("records_updated").notNull().default(0),
    recordsSkipped: integer("records_skipped").notNull().default(0),
    recordsFailed: integer("records_failed").notNull().default(0),
    recordsRestrictedExcluded: integer("records_restricted_excluded").notNull().default(0),
    reviewStatus: text("review_status").notNull().default("PENDING_REVIEW"),
    errorLog: jsonb("error_log").$type().notNull().default([]),
    summaryNotes: text("summary_notes").notNull().default(""),
    importMetrics: jsonb("import_metrics").$type().notNull().default({}),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_catalogue_import_batches_started").on(table.startedAt),
    index("idx_catalogue_import_batches_status").on(table.reviewStatus)
  ]
);
var stagedCatalogueProducts = pgTable(
  "staged_catalogue_products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stagingCode: text("staging_code").notNull().unique(),
    importBatchId: uuid("import_batch_id").notNull().references(() => catalogueImportBatches.id, { onDelete: "restrict" }),
    supplierId: uuid("supplier_id").references(() => catalogueSuppliers.id, {
      onDelete: "set null"
    }),
    promotedProductId: uuid("promoted_product_id").references(() => products.id, {
      onDelete: "set null"
    }),
    // A. Identity
    productName: text("product_name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    brand: text("brand").notNull().default(""),
    productType: text("product_type").notNull().default("Physical Merchandise"),
    parentProductRef: text("parent_product_ref").notNull().default(""),
    proposedSlug: text("proposed_slug").notNull(),
    proposedSku: text("proposed_sku").notNull(),
    supplierProductRef: text("supplier_product_ref").notNull().default(""),
    originalSourceRef: text("original_source_ref").notNull().unique(),
    sourceUrl: text("source_url").notNull().default(""),
    sourceName: text("source_name").notNull().default(""),
    workflowState: governanceWorkflowStateEnum("workflow_state").notNull().default("PENDING_REVIEW"),
    publicationBlocked: boolean("publication_blocked").notNull().default(true),
    // B. Classification
    primaryCategory: text("primary_category").notNull(),
    subcategory: text("subcategory").notNull().default(""),
    additionalCategories: jsonb("additional_categories").$type().notNull().default([]),
    tags: jsonb("tags").$type().notNull().default([]),
    collections: jsonb("collections").$type().notNull().default([]),
    attributes: jsonb("attributes").$type().notNull().default({}),
    // C. Descriptions & Content (strictly separating source vs newly authored content)
    authorisedSourceDescription: text("authorised_source_description").notNull().default(""),
    originalFactualInfo: text("original_factual_info").notNull().default(""),
    storefrontDescription: text("storefront_description").notNull().default(""),
    shortDescription: text("short_description").notNull().default(""),
    fullDescription: text("full_description").notNull().default(""),
    keyFeatures: jsonb("key_features").$type().notNull().default([]),
    specifications: jsonb("specifications").$type().notNull().default({}),
    ingredientsAndComposition: text("ingredients_and_composition").notNull().default(""),
    usageOrCareInstructions: text("usage_or_care_instructions").notNull().default(""),
    warnings: text("warnings").notNull().default(""),
    storageInfo: text("storage_info").notNull().default(""),
    additionalNotes: text("additional_notes").notNull().default(""),
    // E. Pricing (never invented when missing)
    sourcePrice: numeric("source_price", { precision: 10, scale: 2 }),
    sourceCurrency: text("source_currency").notNull().default(""),
    originalPrice: numeric("original_price", { precision: 10, scale: 2 }),
    discountedPrice: numeric("discounted_price", { precision: 10, scale: 2 }),
    priceStatus: text("price_status").notNull().default("MISSING"),
    proposedGbpPrice: numeric("proposed_gbp_price", { precision: 10, scale: 2 }),
    pricingReviewStatus: text("pricing_review_status").notNull().default("MISSING_PRICE"),
    priceLastVerifiedAt: timestamp("price_last_verified_at", { withTimezone: true, mode: "date" }),
    // G. Supplier & Sourcing snapshot
    supplierName: text("supplier_name").notNull().default(""),
    supplierWebsite: text("supplier_website").notNull().default(""),
    supplierContactRef: text("supplier_contact_ref").notNull().default(""),
    supportingDocumentation: text("supporting_documentation").notNull().default(""),
    sourceVerificationStatus: supplierVerificationStatusEnum("source_verification_status").notNull().default("PENDING_VERIFICATION"),
    supplierLastVerifiedAt: timestamp("supplier_last_verified_at", {
      withTimezone: true,
      mode: "date"
    }),
    // H. Inventory metadata
    inventorySource: text("inventory_source").notNull().default("NOT_PROVIDED"),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
    lastInventoryUpdate: timestamp("last_inventory_update", { withTimezone: true, mode: "date" }),
    // I. SEO metadata
    seoTitle: text("seo_title").notNull().default(""),
    metaDescription: text("meta_description").notNull().default(""),
    canonicalUrl: text("canonical_url").notNull().default(""),
    structuredAttributes: jsonb("structured_attributes").$type().notNull().default({}),
    indexingStatus: text("indexing_status").notNull().default("NOINDEX_STAGING"),
    // Compliance, Rights, Completeness & Idempotency
    isRestrictedExcluded: boolean("is_restricted_excluded").notNull().default(false),
    complianceStatus: text("compliance_status").notNull().default("PENDING_REVIEW"),
    complianceScreeningNotes: text("compliance_screening_notes").notNull().default(""),
    rightsReviewStatus: text("rights_review_status").notNull().default("REQUIRES_VERIFICATION"),
    completenessStatus: completenessStateEnum("completeness_status").notNull().default("PARTIAL"),
    completenessReport: jsonb("completeness_report").$type().notNull().default({}),
    contentHash: text("content_hash").notNull(),
    isFixture: boolean("is_fixture").notNull().default(false),
    rawSourceMetadata: jsonb("raw_source_metadata").$type().notNull().default({}),
    changeHistory: jsonb("change_history").$type().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_staged_cat_products_state").on(table.workflowState),
    index("idx_staged_cat_products_norm_name").on(table.normalizedName),
    index("idx_staged_cat_products_sku").on(table.proposedSku),
    index("idx_staged_cat_products_batch").on(table.importBatchId),
    index("idx_staged_cat_products_completeness").on(table.completenessStatus),
    check(
      "chk_staged_cat_never_published",
      sql`${table.workflowState} <> 'PUBLISHED' AND ${table.publicationBlocked} = true`
    ),
    check(
      "chk_staged_cat_prices_non_negative",
      sql`(${table.sourcePrice} IS NULL OR ${table.sourcePrice} >= 0) AND (${table.proposedGbpPrice} IS NULL OR ${table.proposedGbpPrice} >= 0)`
    )
  ]
);
var stagedCatalogueVariants = pgTable(
  "staged_catalogue_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stagedProductId: uuid("staged_product_id").notNull().references(() => stagedCatalogueProducts.id, { onDelete: "cascade" }),
    variantExternalId: text("variant_external_id").notNull().default(""),
    variantName: text("variant_name").notNull(),
    optionValues: jsonb("option_values").$type().notNull().default({}),
    sku: text("sku").notNull(),
    supplierReference: text("supplier_reference").notNull().default(""),
    priceGbp: numeric("price_gbp", { precision: 10, scale: 2 }),
    sourceCurrency: text("source_currency").notNull().default(""),
    stockStatus: text("stock_status").notNull().default("UNVERIFIED"),
    inventoryQuantity: integer("inventory_quantity"),
    variantImageRef: text("variant_image_ref").notNull().default(""),
    weightGrams: integer("weight_grams"),
    dimensions: text("dimensions").notNull().default(""),
    active: boolean("active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    rawSourceMetadata: jsonb("raw_source_metadata").$type().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_staged_cat_variants_product").on(table.stagedProductId),
    index("idx_staged_cat_variants_sku").on(table.sku),
    check(
      "chk_staged_variant_qty_non_negative",
      sql`${table.inventoryQuantity} IS NULL OR ${table.inventoryQuantity} >= 0`
    )
  ]
);
var stagedCatalogueImages = pgTable(
  "staged_catalogue_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stagedProductId: uuid("staged_product_id").notNull().references(() => stagedCatalogueProducts.id, { onDelete: "cascade" }),
    imageReference: text("image_reference").notNull(),
    imageUrl: text("image_url").notNull().default(""),
    imageRole: text("image_role").notNull().default("GALLERY"),
    displayOrder: integer("display_order").notNull().default(0),
    altText: text("alt_text").notNull().default(""),
    source: text("source").notNull().default(""),
    usageRightsStatus: imageRightsStatusEnum("usage_rights_status").notNull().default("REQUIRES_VERIFICATION"),
    rightsEvidence: text("rights_evidence").notNull().default(""),
    variantSkuRef: text("variant_sku_ref").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [index("idx_staged_cat_images_product").on(table.stagedProductId)]
);
var stagedDuplicateCandidates = pgTable(
  "staged_duplicate_candidates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    primaryStagedId: uuid("primary_staged_id").notNull().references(() => stagedCatalogueProducts.id, { onDelete: "cascade" }),
    candidateStagedId: uuid("candidate_staged_id").notNull().references(() => stagedCatalogueProducts.id, { onDelete: "cascade" }),
    matchReasons: jsonb("match_reasons").$type().notNull().default([]),
    confidenceScore: integer("confidence_score").notNull().default(0),
    fieldDiffs: jsonb("field_diffs").$type().notNull().default([]),
    resolutionStatus: duplicateResolutionStatusEnum("resolution_status").notNull().default("OPEN"),
    resolvedByUserId: text("resolved_by_user_id").references(() => users.id, {
      onDelete: "set null"
    }),
    resolvedByEmail: text("resolved_by_email").notNull().default(""),
    resolutionNotes: text("resolution_notes").notNull().default(""),
    resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_staged_dup_primary").on(table.primaryStagedId),
    index("idx_staged_dup_candidate").on(table.candidateStagedId),
    index("idx_staged_dup_status").on(table.resolutionStatus)
  ]
);
var blogPosts = pgTable(
  "blog_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    contentHtml: text("content_html").notNull().default(""),
    contentText: text("content_text").notNull().default(""),
    featuredImageUrl: text("featured_image_url").notNull().default(""),
    authorName: text("author_name").notNull().default("Shroom Bros Editorial"),
    category: text("category").notNull().default("Mushroom Guides"),
    tags: jsonb("tags").$type().notNull().default([]),
    sourceUrl: text("source_url").notNull().default(""),
    publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_blog_posts_published_at").on(table.publishedAt),
    index("idx_blog_posts_category").on(table.category)
  ]
);
var shroomdexEntries = pgTable(
  "shroomdex_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    species: text("species").notNull().default("Psilocybe cubensis"),
    potencyLabel: text("potency_label").notNull().default("Moderate"),
    potencyLevel: integer("potency_level").notNull().default(3),
    origin: text("origin").notNull().default(""),
    visualNotes: text("visual_notes").notNull().default(""),
    effectsSummary: text("effects_summary").notNull().default(""),
    dosageGuide: text("dosage_guide").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
    sourceUrl: text("source_url").notNull().default(""),
    featured: boolean("featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_shroomdex_sort_order").on(table.sortOrder),
    index("idx_shroomdex_potency").on(table.potencyLevel)
  ]
);
var orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderReference: text("order_reference").notNull().unique(),
    status: text("status").notNull().default("PENDING_PAYMENT"),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone").notNull().default(""),
    country: text("country").notNull().default("United Kingdom"),
    addressLine1: text("address_line_1").notNull(),
    city: text("city").notNull(),
    postcode: text("postcode").notNull(),
    shippingMethod: text("shipping_method").notNull().default("uk"),
    shippingLabel: text("shipping_label").notNull().default("UK Shipping"),
    paymentMethod: text("payment_method").notNull().default("bank_transfer"),
    subtotalGbp: numeric("subtotal_gbp", { precision: 10, scale: 2 }).notNull(),
    shippingGbp: numeric("shipping_gbp", { precision: 10, scale: 2 }).notNull().default("0.00"),
    totalGbp: numeric("total_gbp", { precision: 10, scale: 2 }).notNull(),
    items: jsonb("items").$type().notNull().default([]),
    trackingNumber: text("tracking_number").notNull().default(""),
    customerNotes: text("customer_notes").notNull().default(""),
    adminNotes: text("admin_notes").notNull().default(""),
    excludeFromSocialProof: boolean("exclude_from_social_proof").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_orders_status").on(table.status),
    index("idx_orders_created_at").on(table.createdAt),
    index("idx_orders_customer_email").on(table.customerEmail)
  ]
);
var wholesaleInvoices = pgTable(
  "wholesale_invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceNumber: text("invoice_number").notNull().unique(),
    resumeToken: text("resume_token").notNull().unique(),
    status: text("status").notNull().default("GENERATED"),
    buyerName: text("buyer_name").notNull().default(""),
    buyerCompany: text("buyer_company").notNull().default(""),
    buyerEmail: text("buyer_email").notNull().default(""),
    buyerPhone: text("buyer_phone").notNull().default(""),
    buyerNotes: text("buyer_notes").notNull().default(""),
    copyToStore: boolean("copy_to_store").notNull().default(false),
    totalUnits: integer("total_units").notNull().default(0),
    retailSubtotalGbp: numeric("retail_subtotal_gbp", { precision: 10, scale: 2 }).notNull(),
    tierSavingsGbp: numeric("tier_savings_gbp", { precision: 10, scale: 2 }).notNull().default("0.00"),
    subtotalGbp: numeric("subtotal_gbp", { precision: 10, scale: 2 }).notNull(),
    shippingLabel: text("shipping_label").notNull().default("Calculated at checkout"),
    grandTotalGbp: numeric("grand_total_gbp", { precision: 10, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("GBP"),
    items: jsonb("items").$type().notNull().default([]),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_wholesale_invoices_created_at").on(table.createdAt),
    index("idx_wholesale_invoices_status").on(table.status)
  ]
);
var mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceUrl: text("source_url").notNull().unique(),
    filename: text("filename").notNull().default("image"),
    contentType: text("content_type").notNull().default("image/jpeg"),
    sizeBytes: integer("size_bytes").notNull().default(0),
    sha256: text("sha256").notNull(),
    dataBase64: text("data_base64").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_media_assets_sha256").on(table.sha256)
  ]
);
var priceAdjustments = pgTable(
  "price_adjustments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adjustmentId: text("adjustment_id").notNull(),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "cascade" }),
    currency: text("currency").notNull().default("GBP"),
    originalPriceGbp: numeric("original_price_gbp", { precision: 10, scale: 2 }).notNull(),
    originalSalePriceGbp: numeric("original_sale_price_gbp", { precision: 10, scale: 2 }),
    percent: numeric("percent", { precision: 5, scale: 2 }).notNull(),
    newPriceGbp: numeric("new_price_gbp", { precision: 10, scale: 2 }).notNull(),
    newSalePriceGbp: numeric("new_sale_price_gbp", { precision: 10, scale: 2 }),
    effectivePercent: numeric("effective_percent", { precision: 5, scale: 2 }).notNull(),
    mode: text("mode").notNull().default("permanent"),
    seedId: text("seed_id").notNull(),
    appliedAt: timestamp("applied_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    rolledBackAt: timestamp("rolled_back_at", { withTimezone: true, mode: "date" })
  },
  (table) => [
    index("idx_price_adjustments_run").on(table.adjustmentId),
    index("idx_price_adjustments_product").on(table.productId)
  ]
);
var orderUpdates = pgTable(
  "order_updates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    updateId: text("update_id").notNull().unique(),
    orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    orderReference: text("order_reference").notNull(),
    adminUserId: text("admin_user_id").notNull(),
    adminEmail: text("admin_email").notNull(),
    type: text("type").notNull(),
    // payment | tracking | message | request
    subtype: text("subtype").notNull(),
    structuredFields: jsonb("structured_fields").$type().notNull().default({}),
    note: text("note").notNull().default(""),
    subject: text("subject").notNull(),
    recipient: text("recipient").notNull(),
    attachments: jsonb("attachments").$type().notNull().default([]),
    linkedStatusChange: text("linked_status_change"),
    copyToAdmin: boolean("copy_to_admin").notNull().default(false),
    isTest: boolean("is_test").notNull().default(false),
    renderedHtmlHash: text("rendered_html_hash").notNull(),
    renderedHtml: text("rendered_html").notNull(),
    status: text("status").notNull().default("QUEUED"),
    resendEmailId: text("resend_email_id"),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow()
  },
  (table) => [
    index("idx_order_updates_order_id").on(table.orderId),
    index("idx_order_updates_created_at").on(table.createdAt),
    index("idx_order_updates_admin_email").on(table.adminEmail)
  ]
);

// src/db/client.ts
var globalCache = globalThis;
function cleanEnvValue(raw) {
  const trimmed = raw?.trim() ?? "";
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2 || trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}
function isDatabaseConfigured() {
  const url = cleanEnvValue(process.env.DATABASE_URL);
  return Boolean(url && !url.includes("MY_DATABASE_URL") && url.startsWith("postgres"));
}
function getDb() {
  if (!isDatabaseConfigured()) {
    return null;
  }
  if (!globalCache.__sbNeonPool) {
    globalCache.__sbNeonPool = new Pool({
      connectionString: cleanEnvValue(process.env.DATABASE_URL),
      max: 3,
      idleTimeoutMillis: 1e4,
      connectionTimeoutMillis: 5e3
    });
  }
  if (!globalCache.__sbNeonDb) {
    globalCache.__sbNeonDb = drizzle(globalCache.__sbNeonPool, { schema: schema_exports });
  }
  return globalCache.__sbNeonDb;
}
async function checkDatabaseConnectivity() {
  if (!isDatabaseConfigured()) {
    return { configured: false, connected: false };
  }
  try {
    const db = getDb();
    if (!db) return { configured: false, connected: false };
    await globalCache.__sbNeonPool.query("SELECT 1");
    return { configured: true, connected: true };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      error: error instanceof Error ? error.message : "Database connection check failed"
    };
  }
}

// src/server/auth.ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { fromNodeHeaders } from "better-auth/node";
import { and as and2, eq as eq3, sql as sql3 } from "drizzle-orm";

// src/server/email/emailService.ts
import { render } from "@react-email/render";
import { eq as eq2, inArray as inArray2 } from "drizzle-orm";
import * as React from "react";

// src/server/email/resendClient.ts
import { Resend } from "resend";
var DEFAULT_FROM = "Shroom Bros UK <support@shroombros.uk>";
var DEFAULT_SUPPORT_EMAIL = "support@shroombros.uk";
function getEmailConfigStatus() {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const emailFrom = process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;
  const supportEmail = process.env.SUPPORT_EMAIL?.trim() || DEFAULT_SUPPORT_EMAIL;
  const domainVerifiedFlag = process.env.RESEND_DOMAIN_VERIFIED === "true";
  const apiKeyConfigured = apiKey.length > 0 && !apiKey.includes("MY_RESEND_API_KEY") && apiKey.startsWith("re_");
  const senderConfigured = emailFrom.includes("@") && !emailFrom.includes("example.com") && !emailFrom.includes("MY_");
  const verifiedDomainActive = domainVerifiedFlag || !emailFrom.toLowerCase().includes("shroombros.uk");
  let reasonIfDisabled;
  if (!apiKeyConfigured) {
    reasonIfDisabled = "RESEND_API_KEY is missing or unconfigured.";
  } else if (!senderConfigured) {
    reasonIfDisabled = "EMAIL_FROM is not configured with a valid sender address.";
  } else if (!verifiedDomainActive) {
    reasonIfDisabled = "Sending from shroombros.uk is held until RESEND_DOMAIN_VERIFIED=true confirms domain DNS verification in Resend.";
  }
  return {
    apiKeyConfigured,
    senderConfigured,
    verifiedDomainActive,
    canSend: apiKeyConfigured && senderConfigured && verifiedDomainActive,
    emailFrom,
    supportEmail,
    reasonIfDisabled
  };
}
var cachedResendClient = null;
function getResendClient() {
  const status = getEmailConfigStatus();
  if (!status.canSend) {
    return null;
  }
  if (!cachedResendClient) {
    cachedResendClient = new Resend(process.env.RESEND_API_KEY.trim());
  }
  return cachedResendClient;
}

// src/server/email/templates/AdminAccountNotificationEmail.tsx
import { Button, Section as Section2, Text as Text2 } from "@react-email/components";

// src/server/email/templates/EmailLayout.tsx
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text
} from "@react-email/components";
import { jsx, jsxs } from "react/jsx-runtime";
var EMAIL_BRAND = {
  primary: "#c81284",
  primaryDark: "#a10d6a",
  accent: "#2aded7",
  ink: "#191919",
  body: "#24272d",
  muted: "#5a5e66",
  border: "#eaeaec",
  surface: "#f8f7fa",
  canvas: "#f4f3f7",
  logoUrl: "https://shroombros.uk/logo.png",
  siteUrl: "https://shroombros.uk",
  whatsappUrl: "https://shroombros.uk/contact/whatsapp?ctx=email&loc=email",
  telegramUrl: "https://shroombros.uk/contact/telegram?ctx=email&loc=email",
  supportEmail: "support@shroombros.uk"
};
var EMAIL_STYLES = {
  paragraph: {
    color: EMAIL_BRAND.body,
    fontSize: "14px",
    lineHeight: "1.65",
    margin: "0 0 14px"
  },
  mutedParagraph: {
    color: EMAIL_BRAND.muted,
    fontSize: "13px",
    lineHeight: "1.6",
    margin: "0 0 14px"
  },
  card: {
    backgroundColor: EMAIL_BRAND.surface,
    border: `1px solid ${EMAIL_BRAND.border}`,
    borderRadius: "10px",
    padding: "18px 20px",
    margin: "16px 0"
  },
  sectionLabel: {
    color: EMAIL_BRAND.primary,
    fontSize: "11px",
    fontWeight: 700,
    letterSpacing: "0.08em",
    margin: "0 0 8px",
    textTransform: "uppercase"
  },
  primaryButton: {
    backgroundColor: EMAIL_BRAND.primary,
    borderRadius: "8px",
    color: "#ffffff",
    display: "inline-block",
    fontSize: "13px",
    fontWeight: 700,
    padding: "12px 22px",
    textDecoration: "none"
  },
  secondaryButton: {
    backgroundColor: "#ffffff",
    border: `1px solid ${EMAIL_BRAND.border}`,
    borderRadius: "8px",
    color: EMAIL_BRAND.ink,
    display: "inline-block",
    fontSize: "13px",
    fontWeight: 700,
    padding: "11px 20px",
    textDecoration: "none"
  },
  whatsappButton: {
    backgroundColor: "#25D366",
    borderRadius: "8px",
    color: "#ffffff",
    display: "inline-block",
    fontSize: "13px",
    fontWeight: 700,
    padding: "12px 22px",
    textDecoration: "none"
  },
  telegramButton: {
    backgroundColor: "#229ED9",
    borderRadius: "8px",
    color: "#ffffff",
    display: "inline-block",
    fontSize: "13px",
    fontWeight: 700,
    padding: "12px 22px",
    textDecoration: "none"
  }
};
function EmailLayout({
  previewText,
  heading,
  subheading,
  badge,
  audience = "customer",
  children,
  supportEmail = EMAIL_BRAND.supportEmail
}) {
  const isAdmin = audience === "admin";
  const badgeText = badge ?? (isAdmin ? "Admin Notification" : "Shroom Bros UK");
  return /* @__PURE__ */ jsxs(Html, { lang: "en-GB", children: [
    /* @__PURE__ */ jsx(Head, {}),
    /* @__PURE__ */ jsx(Preview, { children: previewText }),
    /* @__PURE__ */ jsx(
      Body,
      {
        style: {
          backgroundColor: EMAIL_BRAND.canvas,
          color: EMAIL_BRAND.body,
          fontFamily: "'Lato', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          margin: 0,
          padding: "28px 14px"
        },
        children: /* @__PURE__ */ jsxs(
          Container,
          {
            style: {
              backgroundColor: "#ffffff",
              border: `1px solid ${EMAIL_BRAND.border}`,
              borderRadius: "14px",
              margin: "0 auto",
              maxWidth: "620px",
              overflow: "hidden",
              boxShadow: "0 4px 20px rgba(25, 25, 25, 0.05)"
            },
            children: [
              /* @__PURE__ */ jsx(
                Section,
                {
                  style: {
                    background: isAdmin ? "linear-gradient(90deg, #191919 0%, #c81284 65%, #2aded7 100%)" : "linear-gradient(90deg, #c81284 0%, #a10d6a 60%, #2aded7 100%)",
                    height: "5px",
                    lineHeight: "5px",
                    fontSize: "1px"
                  },
                  children: "\xA0"
                }
              ),
              /* @__PURE__ */ jsxs(
                Section,
                {
                  style: {
                    backgroundColor: isAdmin ? "#181622" : "#ffffff",
                    borderBottom: isAdmin ? "none" : `1px solid ${EMAIL_BRAND.border}`,
                    padding: "26px 32px 22px"
                  },
                  children: [
                    /* @__PURE__ */ jsx(Link, { href: EMAIL_BRAND.siteUrl, style: { textDecoration: "none" }, children: /* @__PURE__ */ jsx(
                      Img,
                      {
                        src: EMAIL_BRAND.logoUrl,
                        alt: "Shroom Bros UK",
                        width: "148",
                        style: { display: "block", height: "auto", marginBottom: "14px" }
                      }
                    ) }),
                    /* @__PURE__ */ jsx(
                      Text,
                      {
                        style: {
                          backgroundColor: isAdmin ? "rgba(200, 18, 132, 0.22)" : "#fdf3f9",
                          border: isAdmin ? "1px solid rgba(200, 18, 132, 0.55)" : "1px solid rgba(200, 18, 132, 0.2)",
                          borderRadius: "999px",
                          color: isAdmin ? "#2aded7" : EMAIL_BRAND.primary,
                          display: "inline-block",
                          fontSize: "11px",
                          fontWeight: 700,
                          letterSpacing: "0.08em",
                          margin: "0 0 10px",
                          padding: "4px 10px",
                          textTransform: "uppercase"
                        },
                        children: badgeText
                      }
                    ),
                    /* @__PURE__ */ jsx(
                      Heading,
                      {
                        as: "h1",
                        style: {
                          color: isAdmin ? "#ffffff" : EMAIL_BRAND.ink,
                          fontFamily: "'Marcellus', Georgia, 'Times New Roman', serif",
                          fontSize: "25px",
                          fontWeight: 400,
                          lineHeight: "1.25",
                          margin: "0"
                        },
                        children: heading
                      }
                    ),
                    subheading ? /* @__PURE__ */ jsx(
                      Text,
                      {
                        style: {
                          color: isAdmin ? "#c9c6d4" : EMAIL_BRAND.muted,
                          fontSize: "13px",
                          lineHeight: "1.5",
                          margin: "6px 0 0"
                        },
                        children: subheading
                      }
                    ) : null
                  ]
                }
              ),
              /* @__PURE__ */ jsx(Section, { style: { padding: "26px 32px 20px" }, children }),
              /* @__PURE__ */ jsx(Hr, { style: { borderColor: EMAIL_BRAND.border, margin: "8px 32px 0" } }),
              /* @__PURE__ */ jsxs(
                Section,
                {
                  style: {
                    backgroundColor: EMAIL_BRAND.surface,
                    padding: "20px 32px 24px"
                  },
                  children: [
                    /* @__PURE__ */ jsxs(
                      Text,
                      {
                        style: {
                          color: EMAIL_BRAND.muted,
                          fontSize: "12px",
                          lineHeight: "1.6",
                          margin: "0 0 6px"
                        },
                        children: [
                          /* @__PURE__ */ jsx("strong", { style: { color: EMAIL_BRAND.ink }, children: "Shroom Bros UK" }),
                          " \xB7",
                          " ",
                          /* @__PURE__ */ jsx(
                            Link,
                            {
                              href: EMAIL_BRAND.siteUrl,
                              style: { color: EMAIL_BRAND.primary, textDecoration: "none", fontWeight: 600 },
                              children: "shroombros.uk"
                            }
                          ),
                          " ",
                          "\xB7 Support:",
                          " ",
                          /* @__PURE__ */ jsx(
                            Link,
                            {
                              href: `mailto:${supportEmail}`,
                              style: { color: EMAIL_BRAND.primary, textDecoration: "none", fontWeight: 600 },
                              children: supportEmail
                            }
                          )
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxs(
                      Text,
                      {
                        style: {
                          color: "#7a7e87",
                          fontSize: "11px",
                          lineHeight: "1.5",
                          margin: 0
                        },
                        children: [
                          "Support Hours: 9:00 am \u2013 5:00 pm, Monday to Saturday (UK) \xB7",
                          " ",
                          /* @__PURE__ */ jsx(
                            Link,
                            {
                              href: EMAIL_BRAND.whatsappUrl,
                              style: { color: "#128C7E", textDecoration: "underline" },
                              children: "Chat on WhatsApp"
                            }
                          ),
                          " ",
                          "\xB7",
                          " ",
                          /* @__PURE__ */ jsx(
                            Link,
                            {
                              href: EMAIL_BRAND.telegramUrl,
                              style: { color: "#1b86ba", textDecoration: "underline" },
                              children: "Message on Telegram"
                            }
                          )
                        ]
                      }
                    )
                  ]
                }
              )
            ]
          }
        )
      }
    )
  ] });
}

// src/server/email/templates/AdminAccountNotificationEmail.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
function AdminAccountNotificationEmail({
  targetEmail,
  assignedRole,
  assignedByEmail,
  timestamp: timestamp2
}) {
  return /* @__PURE__ */ jsxs2(
    EmailLayout,
    {
      previewText: `Staff role update for ${targetEmail}`,
      badge: "Admin Copy \xB7 Staff RBAC",
      heading: "Administrative Account Notification",
      subheading: `Role update for ${targetEmail}`,
      audience: "admin",
      children: [
        /* @__PURE__ */ jsx2(Text2, { style: EMAIL_STYLES.paragraph, children: "An owner-controlled staff role assignment was processed on Shroom Bros UK." }),
        /* @__PURE__ */ jsxs2(Section2, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx2(Text2, { style: EMAIL_STYLES.sectionLabel, children: "Account Update" }),
          /* @__PURE__ */ jsxs2(Text2, { style: { fontSize: "13px", lineHeight: "1.7", margin: 0, color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx2("strong", { children: "Account:" }),
            " ",
            targetEmail,
            /* @__PURE__ */ jsx2("br", {}),
            /* @__PURE__ */ jsx2("strong", { children: "Assigned Role:" }),
            " ",
            assignedRole,
            /* @__PURE__ */ jsx2("br", {}),
            /* @__PURE__ */ jsx2("strong", { children: "Authorised By:" }),
            " ",
            assignedByEmail,
            /* @__PURE__ */ jsx2("br", {}),
            /* @__PURE__ */ jsx2("strong", { children: "Timestamp (UTC):" }),
            " ",
            timestamp2
          ] })
        ] }),
        /* @__PURE__ */ jsx2(Section2, { style: { marginTop: "14px" }, children: /* @__PURE__ */ jsx2(Button, { href: `${EMAIL_BRAND.siteUrl}/admin/staff`, style: EMAIL_STYLES.primaryButton, children: "Open Staff Directory" }) })
      ]
    }
  );
}

// src/server/email/templates/AdminProductReviewEmail.tsx
import { Button as Button2, Section as Section3, Text as Text3 } from "@react-email/components";
import { jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
function AdminProductReviewEmail({
  productId,
  productName,
  sku,
  action,
  fromState,
  toState,
  actorRole,
  reason
}) {
  return /* @__PURE__ */ jsxs3(
    EmailLayout,
    {
      previewText: `Governance update for ${sku}: ${toState}`,
      badge: "Admin Copy \xB7 Product Governance",
      heading: "Product Governance Notification",
      subheading: `${productName} (${sku}) \u2192 ${toState}`,
      audience: "admin",
      children: [
        /* @__PURE__ */ jsx3(Text3, { style: EMAIL_STYLES.paragraph, children: "A product compliance state transition was recorded in the Shroom Bros UK audit log." }),
        /* @__PURE__ */ jsxs3(Section3, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx3(Text3, { style: EMAIL_STYLES.sectionLabel, children: "Transition Details" }),
          /* @__PURE__ */ jsxs3(Text3, { style: { fontSize: "13px", lineHeight: "1.7", margin: 0, color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx3("strong", { children: "Product:" }),
            " ",
            productName,
            " (",
            sku,
            ")",
            /* @__PURE__ */ jsx3("br", {}),
            /* @__PURE__ */ jsx3("strong", { children: "Product ID:" }),
            " ",
            productId,
            /* @__PURE__ */ jsx3("br", {}),
            /* @__PURE__ */ jsx3("strong", { children: "Action:" }),
            " ",
            action,
            /* @__PURE__ */ jsx3("br", {}),
            /* @__PURE__ */ jsx3("strong", { children: "Transition:" }),
            " ",
            fromState,
            " \u2192 ",
            toState,
            /* @__PURE__ */ jsx3("br", {}),
            /* @__PURE__ */ jsx3("strong", { children: "Actor Role:" }),
            " ",
            actorRole,
            /* @__PURE__ */ jsx3("br", {}),
            /* @__PURE__ */ jsx3("strong", { children: "Reason:" }),
            " ",
            reason
          ] })
        ] }),
        /* @__PURE__ */ jsx3(Section3, { style: { marginTop: "14px" }, children: /* @__PURE__ */ jsx3(Button2, { href: `${EMAIL_BRAND.siteUrl}/admin/products`, style: EMAIL_STYLES.primaryButton, children: "Open Admin Products" }) })
      ]
    }
  );
}

// src/server/email/templates/ContactCustomerAcknowledgementEmail.tsx
import { Button as Button3, Section as Section4, Text as Text4 } from "@react-email/components";
import { jsx as jsx4, jsxs as jsxs4 } from "react/jsx-runtime";
function ContactCustomerAcknowledgementEmail({
  referenceCode,
  customerName,
  topic,
  message,
  supportEmail
}) {
  return /* @__PURE__ */ jsxs4(
    EmailLayout,
    {
      previewText: `We received your message (${referenceCode})`,
      badge: "Customer Copy \xB7 Support",
      heading: "We have received your message",
      subheading: `Reference: ${referenceCode}`,
      audience: "customer",
      supportEmail,
      children: [
        /* @__PURE__ */ jsxs4(Text4, { style: EMAIL_STYLES.paragraph, children: [
          "Hello ",
          customerName,
          ","
        ] }),
        /* @__PURE__ */ jsxs4(Text4, { style: EMAIL_STYLES.paragraph, children: [
          "Thank you for contacting ",
          /* @__PURE__ */ jsx4("strong", { children: "Shroom Bros UK" }),
          " regarding ",
          /* @__PURE__ */ jsx4("strong", { children: topic }),
          ". Our UK support team has received your inquiry and will reply promptly during support hours (9:00 am \u2013 5:00 pm, Monday to Saturday)."
        ] }),
        /* @__PURE__ */ jsxs4(Section4, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx4(Text4, { style: EMAIL_STYLES.sectionLabel, children: "Your Inquiry Summary" }),
          /* @__PURE__ */ jsxs4(Text4, { style: { fontSize: "13px", lineHeight: "1.65", margin: 0, color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx4("strong", { children: "Reference:" }),
            " ",
            referenceCode,
            /* @__PURE__ */ jsx4("br", {}),
            /* @__PURE__ */ jsx4("strong", { children: "Topic:" }),
            " ",
            topic
          ] }),
          message ? /* @__PURE__ */ jsx4(
            Text4,
            {
              style: {
                backgroundColor: "#ffffff",
                border: `1px solid ${EMAIL_BRAND.border}`,
                borderRadius: "6px",
                color: EMAIL_BRAND.muted,
                fontSize: "13px",
                lineHeight: "1.6",
                margin: "12px 0 0",
                padding: "12px 14px",
                whiteSpace: "pre-wrap"
              },
              children: message
            }
          ) : null
        ] }),
        /* @__PURE__ */ jsxs4(Text4, { style: EMAIL_STYLES.mutedParagraph, children: [
          "Need a faster response? You can reply directly to",
          " ",
          /* @__PURE__ */ jsx4("strong", { children: supportEmail }),
          " or message us on WhatsApp quoting",
          " ",
          /* @__PURE__ */ jsx4("strong", { children: referenceCode }),
          "."
        ] }),
        /* @__PURE__ */ jsxs4(Section4, { style: { marginTop: "14px" }, children: [
          /* @__PURE__ */ jsx4(
            Button3,
            {
              href: EMAIL_BRAND.whatsappUrl,
              style: { ...EMAIL_STYLES.whatsappButton, marginRight: "10px", marginBottom: "8px" },
              children: "Chat on WhatsApp"
            }
          ),
          /* @__PURE__ */ jsx4(Button3, { href: EMAIL_BRAND.telegramUrl, style: EMAIL_STYLES.telegramButton, children: "Message on Telegram" })
        ] })
      ]
    }
  );
}

// src/server/email/templates/ContactSupportNotificationEmail.tsx
import { Button as Button4, Section as Section5, Text as Text5 } from "@react-email/components";
import { jsx as jsx5, jsxs as jsxs5 } from "react/jsx-runtime";
function ContactSupportNotificationEmail({
  referenceCode,
  senderName,
  senderEmail,
  topic,
  message
}) {
  return /* @__PURE__ */ jsxs5(
    EmailLayout,
    {
      previewText: `[New Inquiry] ${topic} (${referenceCode})`,
      badge: "Admin Copy \xB7 Contact Inquiry",
      heading: `Customer Inquiry \xB7 ${referenceCode}`,
      subheading: `${topic} \u2014 from ${senderName}`,
      audience: "admin",
      children: [
        /* @__PURE__ */ jsxs5(Text5, { style: EMAIL_STYLES.paragraph, children: [
          "A new contact form submission was received on ",
          /* @__PURE__ */ jsx5("strong", { children: "shroombros.uk/contact" }),
          ". Replying to this email responds directly to the customer."
        ] }),
        /* @__PURE__ */ jsxs5(Section5, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx5(Text5, { style: EMAIL_STYLES.sectionLabel, children: "Sender Details" }),
          /* @__PURE__ */ jsxs5(Text5, { style: { fontSize: "13px", lineHeight: "1.7", margin: 0, color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx5("strong", { children: "Reference:" }),
            " ",
            referenceCode,
            /* @__PURE__ */ jsx5("br", {}),
            /* @__PURE__ */ jsx5("strong", { children: "Name:" }),
            " ",
            senderName,
            /* @__PURE__ */ jsx5("br", {}),
            /* @__PURE__ */ jsx5("strong", { children: "Email:" }),
            " ",
            senderEmail,
            /* @__PURE__ */ jsx5("br", {}),
            /* @__PURE__ */ jsx5("strong", { children: "Topic:" }),
            " ",
            topic
          ] })
        ] }),
        /* @__PURE__ */ jsxs5(Section5, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx5(Text5, { style: EMAIL_STYLES.sectionLabel, children: "Message" }),
          /* @__PURE__ */ jsx5(
            Text5,
            {
              style: {
                backgroundColor: "#ffffff",
                border: `1px solid ${EMAIL_BRAND.border}`,
                borderRadius: "6px",
                color: EMAIL_BRAND.ink,
                fontSize: "14px",
                lineHeight: "1.65",
                margin: 0,
                padding: "14px 16px",
                whiteSpace: "pre-wrap"
              },
              children: message
            }
          )
        ] }),
        /* @__PURE__ */ jsx5(Section5, { style: { marginTop: "14px" }, children: /* @__PURE__ */ jsxs5(Button4, { href: `mailto:${senderEmail}?subject=${encodeURIComponent(`Re: ${topic} (${referenceCode})`)}`, style: EMAIL_STYLES.primaryButton, children: [
          "Reply to ",
          senderName
        ] }) })
      ]
    }
  );
}

// src/server/email/templates/EmailVerificationEmail.tsx
import { Button as Button5, Section as Section6, Text as Text6 } from "@react-email/components";
import { jsx as jsx6, jsxs as jsxs6 } from "react/jsx-runtime";
function EmailVerificationEmail({
  recipientName,
  verificationUrl,
  supportEmail
}) {
  return /* @__PURE__ */ jsxs6(
    EmailLayout,
    {
      previewText: "Verify your Shroom Bros UK email address",
      badge: "Account Verification",
      heading: "Verify Your Email Address",
      audience: "customer",
      supportEmail,
      children: [
        /* @__PURE__ */ jsxs6(Text6, { style: EMAIL_STYLES.paragraph, children: [
          "Hello ",
          recipientName,
          ","
        ] }),
        /* @__PURE__ */ jsxs6(Text6, { style: EMAIL_STYLES.paragraph, children: [
          "Please confirm your email address to activate your ",
          /* @__PURE__ */ jsx6("strong", { children: "Shroom Bros UK" }),
          " account."
        ] }),
        /* @__PURE__ */ jsx6(Section6, { style: { margin: "20px 0" }, children: /* @__PURE__ */ jsx6(Button5, { href: verificationUrl, style: EMAIL_STYLES.primaryButton, children: "Verify Email Address" }) }),
        /* @__PURE__ */ jsx6(Text6, { style: EMAIL_STYLES.mutedParagraph, children: "If you did not create this account, you can safely ignore this email." })
      ]
    }
  );
}

// src/server/email/templates/NewsletterAdminNotificationEmail.tsx
import { Section as Section7, Text as Text7 } from "@react-email/components";
import { jsx as jsx7, jsxs as jsxs7 } from "react/jsx-runtime";
function NewsletterAdminNotificationEmail({
  subscriberEmail,
  consentSource,
  subscribedAt
}) {
  return /* @__PURE__ */ jsxs7(
    EmailLayout,
    {
      previewText: `[New Subscriber] ${subscriberEmail}`,
      badge: "Admin Copy \xB7 Newsletter",
      heading: "New Newsletter Subscriber",
      subheading: "Consent recorded on Shroom Bros UK",
      audience: "admin",
      children: [
        /* @__PURE__ */ jsx7(Text7, { style: EMAIL_STYLES.paragraph, children: "A new visitor has subscribed to Shroom Bros UK updates." }),
        /* @__PURE__ */ jsxs7(Section7, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx7(Text7, { style: EMAIL_STYLES.sectionLabel, children: "Subscription Details" }),
          /* @__PURE__ */ jsxs7(Text7, { style: { fontSize: "13px", lineHeight: "1.7", margin: 0, color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx7("strong", { children: "Email:" }),
            " ",
            subscriberEmail,
            /* @__PURE__ */ jsx7("br", {}),
            /* @__PURE__ */ jsx7("strong", { children: "Source:" }),
            " ",
            consentSource,
            /* @__PURE__ */ jsx7("br", {}),
            /* @__PURE__ */ jsx7("strong", { children: "Recorded At (UTC):" }),
            " ",
            subscribedAt
          ] })
        ] })
      ]
    }
  );
}

// src/server/email/templates/NewsletterConfirmationEmail.tsx
import { Button as Button6, Section as Section8, Text as Text8 } from "@react-email/components";
import { jsx as jsx8, jsxs as jsxs8 } from "react/jsx-runtime";
function NewsletterConfirmationEmail({
  subscriberEmail,
  unsubscribeUrl,
  supportEmail
}) {
  return /* @__PURE__ */ jsxs8(
    EmailLayout,
    {
      previewText: "Welcome to Shroom Bros UK \u2014 Subscription Confirmed",
      badge: "Customer Copy \xB7 Newsletter",
      heading: "Subscription Confirmed",
      subheading: "You're on the Shroom Bros UK list",
      audience: "customer",
      supportEmail,
      children: [
        /* @__PURE__ */ jsxs8(Text8, { style: EMAIL_STYLES.paragraph, children: [
          "Your email address (",
          /* @__PURE__ */ jsx8("strong", { children: subscriberEmail }),
          ") has been registered for",
          " ",
          /* @__PURE__ */ jsx8("strong", { children: "Shroom Bros UK" }),
          " product drops, guides, and updates."
        ] }),
        /* @__PURE__ */ jsx8(Text8, { style: EMAIL_STYLES.mutedParagraph, children: "If you did not request these updates or wish to opt out at any time, you can unsubscribe with one click below." }),
        /* @__PURE__ */ jsxs8(Section8, { style: { marginTop: "18px" }, children: [
          /* @__PURE__ */ jsx8(
            Button6,
            {
              href: `${EMAIL_BRAND.siteUrl}/shop`,
              style: { ...EMAIL_STYLES.primaryButton, marginRight: "10px", marginBottom: "8px" },
              children: "Browse Shop"
            }
          ),
          /* @__PURE__ */ jsx8(Button6, { href: unsubscribeUrl, style: EMAIL_STYLES.secondaryButton, children: "Unsubscribe" })
        ] })
      ]
    }
  );
}

// src/server/email/templates/OrderAdminNotificationEmail.tsx
import { Button as Button7, Section as Section9, Text as Text9 } from "@react-email/components";
import { Fragment, jsx as jsx9, jsxs as jsxs9 } from "react/jsx-runtime";
function fmt(amount) {
  return `\xA3${Number(amount).toFixed(2)}`;
}
function OrderAdminNotificationEmail({
  orderReference,
  orderCreatedAt,
  customerName,
  customerEmail,
  customerPhone,
  addressLine1,
  city,
  postcode,
  country,
  shippingMethod,
  shippingLabel,
  shippingGbp,
  subtotalGbp,
  bulkSavingsGbp = 0,
  seasonalDiscountGbp = 0,
  seasonalPromoLabel,
  cryptoDiscountGbp = 0,
  totalGbp,
  paymentMethod,
  items,
  customerNotes,
  excludeFromSocialProof = false
}) {
  const paymentLabel = paymentMethod === "crypto" ? "Cryptocurrency (BTC / ETH / LTC / Monero \u2014 5% OFF)" : "UK Bank Transfer (Faster Payments)";
  const totalUnits = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
  return /* @__PURE__ */ jsxs9(
    EmailLayout,
    {
      previewText: `[New Order] ${orderReference} \u2014 ${fmt(totalGbp)} (${customerName})`,
      badge: "Admin Copy \xB7 New Order",
      heading: `New Order Received \xB7 ${orderReference}`,
      subheading: `Total: ${fmt(totalGbp)} \xB7 ${totalUnits} unit${totalUnits === 1 ? "" : "s"} \xB7 ${shippingLabel} \xB7 ${paymentLabel}`,
      audience: "admin",
      children: [
        /* @__PURE__ */ jsxs9(Text9, { style: EMAIL_STYLES.paragraph, children: [
          "A new customer order has been placed on ",
          /* @__PURE__ */ jsx9("strong", { children: "shroombros.uk" }),
          " and recorded in Neon PostgreSQL under status ",
          /* @__PURE__ */ jsx9("strong", { children: "PENDING_PAYMENT" }),
          ". Complete checkout submission details are listed below."
        ] }),
        /* @__PURE__ */ jsxs9(Section9, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx9(Text9, { style: EMAIL_STYLES.sectionLabel, children: "Customer & Contact Information" }),
          /* @__PURE__ */ jsxs9(Text9, { style: { fontSize: "13px", lineHeight: "1.75", margin: 0, color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx9("strong", { children: "Order Reference:" }),
            " ",
            orderReference,
            /* @__PURE__ */ jsx9("br", {}),
            orderCreatedAt ? /* @__PURE__ */ jsxs9(Fragment, { children: [
              /* @__PURE__ */ jsx9("strong", { children: "Placed At (UTC):" }),
              " ",
              orderCreatedAt,
              /* @__PURE__ */ jsx9("br", {})
            ] }) : null,
            /* @__PURE__ */ jsx9("strong", { children: "Full Name:" }),
            " ",
            customerName,
            /* @__PURE__ */ jsx9("br", {}),
            /* @__PURE__ */ jsx9("strong", { children: "Email Address:" }),
            " ",
            /* @__PURE__ */ jsx9("a", { href: `mailto:${customerEmail}`, style: { color: EMAIL_BRAND.primary }, children: customerEmail }),
            /* @__PURE__ */ jsx9("br", {}),
            /* @__PURE__ */ jsx9("strong", { children: "Phone Number:" }),
            " ",
            customerPhone ? /* @__PURE__ */ jsx9("a", { href: `tel:${customerPhone.replace(/\s+/g, "")}`, style: { color: EMAIL_BRAND.primary }, children: customerPhone }) : "Not provided"
          ] })
        ] }),
        /* @__PURE__ */ jsxs9(Section9, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx9(Text9, { style: EMAIL_STYLES.sectionLabel, children: "Delivery Address, Shipping & Payment" }),
          /* @__PURE__ */ jsxs9(Text9, { style: { fontSize: "13px", lineHeight: "1.75", margin: 0, color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx9("strong", { children: "Street Address:" }),
            " ",
            addressLine1,
            /* @__PURE__ */ jsx9("br", {}),
            /* @__PURE__ */ jsx9("strong", { children: "Town / City:" }),
            " ",
            city,
            /* @__PURE__ */ jsx9("br", {}),
            /* @__PURE__ */ jsx9("strong", { children: "Postcode / ZIP:" }),
            " ",
            postcode,
            /* @__PURE__ */ jsx9("br", {}),
            /* @__PURE__ */ jsx9("strong", { children: "Country / Region:" }),
            " ",
            country,
            /* @__PURE__ */ jsx9("br", {}),
            /* @__PURE__ */ jsx9("strong", { children: "Shipping Method:" }),
            " ",
            shippingLabel,
            " (",
            shippingMethod.toUpperCase(),
            ") \u2014",
            " ",
            shippingGbp === 0 ? "Free" : fmt(shippingGbp),
            /* @__PURE__ */ jsx9("br", {}),
            /* @__PURE__ */ jsx9("strong", { children: "Payment Method:" }),
            " ",
            paymentLabel,
            /* @__PURE__ */ jsx9("br", {}),
            /* @__PURE__ */ jsx9("strong", { children: "Social Proof Preference:" }),
            " ",
            excludeFromSocialProof ? "Customer opted OUT of anonymous recent-purchase notifications" : "Allowed (default)"
          ] }),
          /* @__PURE__ */ jsxs9(
            Text9,
            {
              style: {
                backgroundColor: "#ffffff",
                border: `1px solid ${EMAIL_BRAND.border}`,
                borderRadius: "6px",
                color: EMAIL_BRAND.body,
                fontSize: "12px",
                lineHeight: "1.55",
                margin: "12px 0 0",
                padding: "10px 12px"
              },
              children: [
                /* @__PURE__ */ jsx9("strong", { children: "Delivery / Order Notes:" }),
                " ",
                customerNotes && customerNotes.trim().length > 0 ? customerNotes : "None provided"
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs9(Section9, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsxs9(Text9, { style: EMAIL_STYLES.sectionLabel, children: [
            "Ordered Items (",
            items.length,
            " line",
            items.length === 1 ? "" : "s",
            " \xB7 ",
            totalUnits,
            " total unit",
            totalUnits === 1 ? "" : "s",
            ")"
          ] }),
          /* @__PURE__ */ jsx9(
            "table",
            {
              width: "100%",
              cellPadding: 0,
              cellSpacing: 0,
              style: { borderCollapse: "collapse", fontSize: "13px", color: EMAIL_BRAND.body },
              children: /* @__PURE__ */ jsx9("tbody", { children: items.map((item, idx) => /* @__PURE__ */ jsxs9("tr", { children: [
                /* @__PURE__ */ jsxs9(
                  "td",
                  {
                    style: {
                      borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                      padding: "8px 8px 8px 0"
                    },
                    children: [
                      /* @__PURE__ */ jsx9("strong", { style: { color: EMAIL_BRAND.ink }, children: item.name }),
                      /* @__PURE__ */ jsx9("br", {}),
                      /* @__PURE__ */ jsxs9("span", { style: { fontSize: "12px", color: EMAIL_BRAND.muted }, children: [
                        "SKU: ",
                        item.sku,
                        " \xB7 ",
                        item.variantLabel,
                        " \xB7 Qty ",
                        item.quantity,
                        " \xD7",
                        " ",
                        fmt(item.unitPriceGbp)
                      ] })
                    ]
                  }
                ),
                /* @__PURE__ */ jsx9(
                  "td",
                  {
                    align: "right",
                    style: {
                      borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                      padding: "8px 0",
                      fontWeight: 700,
                      whiteSpace: "nowrap"
                    },
                    children: fmt(item.unitPriceGbp * item.quantity)
                  }
                )
              ] }, `${item.sku}-${idx}`)) })
            }
          ),
          /* @__PURE__ */ jsxs9(
            Text9,
            {
              style: {
                fontSize: "13px",
                lineHeight: "1.8",
                margin: "12px 0 0",
                color: EMAIL_BRAND.ink
              },
              children: [
                /* @__PURE__ */ jsx9("strong", { children: "Order Subtotal:" }),
                " ",
                fmt(subtotalGbp),
                bulkSavingsGbp > 0 ? /* @__PURE__ */ jsxs9(Fragment, { children: [
                  /* @__PURE__ */ jsx9("br", {}),
                  /* @__PURE__ */ jsx9("strong", { style: { color: "#047857" }, children: "Bulk Wholesale Savings Applied:" }),
                  " ",
                  /* @__PURE__ */ jsxs9("span", { style: { color: "#047857", fontWeight: 700 }, children: [
                    "-",
                    fmt(bulkSavingsGbp)
                  ] })
                ] }) : null,
                seasonalDiscountGbp > 0 ? /* @__PURE__ */ jsxs9(Fragment, { children: [
                  /* @__PURE__ */ jsx9("br", {}),
                  /* @__PURE__ */ jsxs9("strong", { style: { color: "#047857" }, children: [
                    seasonalPromoLabel || "Seasonal Promo Discount",
                    ":"
                  ] }),
                  " ",
                  /* @__PURE__ */ jsxs9("span", { style: { color: "#047857", fontWeight: 700 }, children: [
                    "-",
                    fmt(seasonalDiscountGbp)
                  ] })
                ] }) : null,
                cryptoDiscountGbp > 0 ? /* @__PURE__ */ jsxs9(Fragment, { children: [
                  /* @__PURE__ */ jsx9("br", {}),
                  /* @__PURE__ */ jsx9("strong", { style: { color: "#047857" }, children: "5% Crypto Payment Discount:" }),
                  " ",
                  /* @__PURE__ */ jsxs9("span", { style: { color: "#047857", fontWeight: 700 }, children: [
                    "-",
                    fmt(cryptoDiscountGbp)
                  ] })
                ] }) : null,
                /* @__PURE__ */ jsx9("br", {}),
                /* @__PURE__ */ jsxs9("strong", { children: [
                  "Shipping (",
                  shippingLabel,
                  "):"
                ] }),
                " ",
                shippingGbp === 0 ? "Free" : fmt(shippingGbp),
                /* @__PURE__ */ jsx9("br", {}),
                /* @__PURE__ */ jsx9("strong", { children: "Grand Total (GBP):" }),
                " ",
                /* @__PURE__ */ jsx9("strong", { style: { color: EMAIL_BRAND.primary, fontSize: "15px" }, children: fmt(totalGbp) })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsx9(Section9, { style: { marginTop: "18px" }, children: /* @__PURE__ */ jsx9(Button7, { href: `${EMAIL_BRAND.siteUrl}/admin/orders`, style: EMAIL_STYLES.primaryButton, children: "Manage Order in Admin Dashboard" }) })
      ]
    }
  );
}

// src/server/email/templates/OrderCustomerConfirmationEmail.tsx
import { Button as Button8, Section as Section10, Text as Text10 } from "@react-email/components";

// src/server/contactRedirect.ts
import crypto2 from "crypto";

// contact-channels.config.json
var contact_channels_config_default = {
  enabled: true,
  linkMode: "server",
  whatsapp: {
    enabled: true
  },
  telegram: {
    enabled: true
  },
  dock: {
    side: "left",
    backToTop: true,
    showAfterScrollPx: 300
  },
  iconStyle: "brand",
  showPriceInMessage: true,
  messageTemplates: {
    product: {
      greeting: "Hello {Brand}, I'm interested in this product:",
      closing: "Is it available?"
    },
    cart: {
      greeting: "Hello {Brand}, I need help with my cart:"
    },
    wholesale: {
      greeting: "Hello {Brand}, I'm interested in wholesale/bulk pricing:"
    },
    order: {
      greeting: "Hello {Brand}, I have a question about my order #{orderNumber}."
    },
    general: {
      greeting: "Hello {Brand}, I have a question while browsing:"
    }
  },
  excludePages: [
    "/admin"
  ],
  telegramClipboardFallback: false
};

// src/shared/contactChannels.ts
var CONTACT_CHANNELS_CONFIG = contact_channels_config_default;

// src/shared/compliance.ts
var MATERIAL_COMPLIANCE_FIELDS = [
  "name",
  "description",
  "materialsAndComposition",
  "category",
  "publicComplianceNotice"
];
var BLOCKLISTED_TERMS = [
  "psilocybin",
  "psilocin",
  "dmt",
  "dimethyltryptamine",
  "lsd",
  "lysergic",
  "magic mushroom",
  "magic mushrooms",
  "mescaline",
  "ayahuasca",
  "ibogaine"
];
function containsIntakeBlocklistedTerms(input) {
  const lower = input.toLowerCase();
  return BLOCKLISTED_TERMS.some((term) => lower.includes(term));
}
function formatGbp(amount) {
  if (amount === null || amount === void 0 || !Number.isFinite(amount)) {
    return "\xA30.00";
  }
  return `\xA3${amount.toFixed(2)}`;
}
function formatGbpOrEnquiry(amount, enquiryOnly = false) {
  if (enquiryOnly || amount === null || amount === void 0 || !Number.isFinite(amount)) {
    return "Price on Enquiry";
  }
  return `\xA3${amount.toFixed(2)}`;
}
function getProductPriceDisplay(product) {
  const variantPrices = product.variants.map((v) => v.salePriceGbp ?? v.priceGbp).filter((p) => p !== null && p !== void 0 && Number.isFinite(p));
  const variantCount = product.variants.length;
  if (variantPrices.length > 0) {
    const min = Math.min(...variantPrices);
    const max = Math.max(...variantPrices);
    if (max > min) {
      return {
        label: `\xA3${min.toFixed(2)} \u2013 \xA3${max.toFixed(2)}`,
        hasRange: true,
        hasSale: false,
        strikePrice: null,
        variantCount
      };
    }
    const first = product.variants[0];
    const base2 = first?.priceGbp ?? product.priceGbp;
    const isSale2 = base2 !== null && Number.isFinite(base2) && min < base2;
    return {
      label: formatGbpOrEnquiry(min, product.enquiryOnly),
      hasRange: false,
      hasSale: isSale2,
      strikePrice: isSale2 ? base2 : null,
      variantCount
    };
  }
  const effective = product.salePriceGbp ?? product.priceGbp;
  const base = product.priceGbp;
  const isSale = effective !== null && base !== null && Number.isFinite(effective) && effective < base;
  return {
    label: formatGbpOrEnquiry(effective, product.enquiryOnly ?? effective === null),
    hasRange: false,
    hasSale: isSale,
    strikePrice: isSale ? base : null,
    variantCount
  };
}
function toPublicProduct(record) {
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
    currency: "GBP",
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
    publicComplianceNotice: record.publicComplianceNotice
  };
}
function applyMaterialComplianceEdit(params) {
  const prevState = params.record.complianceReview.workflowState;
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const updatedRecord = {
    ...params.record,
    ...params.updates,
    updatedAt: now,
    complianceReview: {
      ...params.record.complianceReview,
      productName: params.updates.name ?? params.record.complianceReview.productName,
      productDescription: params.updates.description ?? params.record.complianceReview.productDescription,
      ingredientsAndComposition: params.updates.materialsAndComposition ?? params.record.complianceReview.ingredientsAndComposition,
      productCategory: params.updates.category ?? params.record.complianceReview.productCategory,
      workflowState: "PENDING_REVIEW",
      lastMaterialEditAt: now,
      reviewNotes: params.reason?.trim() || "Material compliance fields modified; automatically reset to PENDING_REVIEW."
    }
  };
  return {
    updatedRecord,
    auditEvent: {
      eventId: crypto.randomUUID(),
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      timestamp: now,
      productId: updatedRecord.id,
      action: "MATERIAL_EDIT_REQUIRES_REREVIEW",
      fromState: prevState,
      toState: "PENDING_REVIEW",
      reason: params.reason?.trim() || "Material compliance edit triggered mandatory re-review."
    }
  };
}
function createStagingImportRecord(input) {
  const errors = [];
  if (!input.productName.trim()) errors.push("productName is required.");
  if (!input.proposedSku.trim()) errors.push("proposedSku is required.");
  if (!input.productDescription.trim()) errors.push("productDescription is required.");
  if (!Number.isFinite(input.retailPriceGbp) || input.retailPriceGbp < 0) {
    errors.push("retailPriceGbp must be a non-negative number.");
  }
  if (errors.length > 0) {
    return { accepted: false, errors };
  }
  const blocked = containsIntakeBlocklistedTerms(
    `${input.productName} ${input.ingredientsAndComposition} ${input.productDescription}`
  );
  const record = {
    stagingId: `STG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    importBatchId: `BATCH-${Date.now()}`,
    importedAt: (/* @__PURE__ */ new Date()).toISOString(),
    importedByUid: input.importedByUid,
    sourceReference: input.sourceReference?.trim() || "Manual Staging Intake",
    productName: input.productName.trim(),
    proposedSku: input.proposedSku.trim(),
    ingredientsAndComposition: input.ingredientsAndComposition.trim(),
    productCategory: input.productCategory,
    productDescription: input.productDescription.trim(),
    retailPriceGbp: input.retailPriceGbp,
    productImages: [],
    workflowState: "PENDING_REVIEW",
    reviewerUid: null,
    reviewDate: null,
    complianceChecklistComplete: !blocked,
    holdingReason: blocked ? "Flagged during automated intake screening for controlled-substance terminology." : "Staged for human compliance review prior to publication.",
    isDemo: false
  };
  return { accepted: true, errors: [], record };
}
var ALLOWED_TRANSITIONS = {
  PENDING_REVIEW: ["UNDER_REVIEW", "NEEDS_MORE_INFORMATION", "REJECTED", "SUSPENDED"],
  UNDER_REVIEW: ["APPROVED", "NEEDS_MORE_INFORMATION", "REJECTED", "SUSPENDED"],
  NEEDS_MORE_INFORMATION: ["UNDER_REVIEW", "PENDING_REVIEW", "REJECTED", "SUSPENDED"],
  APPROVED: ["PUBLISHED", "UNDER_REVIEW", "SUSPENDED", "REJECTED"],
  PUBLISHED: ["SUSPENDED", "UNDER_REVIEW", "PENDING_REVIEW"],
  REJECTED: ["PENDING_REVIEW"],
  SUSPENDED: ["UNDER_REVIEW", "PENDING_REVIEW", "REJECTED"]
};
var STATE_TO_AUDIT_ACTION = {
  PENDING_REVIEW: "SUBMITTED_TO_STAGING",
  UNDER_REVIEW: "REVIEW_STARTED",
  NEEDS_MORE_INFORMATION: "REQUESTED_INFORMATION",
  APPROVED: "APPROVED",
  PUBLISHED: "PUBLISHED",
  REJECTED: "REJECTED",
  SUSPENDED: "SUSPENDED"
};
function transitionGovernanceState(params) {
  const fromState = params.record.complianceReview.workflowState;
  const allowed = ALLOWED_TRANSITIONS[fromState] ?? [];
  if (!allowed.includes(params.targetState)) {
    return {
      ok: false,
      error: `Invalid workflow transition from ${fromState} to ${params.targetState}.`
    };
  }
  if ((params.targetState === "APPROVED" || params.targetState === "REJECTED") && params.actorRole !== "OWNER_ADMIN" && params.actorRole !== "COMPLIANCE_REVIEWER") {
    return {
      ok: false,
      forbidden: true,
      error: "Only OWNER_ADMIN or COMPLIANCE_REVIEWER may approve or reject products."
    };
  }
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const updatedRecord = {
    ...params.record,
    updatedAt: now,
    complianceReview: {
      ...params.record.complianceReview,
      workflowState: params.targetState,
      reviewerUid: params.actorUid,
      reviewDate: now.slice(0, 10),
      reviewNotes: params.reason?.trim() || params.record.complianceReview.reviewNotes
    }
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
      reason: params.reason?.trim() || `Transitioned from ${fromState} to ${params.targetState}.`
    }
  };
}

// src/shared/wholesale.ts
var WHOLESALE_CONFIG = {
  enabled: true,
  moq: 6,
  maxLineQty: 500,
  tierCountingMode: "wholeCart",
  stackWithSale: false,
  invoiceValidityDays: 7,
  invoicePrefix: "PI",
  tiers: [
    { id: "retail", label: "Retail", minQty: 1, maxQty: 5, discountPercent: 0 },
    { id: "bulk-1", label: "Bulk 1", minQty: 6, maxQty: 11, discountPercent: 10 },
    { id: "bulk-2", label: "Bulk 2", minQty: 12, maxQty: 24, discountPercent: 15 },
    {
      id: "bulk-3",
      label: "Bulk 3",
      badge: "Most Popular",
      minQty: 25,
      maxQty: 49,
      discountPercent: 20
    },
    { id: "bulk-4", label: "Bulk 4", minQty: 50, maxQty: 99, discountPercent: 25 },
    {
      id: "bulk-5",
      label: "Bulk 5",
      badge: "Best Value",
      minQty: 100,
      maxQty: null,
      discountPercent: 30
    }
  ]
};
function toPence(gbp) {
  return Math.round(gbp * 100);
}
function fromPence(pence) {
  return Math.round(pence) / 100;
}
function getTierForQty(qty) {
  const safeQty = Math.max(1, Math.floor(qty));
  for (let i = WHOLESALE_CONFIG.tiers.length - 1; i >= 0; i--) {
    const tier = WHOLESALE_CONFIG.tiers[i];
    if (safeQty >= tier.minQty) {
      return tier;
    }
  }
  return WHOLESALE_CONFIG.tiers[0];
}
function getWholesaleUnitPricePence(basePriceGbp, salePriceGbp, effectiveTierQty) {
  const tier = getTierForQty(effectiveTierQty);
  const basePence = Math.max(0, toPence(basePriceGbp));
  const salePence = typeof salePriceGbp === "number" && Number.isFinite(salePriceGbp) && salePriceGbp > 0 ? toPence(salePriceGbp) : null;
  const effectiveRetailPence = salePence !== null && salePence < basePence ? salePence : basePence;
  if (!WHOLESALE_CONFIG.enabled || tier.discountPercent <= 0) {
    return {
      unitPricePence: effectiveRetailPence,
      regularUnitPricePence: effectiveRetailPence,
      tier,
      appliedDiscountPercent: 0
    };
  }
  const discountBasePence = WHOLESALE_CONFIG.stackWithSale ? effectiveRetailPence : basePence;
  const tieredPence = Math.round(discountBasePence * (100 - tier.discountPercent) / 100);
  const finalUnitPence = Math.min(effectiveRetailPence, tieredPence);
  const effectiveDiscountPct = effectiveRetailPence > 0 ? Math.round((effectiveRetailPence - finalUnitPence) / effectiveRetailPence * 100) : 0;
  return {
    unitPricePence: finalUnitPence,
    regularUnitPricePence: effectiveRetailPence,
    tier,
    appliedDiscountPercent: effectiveDiscountPct > 0 ? tier.discountPercent : 0
  };
}
function getLineTotalGbp(basePriceGbp, salePriceGbp, qty, effectiveTierQtyOverride) {
  const safeQty = Math.max(1, Math.min(WHOLESALE_CONFIG.maxLineQty, Math.floor(qty)));
  const tierQty = effectiveTierQtyOverride !== void 0 ? Math.max(safeQty, Math.floor(effectiveTierQtyOverride)) : safeQty;
  const calc = getWholesaleUnitPricePence(basePriceGbp, salePriceGbp, tierQty);
  const lineTotalPence = calc.unitPricePence * safeQty;
  const regularLineTotalPence = calc.regularUnitPricePence * safeQty;
  const savingsPence = Math.max(0, regularLineTotalPence - lineTotalPence);
  return {
    quantity: safeQty,
    unitPriceGbp: fromPence(calc.unitPricePence),
    regularUnitPriceGbp: fromPence(calc.regularUnitPricePence),
    lineTotalGbp: fromPence(lineTotalPence),
    regularLineTotalGbp: fromPence(regularLineTotalPence),
    savingsGbp: fromPence(savingsPence),
    discountPercent: calc.appliedDiscountPercent,
    tierLabel: calc.tier.label
  };
}

// src/server/repositories/catalogueRepository.ts
import { and, asc, desc, eq, ilike, inArray, or, sql as sql2 } from "drizzle-orm";

// src/shared/demoCatalogue.ts
var PUBLIC_DEMO_PRODUCTS = [
  {
    id: "demo-merch-001",
    slug: "botanical-field-canvas-tote",
    sku: "SB-MERCH-TOTE-001",
    name: "Botanical Field Canvas Tote",
    subtitle: "Heavyweight unbleached organic cotton carryall (Demo Item)",
    category: "Carry Goods",
    description: "Demonstration retail listing: A structured everyday tote woven from 420gsm unbleached organic cotton canvas, screen-printed with water-based deep forest botanical line work. Designed to showcase Shroom Bros UK apparel and carry-goods layout geometry.",
    details: [
      "420gsm GOTS-certified unbleached organic cotton canvas",
      "Reinforced gusseted base and internal slip pocket",
      "Water-based forest green botanical illustration",
      "Dimensions: 39cm \xD7 36cm \xD7 12cm (demonstration spec)"
    ],
    materialsAndComposition: "100% unbleached organic cotton canvas; water-based pigment ink. Non-ingestible textile merchandise.",
    currency: "GBP",
    priceGbp: 24,
    salePriceGbp: null,
    images: [
      {
        id: "img-tote-1",
        url: "/src/assets/images/merch_canvas_tote_1796660643895.jpg",
        alt: "Heavyweight unbleached organic cotton canvas tote bag with forest green botanical line art on travertine stone",
        aspectRatio: "4:3",
        isPrimary: true
      }
    ],
    variants: [
      {
        id: "var-tote-natural",
        sku: "SB-MERCH-TOTE-001-NAT",
        label: "Natural Unbleached",
        optionName: "Colourway",
        optionValue: "Natural Unbleached",
        priceGbp: 24,
        salePriceGbp: null,
        inventoryQuantity: 18,
        availability: "DEMO_ONLY"
      }
    ],
    inventory: {
      totalQuantity: 18,
      lowStockThreshold: 5,
      trackInventory: true,
      availability: "DEMO_ONLY"
    },
    searchMetadata: {
      keywords: ["tote", "canvas", "cotton", "bag", "carry goods", "botanical", "merchandise"],
      tags: ["Demo Merchandise", "Organic Cotton"],
      materialSummary: "100% Organic Cotton Canvas",
      searchableText: "Botanical Field Canvas Tote Carry Goods SB-MERCH-TOTE-001 unbleached organic cotton bag"
    },
    seoMetadata: {
      metaTitle: "Botanical Field Canvas Tote (Demo) \u2014 Shroom Bros UK",
      metaDescription: "Demonstration carry-goods listing for Shroom Bros UK. Non-controlled organic cotton tote bag.",
      canonicalSlug: "botanical-field-canvas-tote",
      noIndex: true
    },
    isDemo: true,
    featured: true,
    publicComplianceNotice: "Non-controlled lifestyle merchandise \xB7 Demonstration listing only."
  },
  {
    id: "demo-merch-002",
    slug: "highland-stoneware-studio-mug",
    sku: "SB-MERCH-MUG-002",
    name: "Highland Stoneware Studio Mug",
    subtitle: "Speckled mineral clay vessel in forest & cream glaze (Demo Item)",
    category: "Homeware",
    description: "Demonstration retail listing: A tactile 340ml stoneware mug featuring a raw speckled clay upper band and dipped deep forest green mineral glaze. Built to illustrate homeware variants, composition disclosures, and GBP pricing.",
    details: [
      "340ml capacity stoneware ceramic body",
      "Lead-free and cadmium-free mineral glaze",
      "Dishwasher-safe satin matte finish",
      "Dimensions: 9.2cm height \xD7 8.5cm diameter (demonstration spec)"
    ],
    materialsAndComposition: "100% kiln-fired stoneware clay with lead-free mineral glaze. Non-ingestible ceramic homeware.",
    currency: "GBP",
    priceGbp: 28,
    salePriceGbp: null,
    images: [
      {
        id: "img-mug-1",
        url: "/src/assets/images/merch_stoneware_mug_1796660643507.jpg",
        alt: "Speckled cream and deep forest green glazed stoneware ceramic mug on limestone",
        aspectRatio: "4:3",
        isPrimary: true
      }
    ],
    variants: [
      {
        id: "var-mug-forest",
        sku: "SB-MERCH-MUG-002-FOR",
        label: "Cream & Forest Dip",
        optionName: "Glaze",
        optionValue: "Cream & Forest Dip",
        priceGbp: 28,
        salePriceGbp: null,
        inventoryQuantity: 12,
        availability: "DEMO_ONLY"
      },
      {
        id: "var-mug-ochre",
        sku: "SB-MERCH-MUG-002-OCH",
        label: "Cream & Ochre Rim",
        optionName: "Glaze",
        optionValue: "Cream & Ochre Rim",
        priceGbp: 30,
        salePriceGbp: 26,
        inventoryQuantity: 6,
        availability: "DEMO_ONLY"
      }
    ],
    inventory: {
      totalQuantity: 18,
      lowStockThreshold: 5,
      trackInventory: true,
      availability: "DEMO_ONLY"
    },
    searchMetadata: {
      keywords: ["mug", "ceramic", "stoneware", "homeware", "cup", "pottery"],
      tags: ["Demo Merchandise", "Homeware"],
      materialSummary: "Kiln-Fired Stoneware Clay",
      searchableText: "Highland Stoneware Studio Mug Homeware SB-MERCH-MUG-002 speckled ceramic glaze"
    },
    seoMetadata: {
      metaTitle: "Highland Stoneware Studio Mug (Demo) \u2014 Shroom Bros UK",
      metaDescription: "Demonstration ceramic homeware listing for Shroom Bros UK. Non-controlled lifestyle merchandise.",
      canonicalSlug: "highland-stoneware-studio-mug",
      noIndex: true
    },
    isDemo: true,
    featured: true,
    publicComplianceNotice: "Non-controlled lifestyle merchandise \xB7 Demonstration listing only."
  },
  {
    id: "demo-merch-003",
    slug: "linen-botanical-field-notebook",
    sku: "SB-MERCH-BOOK-003",
    name: "Linen Botanical Field Notebook",
    subtitle: "A5 hardcover journal with archival dot-grid pages (Demo Item)",
    category: "Stationery",
    description: "Demonstration retail listing: Hardbound A5 field journal wrapped in deep forest bookcloth linen with subtle foil botanical emblem and 192 numbered 120gsm archival pages.",
    details: [
      "A5 format (148mm \xD7 210mm), 192 numbered pages",
      "120gsm acid-free FSC-certified cream paper",
      "Smyth-sewn lay-flat binding with woven ribbon marker",
      "Foil-stamped forest linen bookcloth cover"
    ],
    materialsAndComposition: "Woven linen bookcloth, FSC-certified wood-free paper, metallic stamping foil. Non-ingestible stationery.",
    currency: "GBP",
    priceGbp: 18.5,
    salePriceGbp: null,
    images: [
      {
        id: "img-notebook-1",
        url: "/src/assets/images/merch_field_notebook_1796660644748.jpg",
        alt: "Forest green linen-bound hardcover botanical field notebook beside a brass pen on travertine",
        aspectRatio: "4:3",
        isPrimary: true
      }
    ],
    variants: [
      {
        id: "var-book-dot",
        sku: "SB-MERCH-BOOK-003-DOT",
        label: "5mm Dot Grid",
        optionName: "Ruling",
        optionValue: "5mm Dot Grid",
        priceGbp: 18.5,
        salePriceGbp: null,
        inventoryQuantity: 25,
        availability: "DEMO_ONLY"
      },
      {
        id: "var-book-plain",
        sku: "SB-MERCH-BOOK-003-PLN",
        label: "Unruled Archival",
        optionName: "Ruling",
        optionValue: "Unruled Archival",
        priceGbp: 18.5,
        salePriceGbp: null,
        inventoryQuantity: 14,
        availability: "DEMO_ONLY"
      }
    ],
    inventory: {
      totalQuantity: 39,
      lowStockThreshold: 5,
      trackInventory: true,
      availability: "DEMO_ONLY"
    },
    searchMetadata: {
      keywords: ["notebook", "journal", "stationery", "paper", "linen", "field notes"],
      tags: ["Demo Merchandise", "Stationery"],
      materialSummary: "Linen Bookcloth & 120gsm Paper",
      searchableText: "Linen Botanical Field Notebook Stationery SB-MERCH-BOOK-003 A5 journal dot grid"
    },
    seoMetadata: {
      metaTitle: "Linen Botanical Field Notebook (Demo) \u2014 Shroom Bros UK",
      metaDescription: "Demonstration stationery listing for Shroom Bros UK. Non-controlled A5 hardcover notebook.",
      canonicalSlug: "linen-botanical-field-notebook",
      noIndex: true
    },
    isDemo: true,
    featured: true,
    publicComplianceNotice: "Non-controlled lifestyle merchandise \xB7 Demonstration listing only."
  },
  {
    id: "demo-merch-004",
    slug: "atelier-heavyweight-organic-tee",
    sku: "SB-MERCH-TEE-004",
    name: "Atelier Heavyweight Organic Tee",
    subtitle: "280gsm combed cotton jersey in muted sage (Demo Item)",
    category: "Apparel",
    description: "Demonstration retail listing: Relaxed boxy-fit crew neck t-shirt knitted from 280gsm organic ring-spun cotton in muted botanical sage. Features multi-size variant selection for product detail validation.",
    details: [
      "280gsm combed organic cotton single jersey",
      "Garment-dyed muted botanical sage tone",
      "Twin-needle hem and ribbed collar",
      "Pre-shrunk demonstration garment specification"
    ],
    materialsAndComposition: "100% organic ring-spun cotton; reactive water-based garment dye. Non-ingestible apparel.",
    currency: "GBP",
    priceGbp: 36,
    salePriceGbp: null,
    images: [
      {
        id: "img-tee-1",
        url: "/src/assets/images/merch_botanical_tee_1796660644754.jpg",
        alt: "Folded heavyweight muted sage organic cotton t-shirt on a stone plinth",
        aspectRatio: "4:3",
        isPrimary: true
      }
    ],
    variants: [
      {
        id: "var-tee-s",
        sku: "SB-MERCH-TEE-004-S",
        label: "Small",
        optionName: "Size",
        optionValue: "S",
        priceGbp: 36,
        salePriceGbp: null,
        inventoryQuantity: 8,
        availability: "DEMO_ONLY"
      },
      {
        id: "var-tee-m",
        sku: "SB-MERCH-TEE-004-M",
        label: "Medium",
        optionName: "Size",
        optionValue: "M",
        priceGbp: 36,
        salePriceGbp: null,
        inventoryQuantity: 14,
        availability: "DEMO_ONLY"
      },
      {
        id: "var-tee-l",
        sku: "SB-MERCH-TEE-004-L",
        label: "Large",
        optionName: "Size",
        optionValue: "L",
        priceGbp: 36,
        salePriceGbp: null,
        inventoryQuantity: 10,
        availability: "DEMO_ONLY"
      }
    ],
    inventory: {
      totalQuantity: 32,
      lowStockThreshold: 6,
      trackInventory: true,
      availability: "DEMO_ONLY"
    },
    searchMetadata: {
      keywords: ["t-shirt", "tee", "apparel", "organic cotton", "sage", "clothing"],
      tags: ["Demo Merchandise", "Apparel"],
      materialSummary: "280gsm Organic Cotton Jersey",
      searchableText: "Atelier Heavyweight Organic Tee Apparel SB-MERCH-TEE-004 sage cotton shirt"
    },
    seoMetadata: {
      metaTitle: "Atelier Heavyweight Organic Tee (Demo) \u2014 Shroom Bros UK",
      metaDescription: "Demonstration apparel listing for Shroom Bros UK. Non-controlled organic cotton t-shirt.",
      canonicalSlug: "atelier-heavyweight-organic-tee",
      noIndex: true
    },
    isDemo: true,
    featured: false,
    publicComplianceNotice: "Non-controlled lifestyle merchandise \xB7 Demonstration listing only."
  },
  {
    id: "demo-merch-005",
    slug: "kraft-linen-archival-gift-wrap-set",
    sku: "SB-MERCH-GIFT-005",
    name: "Kraft & Linen Gift Presentation Set",
    subtitle: "Recycled presentation box, linen twine & paper swatches (Demo Item)",
    category: "Gifting",
    description: "Demonstration retail listing: Plastic-free kraft presentation box bundled with natural flax twine and deckled cotton gift tags, demonstrating packaging and gifting category taxonomy.",
    details: [
      "100% recycled rigid kraft presentation carton",
      "15 metres unbleached natural flax twine",
      "6 deckled-edge botanical cotton paper gift tags",
      "Plastic-free recyclable studio assembly"
    ],
    materialsAndComposition: "Recycled kraft paperboard, natural flax twine, cotton rag paper tags. Non-ingestible packaging merchandise.",
    currency: "GBP",
    priceGbp: 14,
    salePriceGbp: null,
    images: [
      {
        id: "img-gift-1",
        url: "/src/assets/images/editorial_studio_craft_1796660645131.jpg",
        alt: "Recycled kraft gift boxes, natural linen twine spools, and cotton paper swatches on oak workbench",
        aspectRatio: "4:3",
        isPrimary: true
      }
    ],
    variants: [
      {
        id: "var-gift-std",
        sku: "SB-MERCH-GIFT-005-STD",
        label: "Standard Set",
        optionName: "Edition",
        optionValue: "Standard Set",
        priceGbp: 14,
        salePriceGbp: null,
        inventoryQuantity: 22,
        availability: "DEMO_ONLY"
      }
    ],
    inventory: {
      totalQuantity: 22,
      lowStockThreshold: 5,
      trackInventory: true,
      availability: "DEMO_ONLY"
    },
    searchMetadata: {
      keywords: ["gift", "box", "kraft", "twine", "wrapping", "packaging"],
      tags: ["Demo Merchandise", "Gifting"],
      materialSummary: "Recycled Kraft & Flax Twine",
      searchableText: "Kraft Linen Gift Presentation Set Gifting SB-MERCH-GIFT-005 box twine tags"
    },
    seoMetadata: {
      metaTitle: "Kraft & Linen Gift Presentation Set (Demo) \u2014 Shroom Bros UK",
      metaDescription: "Demonstration gifting merchandise listing for Shroom Bros UK.",
      canonicalSlug: "kraft-linen-archival-gift-wrap-set",
      noIndex: true
    },
    isDemo: true,
    featured: false,
    publicComplianceNotice: "Non-controlled lifestyle merchandise \xB7 Demonstration listing only."
  }
];

// src/acquisition/supplierParser.ts
import { parse as parseCsv } from "csv-parse/sync";
import ExcelJS from "exceljs";
import { XMLParser } from "fast-xml-parser";
var MAX_SUPPLIER_FILE_BYTES = 5 * 1024 * 1024;
var MAX_SUPPLIER_SOURCE_ROWS = 5e3;
var TARGET_ACQUISITION_FIELDS = [
  "productName",
  "brand",
  "productType",
  "parentProductRef",
  "proposedSlug",
  "proposedSku",
  "supplierProductRef",
  "originalSourceRef",
  "sourceUrl",
  "primaryCategory",
  "subcategory",
  "additionalCategories",
  "tags",
  "collections",
  "authorisedSourceDescription",
  "originalFactualInfo",
  "storefrontDescription",
  "shortDescription",
  "fullDescription",
  "keyFeatures",
  "ingredientsAndComposition",
  "usageOrCareInstructions",
  "warnings",
  "storageInfo",
  "additionalNotes",
  "variantName",
  "variantSku",
  "variantExternalId",
  "variantSupplierRef",
  "variantOptionName",
  "variantOptionValue",
  "variantPriceGbp",
  "variantStockQty",
  "variantStockStatus",
  "variantWeightGrams",
  "variantDimensions",
  "variantImageRef",
  "sourcePrice",
  "sourceCurrency",
  "originalPrice",
  "discountedPrice",
  "proposedGbpPrice",
  "imageUrl",
  "imageReference",
  "imageRole",
  "imageAltText",
  "usageRightsStatus",
  "rightsEvidence",
  "supplierName",
  "supplierWebsite",
  "supplierContactRef",
  "supportingDocumentation",
  "sourceVerificationStatus",
  "seoTitle",
  "metaDescription",
  "canonicalUrl",
  "legalEligibilityDossierRef"
];
var FIELD_SYNONYMS = {
  productName: ["product_name", "productname", "title", "name", "item_name", "product_title"],
  brand: ["brand", "manufacturer", "maker", "label"],
  productType: ["product_type", "producttype", "type", "merchandise_type"],
  parentProductRef: ["parent_product_ref", "parent_ref", "parent_id", "parent_sku", "handle", "group_id", "product_group"],
  proposedSlug: ["proposed_slug", "slug", "url_slug", "handle"],
  proposedSku: ["proposed_sku", "sku", "parent_sku", "master_sku", "product_sku", "item_sku"],
  supplierProductRef: ["supplier_product_ref", "supplier_ref", "vendor_sku", "mpn", "supplier_code"],
  originalSourceRef: ["original_source_ref", "source_ref", "external_id", "source_id", "feed_id", "id"],
  sourceUrl: ["source_url", "product_url", "url", "link"],
  primaryCategory: ["primary_category", "category", "main_category", "department"],
  subcategory: ["subcategory", "sub_category", "child_category", "category_2"],
  additionalCategories: ["additional_categories", "extra_categories", "other_categories"],
  tags: ["tags", "keywords", "product_tags"],
  collections: ["collections", "collection"],
  authorisedSourceDescription: ["authorised_source_description", "source_description", "supplier_description", "description", "body_html", "long_description"],
  originalFactualInfo: ["original_factual_info", "factual_info", "fact_sheet", "specs_summary"],
  storefrontDescription: ["storefront_description", "retail_description", "uk_description"],
  shortDescription: ["short_description", "subtitle", "summary", "excerpt"],
  fullDescription: ["full_description", "detailed_description"],
  keyFeatures: ["key_features", "features", "bullet_points", "highlights"],
  ingredientsAndComposition: ["ingredients_and_composition", "ingredients", "composition", "materials", "materials_and_composition"],
  usageOrCareInstructions: ["usage_or_care_instructions", "usage_instructions", "care_instructions", "directions"],
  warnings: ["warnings", "safety_warnings", "caution"],
  storageInfo: ["storage_info", "storage", "storage_instructions"],
  additionalNotes: ["additional_notes", "notes", "compliance_notes"],
  variantName: ["variant_name", "option_label", "variant_title", "variant"],
  variantSku: ["variant_sku", "child_sku", "option_sku"],
  variantExternalId: ["variant_external_id", "variant_id"],
  variantSupplierRef: ["variant_supplier_ref", "variant_vendor_ref"],
  variantOptionName: ["variant_option_name", "option_name", "option1_name", "attribute_name"],
  variantOptionValue: ["variant_option_value", "option_value", "option1_value", "option_values", "size", "colour", "color"],
  variantPriceGbp: ["variant_price_gbp", "variant_price", "option_price"],
  variantStockQty: ["variant_stock_qty", "inventory_quantity", "stock_qty", "quantity", "qty", "stock"],
  variantStockStatus: ["variant_stock_status", "stock_status", "availability"],
  variantWeightGrams: ["variant_weight_grams", "weight_grams", "weight_g", "weight"],
  variantDimensions: ["variant_dimensions", "dimensions", "size_dimensions"],
  variantImageRef: ["variant_image_ref", "variant_image", "variant_img"],
  sourcePrice: ["source_price", "price", "unit_price", "wholesale_price", "retail_price", "cost_price"],
  sourceCurrency: ["source_currency", "currency", "curr"],
  originalPrice: ["original_price", "rrp", "compare_at_price", "msrp"],
  discountedPrice: ["discounted_price", "sale_price", "promo_price"],
  proposedGbpPrice: ["proposed_gbp_price", "price_gbp", "gbp_price", "uk_price_gbp"],
  imageUrl: ["image_url", "image", "image_src", "photo_url", "main_image"],
  imageReference: ["image_reference", "image_ref", "image_id"],
  imageRole: ["image_role", "img_role"],
  imageAltText: ["image_alt_text", "alt_text", "image_alt"],
  usageRightsStatus: ["usage_rights_status", "image_rights_status", "rights_status"],
  rightsEvidence: ["rights_evidence", "licence_ref", "license_ref", "image_licence"],
  supplierName: ["supplier_name", "supplier", "vendor", "wholesaler"],
  supplierWebsite: ["supplier_website", "vendor_url", "supplier_url"],
  supplierContactRef: ["supplier_contact_ref", "supplier_email", "supplier_contact"],
  supportingDocumentation: ["supporting_documentation", "documentation", "agreement_ref", "compliance_docs"],
  sourceVerificationStatus: ["source_verification_status", "supplier_status"],
  seoTitle: ["seo_title", "meta_title", "page_title"],
  metaDescription: ["meta_description", "seo_description"],
  canonicalUrl: ["canonical_url"],
  legalEligibilityDossierRef: ["legal_eligibility_dossier_ref", "legal_dossier", "dossier_ref", "novel_food_ref"]
};
function normalizeHeaderToken(header) {
  return header.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}
function detectFormatFromFileName(fileName, explicitFormat) {
  const upper = (explicitFormat ?? "").trim().toUpperCase();
  if (upper === "CSV" || upper === "XLSX" || upper === "XML" || upper === "JSON") {
    return upper;
  }
  const ext = fileName.trim().toLowerCase().split(".").pop() ?? "";
  if (ext === "csv" || ext === "tsv") return "CSV";
  if (ext === "xlsx" || ext === "xlsm") return "XLSX";
  if (ext === "xml") return "XML";
  if (ext === "json") return "JSON";
  throw new Error(`Unsupported supplier feed extension ".${ext}". Supported formats: CSV, XLSX, XML, JSON.`);
}
function sanitizeCellValue(value) {
  if (value === null || value === void 0) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    const obj = value;
    if ("result" in obj && obj.result !== void 0) return sanitizeCellValue(obj.result);
    if ("text" in obj && typeof obj.text === "string") return obj.text.trim();
    if ("richText" in obj && Array.isArray(obj.richText)) {
      return obj.richText.map((part) => String(part.text ?? "")).join("").trim();
    }
    if ("hyperlink" in obj && typeof obj.hyperlink === "string") {
      return typeof obj.text === "string" && obj.text ? obj.text : obj.hyperlink;
    }
    return value;
  }
  if (typeof value === "string") return value.trim();
  return value;
}
function flattenXmlOrJsonEntry(item, prefix = "") {
  const out = {};
  for (const [rawKey, val] of Object.entries(item)) {
    const cleanKey = rawKey.startsWith("@_") ? rawKey.slice(2) : rawKey;
    const key = prefix ? `${prefix}.${cleanKey}` : cleanKey;
    if (cleanKey === "variants" || cleanKey === "images" || cleanKey === "specifications" || cleanKey === "attributes" || cleanKey === "optionValues") {
      out[cleanKey] = val;
      continue;
    }
    if (Array.isArray(val)) {
      if (val.every((el) => typeof el !== "object" || el === null)) {
        out[key] = val.map((el) => String(el)).join(" | ");
      } else {
        out[key] = val;
      }
    } else if (val && typeof val === "object" && !(val instanceof Date)) {
      const nested = flattenXmlOrJsonEntry(val, key);
      Object.assign(out, nested);
    } else {
      out[key] = sanitizeCellValue(val);
    }
  }
  return out;
}
function findObjectArrayInTree(node, depth = 0) {
  if (depth > 6 || !node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    const objs = node.filter((el) => Boolean(el && typeof el === "object" && !Array.isArray(el)));
    if (objs.length > 0) return objs;
    return null;
  }
  const obj = node;
  const preferredKeys = ["products", "product", "items", "item", "records", "record", "entries", "entry", "rows", "catalogue", "catalog"];
  for (const k of preferredKeys) {
    if (k in obj) {
      const candidate = obj[k];
      if (Array.isArray(candidate)) {
        const objs = candidate.filter((el) => Boolean(el && typeof el === "object"));
        if (objs.length > 0) return objs;
      }
      if (candidate && typeof candidate === "object") {
        if ("product" in candidate) {
          const inner = candidate.product;
          if (Array.isArray(inner)) return inner;
          if (inner && typeof inner === "object") return [inner];
        }
        if ("item" in candidate) {
          const inner = candidate.item;
          if (Array.isArray(inner)) return inner;
          if (inner && typeof inner === "object") return [inner];
        }
        const deep = findObjectArrayInTree(candidate, depth + 1);
        if (deep) return deep;
      }
    }
  }
  for (const val of Object.values(obj)) {
    const deep = findObjectArrayInTree(val, depth + 1);
    if (deep) return deep;
  }
  return null;
}
async function parseSupplierFileToRows(params) {
  if (!Buffer.isBuffer(params.buffer) || params.buffer.byteLength === 0) {
    throw new Error("Uploaded supplier feed is empty.");
  }
  if (params.buffer.byteLength > MAX_SUPPLIER_FILE_BYTES) {
    throw new Error(`Supplier feed exceeds ${MAX_SUPPLIER_FILE_BYTES / (1024 * 1024)} MB safety limit.`);
  }
  const format = detectFormatFromFileName(params.fileName, params.explicitFormat);
  let rows = [];
  if (format === "CSV") {
    const text2 = params.buffer.toString("utf8");
    const parsed = parseCsv(text2, {
      bom: true,
      columns: (headers) => headers.map((h) => String(h ?? "").trim()),
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true
    });
    rows = parsed.map((row) => {
      const clean = {};
      for (const [k, v] of Object.entries(row)) {
        if (!k) continue;
        clean[k.trim()] = sanitizeCellValue(v);
      }
      return clean;
    });
  } else if (format === "XLSX") {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(params.buffer);
    const worksheet = workbook.worksheets.find((ws) => ws.rowCount > 1) ?? workbook.worksheets[0];
    if (!worksheet) {
      throw new Error("XLSX workbook does not contain any readable worksheet.");
    }
    const headers = [];
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      headers[colNumber] = String(sanitizeCellValue(cell.value) ?? "").trim();
    });
    worksheet.eachRow({ includeEmpty: false }, (row, rowNum) => {
      if (rowNum === 1) return;
      const obj = {};
      let hasData = false;
      for (let c = 1; c < headers.length; c++) {
        const header = headers[c];
        if (!header) continue;
        const val = sanitizeCellValue(row.getCell(c).value);
        if (val !== "" && val !== null && val !== void 0) {
          hasData = true;
        }
        obj[header] = val;
      }
      if (hasData) rows.push(obj);
    });
  } else if (format === "XML") {
    const text2 = params.buffer.toString("utf8");
    if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(text2)) {
      throw new Error("Rejected XML payload: DOCTYPE and external ENTITY declarations are prohibited.");
    }
    const parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: "@_",
      processEntities: false,
      trimValues: true,
      parseTagValue: false,
      isArray: (name) => name === "product" || name === "item" || name === "record" || name === "variant" || name === "image"
    });
    const parsed = parser.parse(text2);
    const rawArr = findObjectArrayInTree(parsed);
    if (!rawArr || rawArr.length === 0) {
      throw new Error("XML feed does not contain any recognizable product/item element array.");
    }
    rows = rawArr.map((item) => flattenXmlOrJsonEntry(item));
  } else if (format === "JSON") {
    const text2 = params.buffer.toString("utf8");
    const parsed = JSON.parse(text2);
    const rawArr = findObjectArrayInTree(parsed);
    if (!rawArr || rawArr.length === 0) {
      throw new Error("JSON feed must contain an array of product records (or { products/items/records: [...] }).");
    }
    rows = rawArr.map((item) => flattenXmlOrJsonEntry(item));
  }
  if (rows.length > MAX_SUPPLIER_SOURCE_ROWS) {
    throw new Error(`Supplier feed contains ${rows.length} rows, exceeding ${MAX_SUPPLIER_SOURCE_ROWS} row limit.`);
  }
  return { format, rows };
}
function suggestColumnMapping(columns) {
  const mapping = {};
  const normalizedLookup = /* @__PURE__ */ new Map();
  for (const col of columns) {
    const norm = normalizeHeaderToken(col);
    if (!normalizedLookup.has(norm)) {
      normalizedLookup.set(norm, col);
    }
  }
  for (const field of TARGET_ACQUISITION_FIELDS) {
    const fieldNorm = normalizeHeaderToken(field);
    if (normalizedLookup.has(fieldNorm)) {
      mapping[field] = normalizedLookup.get(fieldNorm);
      continue;
    }
    const synonyms = FIELD_SYNONYMS[field];
    for (const syn of synonyms) {
      const matched = normalizedLookup.get(normalizeHeaderToken(syn));
      if (matched) {
        mapping[field] = matched;
        break;
      }
    }
  }
  return mapping;
}
async function inspectSupplierSource(params) {
  const { format, rows } = await parseSupplierFileToRows(params);
  const columnSet = /* @__PURE__ */ new Set();
  for (const row of rows.slice(0, 200)) {
    for (const key of Object.keys(row)) {
      columnSet.add(key);
    }
  }
  const detectedColumns = Array.from(columnSet);
  const suggestedMapping = suggestColumnMapping(detectedColumns);
  const mappedColSet = new Set(Object.values(suggestedMapping).filter(Boolean));
  const unmappedColumns = detectedColumns.filter((c) => !mappedColSet.has(c));
  return {
    format,
    fileName: params.fileName,
    totalSourceRows: rows.length,
    detectedColumns,
    sampleRows: rows.slice(0, 5),
    suggestedMapping,
    unmappedColumns,
    rows
  };
}
function readMappedString(row, colName) {
  if (!colName) return "";
  const val = row[colName];
  if (val === null || val === void 0) return "";
  if (Array.isArray(val)) return val.map((v) => String(v ?? "").trim()).filter(Boolean).join(" | ");
  if (typeof val === "object") return "";
  return String(val).trim();
}
function parseNullableMoney(rawVal) {
  if (rawVal === null || rawVal === void 0) return { value: null, malformed: false };
  const s = String(rawVal).trim();
  if (!s || /^(n\/?a|tbd|poa|null|none|-)$/i.test(s)) return { value: null, malformed: false };
  const cleaned = s.replace(/[£$€,\s]/g, "");
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return { value: null, malformed: true };
  return { value: Math.round(n * 100) / 100, malformed: false };
}
function parseNullableInt(rawVal) {
  if (rawVal === null || rawVal === void 0) return { value: null, malformed: false };
  const s = String(rawVal).trim();
  if (!s || /^(n\/?a|tbd|unverified|null|none|-)$/i.test(s)) return { value: null, malformed: false };
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return { value: null, malformed: true };
  return { value: Math.floor(n), malformed: false };
}
function splitMultiList(rawVal) {
  if (!rawVal) return [];
  const sep = rawVal.includes("|") ? "|" : rawVal.includes(";") ? ";" : ",";
  return Array.from(
    new Set(
      rawVal.split(sep).map((s) => s.trim()).filter(Boolean)
    )
  );
}
function parseOptionValues(optionName, optionValue) {
  if (!optionValue) return {};
  if (optionValue.includes(":")) {
    const out = {};
    for (const part of optionValue.split("|")) {
      const idx = part.indexOf(":");
      if (idx > 0) {
        const k = part.slice(0, idx).trim();
        const v = part.slice(idx + 1).trim();
        if (k && v) out[k] = v;
      }
    }
    if (Object.keys(out).length > 0) return out;
  }
  return { [optionName || "Option"]: optionValue };
}
function parseImageRights(raw) {
  const upper = raw.trim().toUpperCase();
  if (upper === "LICENSED" || upper === "OWNER_CREATED" || upper === "SUPPLIER_AUTHORISED" || upper === "REQUIRES_VERIFICATION" || upper === "PROHIBITED_UNLICENSED") {
    return upper;
  }
  return "REQUIRES_VERIFICATION";
}
function parseSupplierStatus(raw) {
  const upper = raw.trim().toUpperCase();
  if (upper === "VERIFIED" || upper === "PENDING_VERIFICATION" || upper === "UNVERIFIED" || upper === "REJECTED") {
    return upper;
  }
  return void 0;
}
function extractNestedVariants(rawVariants) {
  const container = Array.isArray(rawVariants) ? rawVariants : rawVariants && typeof rawVariants === "object" && "variant" in rawVariants ? Array.isArray(rawVariants.variant) ? rawVariants.variant : [rawVariants.variant] : null;
  if (!Array.isArray(container)) return [];
  return container.filter((v) => Boolean(v && typeof v === "object")).map((v) => {
    const price = parseNullableMoney(v.priceGbp ?? v.price_gbp ?? v.price);
    const qty = parseNullableInt(v.inventoryQuantity ?? v.inventory_quantity ?? v.qty ?? v.stock);
    const weight = parseNullableInt(v.weightGrams ?? v.weight_grams ?? v.weight);
    const optionValues = v.optionValues && typeof v.optionValues === "object" && !Array.isArray(v.optionValues) ? Object.fromEntries(
      Object.entries(v.optionValues).map(([k, val]) => [
        k,
        String(val ?? "")
      ])
    ) : parseOptionValues(String(v.optionName ?? "Option"), String(v.optionValue ?? v.variantName ?? "Standard"));
    return {
      variantExternalId: String(v.variantExternalId ?? v.variant_external_id ?? v.id ?? "").trim(),
      variantName: String(v.variantName ?? v.variant_name ?? v.label ?? v.name ?? "").trim(),
      optionValues,
      sku: String(v.sku ?? "").trim().toUpperCase(),
      supplierReference: String(v.supplierReference ?? v.supplier_reference ?? "").trim(),
      priceGbp: price.value,
      sourceCurrency: String(v.sourceCurrency ?? v.source_currency ?? "").trim().toUpperCase(),
      stockStatus: String(v.stockStatus ?? v.stock_status ?? "").trim().toUpperCase() || void 0,
      inventoryQuantity: qty.value,
      variantImageRef: String(v.variantImageRef ?? v.variant_image_ref ?? "").trim(),
      weightGrams: weight.value,
      dimensions: String(v.dimensions ?? "").trim(),
      active: v.active === false || String(v.active).toLowerCase() === "false" ? false : true,
      rawSourceMetadata: v
    };
  }).filter((v) => Boolean(v.variantName && v.sku));
}
function extractNestedImages(rawImages, defaultSourceName) {
  const container = Array.isArray(rawImages) ? rawImages : rawImages && typeof rawImages === "object" && "image" in rawImages ? Array.isArray(rawImages.image) ? rawImages.image : [rawImages.image] : null;
  if (!Array.isArray(container)) return [];
  return container.filter((i) => Boolean(i && typeof i === "object")).map((img, idx) => ({
    imageReference: String(img.imageReference ?? img.image_reference ?? `IMG-SRC-${idx + 1}`).trim(),
    imageUrl: String(img.imageUrl ?? img.image_url ?? img.url ?? "").trim(),
    imageRole: String(img.imageRole ?? img.image_role ?? (idx === 0 ? "HERO" : "GALLERY")).trim().toUpperCase(),
    displayOrder: idx,
    altText: String(img.altText ?? img.alt_text ?? "").trim(),
    source: String(img.source ?? defaultSourceName).trim(),
    usageRightsStatus: parseImageRights(String(img.usageRightsStatus ?? img.usage_rights_status ?? "")),
    rightsEvidence: String(img.rightsEvidence ?? img.rights_evidence ?? "").trim(),
    variantSkuRef: String(img.variantSkuRef ?? img.variant_sku_ref ?? "").trim().toUpperCase()
  })).filter((i) => Boolean(i.imageUrl || i.imageReference));
}
function mapSupplierRowsToRecords(params) {
  const { format, rows, mapping, sourceName, sourceUrl, defaultSupplierName } = params;
  const detectedCols = /* @__PURE__ */ new Set();
  for (const r of rows) {
    for (const k of Object.keys(r)) detectedCols.add(k);
  }
  const mappedColSet = new Set(Object.values(mapping).filter(Boolean));
  const structuralKeys = /* @__PURE__ */ new Set(["variants", "images", "specifications", "attributes", "optionValues"]);
  const unmappedColumns = Array.from(detectedCols).filter(
    (c) => !mappedColSet.has(c) && !structuralKeys.has(c)
  );
  const validationErrors = [];
  const groupedRecords = /* @__PURE__ */ new Map();
  const singleRecords = [];
  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 1;
    const row = rows[i];
    const productName = readMappedString(row, mapping.productName);
    const parentProductRef = readMappedString(row, mapping.parentProductRef);
    const proposedSku = readMappedString(row, mapping.proposedSku).toUpperCase();
    const originalSourceRef = readMappedString(row, mapping.originalSourceRef) || (proposedSku ? `FEED-${proposedSku}-R${rowNum}` : "");
    const primaryCategory = readMappedString(row, mapping.primaryCategory);
    const rowRawMeta = { sourceRowNumber: rowNum };
    for (const col of unmappedColumns) {
      const val = row[col];
      if (val !== void 0 && val !== "") {
        rowRawMeta[col] = val;
      }
    }
    const rowErrors = [];
    if (!productName) rowErrors.push("Missing mapped productName.");
    if (!originalSourceRef) rowErrors.push("Missing mapped originalSourceRef.");
    if (!proposedSku) rowErrors.push("Missing mapped proposedSku.");
    if (!primaryCategory) rowErrors.push("Missing mapped primaryCategory.");
    const parsedSourcePrice = parseNullableMoney(row[mapping.sourcePrice ?? ""]);
    const parsedProposedGbp = parseNullableMoney(row[mapping.proposedGbpPrice ?? ""]);
    const parsedOrigPrice = parseNullableMoney(row[mapping.originalPrice ?? ""]);
    const parsedDiscPrice = parseNullableMoney(row[mapping.discountedPrice ?? ""]);
    const parsedVariantPrice = parseNullableMoney(row[mapping.variantPriceGbp ?? ""]);
    const parsedVariantQty = parseNullableInt(row[mapping.variantStockQty ?? ""]);
    const parsedWeight = parseNullableInt(row[mapping.variantWeightGrams ?? ""]);
    if (parsedSourcePrice.malformed) rowErrors.push(`Malformed sourcePrice on row ${rowNum}.`);
    if (parsedProposedGbp.malformed) rowErrors.push(`Malformed proposedGbpPrice on row ${rowNum}.`);
    if (parsedVariantPrice.malformed) rowErrors.push(`Malformed variantPriceGbp on row ${rowNum}.`);
    if (parsedVariantQty.malformed) rowErrors.push(`Malformed variantStockQty on row ${rowNum}.`);
    if (rowErrors.length > 0) {
      validationErrors.push({
        rowNumber: rowNum,
        sourceReference: originalSourceRef || `ROW-${rowNum}`,
        sku: proposedSku || void 0,
        error: rowErrors.join(" ")
      });
      continue;
    }
    const sourceCurrency = readMappedString(row, mapping.sourceCurrency).toUpperCase();
    const variantSku = readMappedString(row, mapping.variantSku).toUpperCase();
    const variantName = readMappedString(row, mapping.variantName);
    const optionName = readMappedString(row, mapping.variantOptionName);
    const optionValue = readMappedString(row, mapping.variantOptionValue);
    const rowVariants = extractNestedVariants(row.variants);
    if (variantSku || variantName) {
      const vSku = variantSku || proposedSku;
      const vPriceGbp = parsedVariantPrice.value !== null ? parsedVariantPrice.value : sourceCurrency === "GBP" ? parsedProposedGbp.value ?? parsedSourcePrice.value : null;
      rowVariants.push({
        variantExternalId: readMappedString(row, mapping.variantExternalId),
        variantName: variantName || optionValue || "Standard",
        optionValues: parseOptionValues(optionName, optionValue || variantName),
        sku: vSku,
        supplierReference: readMappedString(row, mapping.variantSupplierRef),
        priceGbp: vPriceGbp,
        sourceCurrency,
        stockStatus: readMappedString(row, mapping.variantStockStatus).toUpperCase() || (parsedVariantQty.value !== null ? parsedVariantQty.value > 0 ? "IN_STOCK" : "OUT_OF_STOCK" : "UNVERIFIED"),
        inventoryQuantity: parsedVariantQty.value,
        variantImageRef: readMappedString(row, mapping.variantImageRef),
        weightGrams: parsedWeight.value,
        dimensions: readMappedString(row, mapping.variantDimensions),
        active: true,
        rawSourceMetadata: rowRawMeta
      });
    }
    const rowImages = extractNestedImages(row.images, sourceName);
    const imgUrlRaw = readMappedString(row, mapping.imageUrl);
    const imgRefRaw = readMappedString(row, mapping.imageReference);
    if (imgUrlRaw) {
      const urls = splitMultiList(imgUrlRaw);
      urls.forEach((u, idx) => {
        rowImages.push({
          imageReference: imgRefRaw ? urls.length > 1 ? `${imgRefRaw}-${idx + 1}` : imgRefRaw : `IMG-${proposedSku}-${idx + 1}`,
          imageUrl: u,
          imageRole: readMappedString(row, mapping.imageRole).toUpperCase() || (idx === 0 ? "HERO" : "GALLERY"),
          displayOrder: rowImages.length,
          altText: readMappedString(row, mapping.imageAltText) || productName,
          source: sourceName,
          usageRightsStatus: parseImageRights(readMappedString(row, mapping.usageRightsStatus)),
          rightsEvidence: readMappedString(row, mapping.rightsEvidence),
          variantSkuRef: variantSku || ""
        });
      });
    }
    const buildRecord = () => ({
      productName,
      brand: readMappedString(row, mapping.brand),
      productType: readMappedString(row, mapping.productType) || primaryCategory,
      parentProductRef,
      proposedSlug: readMappedString(row, mapping.proposedSlug),
      proposedSku,
      supplierProductRef: readMappedString(row, mapping.supplierProductRef),
      originalSourceRef,
      sourceUrl: readMappedString(row, mapping.sourceUrl) || sourceUrl || "",
      sourceName,
      primaryCategory,
      subcategory: readMappedString(row, mapping.subcategory),
      additionalCategories: splitMultiList(readMappedString(row, mapping.additionalCategories)),
      tags: splitMultiList(readMappedString(row, mapping.tags)),
      collections: splitMultiList(readMappedString(row, mapping.collections)),
      attributes: row.attributes && typeof row.attributes === "object" && !Array.isArray(row.attributes) ? row.attributes : {},
      authorisedSourceDescription: readMappedString(row, mapping.authorisedSourceDescription),
      originalFactualInfo: readMappedString(row, mapping.originalFactualInfo),
      storefrontDescription: readMappedString(row, mapping.storefrontDescription),
      shortDescription: readMappedString(row, mapping.shortDescription),
      fullDescription: readMappedString(row, mapping.fullDescription),
      keyFeatures: splitMultiList(readMappedString(row, mapping.keyFeatures)),
      specifications: row.specifications && typeof row.specifications === "object" && !Array.isArray(row.specifications) ? row.specifications : {},
      ingredientsAndComposition: readMappedString(row, mapping.ingredientsAndComposition),
      usageOrCareInstructions: readMappedString(row, mapping.usageOrCareInstructions),
      warnings: readMappedString(row, mapping.warnings),
      storageInfo: readMappedString(row, mapping.storageInfo),
      additionalNotes: readMappedString(row, mapping.additionalNotes),
      variants: rowVariants,
      sourcePrice: parsedSourcePrice.value,
      sourceCurrency,
      originalPrice: parsedOrigPrice.value,
      discountedPrice: parsedDiscPrice.value,
      proposedGbpPrice: parsedProposedGbp.value !== null ? parsedProposedGbp.value : sourceCurrency === "GBP" ? parsedSourcePrice.value : null,
      images: rowImages,
      supplierName: readMappedString(row, mapping.supplierName) || defaultSupplierName || "",
      supplierWebsite: readMappedString(row, mapping.supplierWebsite),
      supplierContactRef: readMappedString(row, mapping.supplierContactRef),
      supportingDocumentation: readMappedString(row, mapping.supportingDocumentation),
      sourceVerificationStatus: parseSupplierStatus(
        readMappedString(row, mapping.sourceVerificationStatus)
      ),
      seoTitle: readMappedString(row, mapping.seoTitle),
      metaDescription: readMappedString(row, mapping.metaDescription),
      canonicalUrl: readMappedString(row, mapping.canonicalUrl),
      legalEligibilityDossierRef: readMappedString(row, mapping.legalEligibilityDossierRef),
      isFixture: false,
      rawSourceMetadata: {
        ...rowRawMeta,
        sourceFormat: format
      }
    });
    if (parentProductRef) {
      const existingParent = groupedRecords.get(parentProductRef);
      if (existingParent) {
        existingParent.variants = [...existingParent.variants ?? [], ...rowVariants];
        for (const img of rowImages) {
          if (!existingParent.images?.some((e) => e.imageUrl === img.imageUrl && e.variantSkuRef === img.variantSkuRef)) {
            existingParent.images = [...existingParent.images ?? [], img];
          }
        }
        const prevMeta = existingParent.rawSourceMetadata ?? {};
        const prevRows = Array.isArray(prevMeta.childSourceRows) ? prevMeta.childSourceRows : [];
        existingParent.rawSourceMetadata = {
          ...prevMeta,
          childSourceRows: [...prevRows, rowRawMeta]
        };
      } else {
        groupedRecords.set(parentProductRef, buildRecord());
      }
    } else {
      singleRecords.push(buildRecord());
    }
  }
  const mappedRecords = [...Array.from(groupedRecords.values()), ...singleRecords];
  const variantsCount = mappedRecords.reduce((acc, rec) => acc + (rec.variants?.length ?? 0), 0);
  const imagesCount = mappedRecords.reduce((acc, rec) => acc + (rec.images?.length ?? 0), 0);
  const categorySet = new Set(mappedRecords.map((r) => r.primaryCategory).filter(Boolean));
  return {
    format,
    sourceRowsCount: rows.length,
    mappedRecords,
    parentProductsCount: mappedRecords.length,
    variantsCount,
    imagesCount,
    categoriesCount: categorySet.size,
    validationErrors,
    unmappedColumns,
    appliedMapping: mapping
  };
}

// src/server/validation.ts
var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var VALID_CATEGORIES = /* @__PURE__ */ new Set([
  "Carry Goods",
  "Homeware",
  "Stationery",
  "Apparel",
  "Gifting",
  "Art & Prints"
]);
var VALID_WORKFLOW_STATES = /* @__PURE__ */ new Set([
  "PENDING_REVIEW",
  "UNDER_REVIEW",
  "APPROVED",
  "PUBLISHED",
  "REJECTED",
  "SUSPENDED",
  "NEEDS_MORE_INFORMATION"
]);
function validateNewsletterPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const rawEmail = body.email;
  if (typeof rawEmail !== "string") {
    return { valid: false, errors: ["Email address is required."] };
  }
  const email = rawEmail.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    return { valid: false, errors: ["Please enter a valid UK or international email address."] };
  }
  return { valid: true, errors: [], data: { email } };
}
var ALLOWED_TOPICS = /* @__PURE__ */ new Set([
  "Order & Tracking Support",
  "Merchandise & Sizing",
  "Minimum Order & Payment Enquiry",
  "Compliance & Governance",
  "General Storefront Inquiry",
  "Press & Partnerships"
]);
function validateContactPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const record = body;
  const errors = [];
  const name = typeof record.name === "string" ? record.name.trim() : "";
  const email = typeof record.email === "string" ? record.email.trim().toLowerCase() : "";
  const topic = typeof record.topic === "string" ? record.topic.trim() : "";
  const message = typeof record.message === "string" ? record.message.trim() : "";
  if (name.length < 2 || name.length > 100) {
    errors.push("Full name must be between 2 and 100 characters.");
  }
  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    errors.push("Please provide a valid email address.");
  }
  if (!ALLOWED_TOPICS.has(topic)) {
    errors.push("Please select a valid inquiry topic.");
  }
  if (message.length < 10 || message.length > 2e3) {
    errors.push("Message must be between 10 and 2000 characters.");
  }
  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return {
    valid: true,
    errors: [],
    data: { name, email, topic, message }
  };
}
function validateGovernanceTransitionPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const record = body;
  const targetState = record.targetState;
  const reason = typeof record.reason === "string" ? record.reason.trim() : "";
  const errors = [];
  if (typeof targetState !== "string" || !VALID_WORKFLOW_STATES.has(targetState)) {
    errors.push("A valid target governance workflow state is required.");
  }
  if (reason.length < 8 || reason.length > 500) {
    errors.push("Audit reason must be between 8 and 500 characters.");
  }
  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return {
    valid: true,
    errors: [],
    data: { targetState, reason }
  };
}
function sanitizeSearchQuery(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, 80).toLowerCase();
}
function sanitizeCategoryQuery(raw) {
  if (raw === void 0) return null;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed === "All") return "All";
  if (VALID_CATEGORIES.has(trimmed)) {
    return trimmed;
  }
  return null;
}
function sanitizePaginationQuery(rawPage, rawLimit) {
  const parsedPage = typeof rawPage === "string" ? Number(rawPage) : 1;
  const parsedLimit = typeof rawLimit === "string" ? Number(rawLimit) : 24;
  return {
    page: Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1,
    limit: Number.isFinite(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 50 ? Math.floor(parsedLimit) : 24
  };
}
var ASSIGNABLE_ROLES = /* @__PURE__ */ new Set([
  "OWNER_ADMIN",
  "COMPLIANCE_REVIEWER",
  "CATALOGUE_MANAGER",
  "CUSTOMER"
]);
function validateStaffRoleAssignmentPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const record = body;
  const targetEmail = typeof record.email === "string" ? record.email.trim().toLowerCase() : "";
  const role = typeof record.role === "string" ? record.role.trim() : "";
  const active = typeof record.active === "boolean" ? record.active : true;
  const errors = [];
  if (targetEmail.length > 254 || !EMAIL_REGEX.test(targetEmail)) {
    errors.push("A valid staff user email address is required.");
  }
  if (!ASSIGNABLE_ROLES.has(role)) {
    errors.push("A valid RBAC role identifier is required.");
  }
  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return {
    valid: true,
    errors: [],
    data: {
      targetEmail,
      role,
      active
    }
  };
}
function validateMaterialEditPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const record = body;
  const reason = typeof record.reason === "string" ? record.reason.trim() : "";
  const errors = [];
  const updates = {};
  if (typeof record.name === "string" && record.name.trim().length > 0) {
    updates.name = record.name.trim();
  }
  if (typeof record.sku === "string" && record.sku.trim().length > 0) {
    updates.sku = record.sku.trim().toUpperCase();
  }
  if (typeof record.category === "string") {
    if (!VALID_CATEGORIES.has(record.category)) {
      errors.push("Invalid product category.");
    } else {
      updates.category = record.category;
    }
  }
  if (typeof record.description === "string" && record.description.trim().length > 0) {
    updates.description = record.description.trim();
  }
  if (typeof record.materialsAndComposition === "string" && record.materialsAndComposition.trim().length > 0) {
    updates.materialsAndComposition = record.materialsAndComposition.trim();
  }
  if (Object.keys(updates).length === 0) {
    errors.push("At least one product compliance field update is required.");
  }
  if (reason.length < 8 || reason.length > 500) {
    errors.push("Substantive audit reason (8\u2013500 characters) is required.");
  }
  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return { valid: true, errors: [], data: { updates, reason } };
}
var SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
var SKU_REGEX = /^[A-Z0-9-]{4,36}$/;
function isSafeImagePath(url) {
  const clean = url.trim();
  if (!clean) return false;
  if (clean.startsWith("/")) return true;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}
var VALID_AVAILABILITY = /* @__PURE__ */ new Set(["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK", "DEMO_ONLY"]);
function validateAdminProductPayload(body, requireReason = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const errors = [];
  const name = typeof r.name === "string" ? r.name.trim() : "";
  const slug = typeof r.slug === "string" ? r.slug.trim().toLowerCase() : "";
  const sku = typeof r.sku === "string" ? r.sku.trim().toUpperCase() : "";
  const categoryId = typeof r.categoryId === "string" ? r.categoryId.trim() : "";
  const subtitle = typeof r.subtitle === "string" ? r.subtitle.trim() : "";
  const description = typeof r.description === "string" ? r.description.trim() : "";
  const materialsAndComposition = typeof r.materialsAndComposition === "string" ? r.materialsAndComposition.trim() : "";
  const enquiryOnly = Boolean(r.enquiryOnly) || r.priceGbp === null || r.priceGbp === void 0 || r.priceGbp === "";
  const priceGbp = enquiryOnly ? null : Number(r.priceGbp);
  const salePriceGbp = enquiryOnly || r.salePriceGbp === null || r.salePriceGbp === void 0 || r.salePriceGbp === "" ? null : Number(r.salePriceGbp);
  const publishNow = Boolean(r.publishNow);
  const seoTitle = typeof r.seoTitle === "string" ? r.seoTitle.trim() : "";
  const seoDescription = typeof r.seoDescription === "string" ? r.seoDescription.trim() : "";
  const featured = Boolean(r.featured);
  const reason = typeof r.reason === "string" ? r.reason.trim() : void 0;
  if (name.length < 3 || name.length > 140) errors.push("Product name must be 3\u2013140 characters.");
  if (!SLUG_REGEX.test(slug) || slug.length > 120) {
    errors.push("Slug must use lowercase letters, numbers, and hyphens only.");
  }
  if (!SKU_REGEX.test(sku)) {
    errors.push("SKU must be 4\u201336 uppercase alphanumeric characters or hyphens.");
  }
  if (categoryId.length < 8) errors.push("Valid category ID is required.");
  if (subtitle.length < 3 || subtitle.length > 180) {
    errors.push("Short description must be 3\u2013180 characters.");
  }
  if (description.length < 15 || description.length > 2500) {
    errors.push("Full description must be 15\u20132500 characters.");
  }
  if (materialsAndComposition.length < 5 || materialsAndComposition.length > 600) {
    errors.push("Materials / ingredients composition must be 5\u2013600 characters.");
  }
  if (!enquiryOnly && (priceGbp === null || !Number.isFinite(priceGbp) || priceGbp <= 0 || priceGbp > 1e4)) {
    errors.push("Price in GBP must be greater than 0 and up to 10000 (or enable Price on Enquiry).");
  }
  if (salePriceGbp !== null && (priceGbp === null || !Number.isFinite(salePriceGbp) || salePriceGbp < 0 || salePriceGbp >= priceGbp)) {
    errors.push("Sale price must be non-negative and lower than standard GBP price.");
  }
  if (seoTitle.length > 120) errors.push("SEO title cannot exceed 120 characters.");
  if (seoDescription.length > 320) errors.push("SEO description cannot exceed 320 characters.");
  if (requireReason && (!reason || reason.length < 5)) {
    errors.push("Please provide a brief edit reason (at least 5 characters).");
  }
  const rawImages = Array.isArray(r.images) ? r.images : [];
  const images = rawImages.filter((item) => Boolean(item && typeof item === "object")).map((img, idx) => ({
    url: typeof img.url === "string" ? img.url.trim() : "",
    alt: typeof img.alt === "string" ? img.alt.trim() : name,
    isPrimary: typeof img.isPrimary === "boolean" ? img.isPrimary : idx === 0
  })).filter((img) => isSafeImagePath(img.url));
  const rawVariants = Array.isArray(r.variants) ? r.variants : [];
  const variants = rawVariants.filter((item) => Boolean(item && typeof item === "object")).map((v) => {
    const vPriceNull = v.priceGbp === null || v.priceGbp === "" || v.priceGbp === void 0;
    const parsedVarPrice = vPriceNull ? priceGbp : Number.isFinite(Number(v.priceGbp)) && Number(v.priceGbp) > 0 ? Math.round(Number(v.priceGbp) * 100) / 100 : priceGbp;
    return {
      id: typeof v.id === "string" && v.id.trim().length > 0 ? v.id.trim() : void 0,
      sku: typeof v.sku === "string" ? v.sku.trim().toUpperCase() : "",
      label: typeof v.label === "string" && v.label.trim() ? v.label.trim() : "Standard",
      optionName: typeof v.optionName === "string" && v.optionName.trim() ? v.optionName.trim() : "Edition",
      optionValue: typeof v.optionValue === "string" && v.optionValue.trim() ? v.optionValue.trim() : "Standard",
      priceGbp: parsedVarPrice,
      salePriceGbp: parsedVarPrice === null || v.salePriceGbp === null || v.salePriceGbp === void 0 || v.salePriceGbp === "" ? salePriceGbp : Math.round(Number(v.salePriceGbp) * 100) / 100,
      quantity: Math.max(0, Math.floor(Number(v.quantity) || 0)),
      lowStockThreshold: Math.max(0, Math.floor(Number(v.lowStockThreshold ?? 5) || 5)),
      availability: VALID_AVAILABILITY.has(String(v.availability)) ? String(v.availability) : "OUT_OF_STOCK"
    };
  });
  if (!Array.isArray(r.variants)) {
    variants.push({
      id: void 0,
      sku: `${sku}-STD`,
      label: "Standard",
      optionName: "Edition",
      optionValue: "Standard",
      priceGbp: priceGbp !== null ? Math.round(priceGbp * 100) / 100 : null,
      salePriceGbp: salePriceGbp !== null ? Math.round(salePriceGbp * 100) / 100 : null,
      quantity: Math.max(0, Math.floor(Number(r.stockQuantity ?? 0) || 0)),
      lowStockThreshold: Math.max(0, Math.floor(Number(r.lowStockThreshold ?? 5) || 5)),
      availability: VALID_AVAILABILITY.has(String(r.availability)) ? String(r.availability) : "OUT_OF_STOCK"
    });
  } else {
    const seenSkus = /* @__PURE__ */ new Set();
    for (const v of variants) {
      if (!SKU_REGEX.test(v.sku)) {
        errors.push(`Variant SKU "${v.sku || "(empty)"}" must be 4\u201336 uppercase characters or hyphens.`);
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
      reason
    }
  };
}
function validateProductStatusTogglePayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  if (typeof r.active !== "boolean") {
    return { valid: false, errors: ['Boolean "active" flag is required.'] };
  }
  const reason = typeof r.reason === "string" && r.reason.trim().length >= 3 ? r.reason.trim().slice(0, 300) : r.active ? "Activated product visibility on storefront." : "Deactivated product visibility from storefront.";
  return { valid: true, errors: [], data: { active: r.active, reason } };
}
function validateAdminCategoryPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const errors = [];
  const name = typeof r.name === "string" ? r.name.trim() : "";
  const slug = typeof r.slug === "string" ? r.slug.trim().toLowerCase() : "";
  const description = typeof r.description === "string" ? r.description.trim() : "";
  const sortOrder = Math.max(0, Math.floor(Number(r.sortOrder ?? 0) || 0));
  const active = typeof r.active === "boolean" ? r.active : true;
  if (name.length < 2 || name.length > 80) errors.push("Category name must be 2\u201380 characters.");
  if (!SLUG_REGEX.test(slug) || slug.length > 80) {
    errors.push("Category slug must use lowercase letters, numbers, and hyphens only.");
  }
  if (description.length > 400) errors.push("Category description cannot exceed 400 characters.");
  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, errors: [], data: { name, slug, description, sortOrder, active } };
}
function validateInventoryAdjustmentPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const errors = [];
  const quantityDelta = Number(r.quantityDelta);
  const reason = typeof r.reason === "string" ? r.reason.trim() : "";
  const lowStockThreshold = r.lowStockThreshold !== void 0 ? Math.floor(Number(r.lowStockThreshold)) : void 0;
  const availability = typeof r.availability === "string" && VALID_AVAILABILITY.has(r.availability) ? r.availability : void 0;
  if (!Number.isInteger(quantityDelta) || Math.abs(quantityDelta) > 1e5) {
    errors.push("Quantity adjustment delta must be a valid integer.");
  }
  if (lowStockThreshold !== void 0 && (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > 1e4)) {
    errors.push("Low-stock threshold must be a non-negative integer.");
  }
  if (reason.length < 5 || reason.length > 400) {
    errors.push("Adjustment reason must be between 5 and 400 characters.");
  }
  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: { quantityDelta, lowStockThreshold, availability, reason }
  };
}
function validateStagingUpdatePayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const errors = [];
  const productName = typeof r.productName === "string" ? r.productName.trim() : "";
  const proposedSku = typeof r.proposedSku === "string" ? r.proposedSku.trim().toUpperCase() : "";
  const ingredientsAndComposition = typeof r.ingredientsAndComposition === "string" ? r.ingredientsAndComposition.trim() : "";
  const categoryName = typeof r.categoryName === "string" ? r.categoryName.trim() : "";
  const productDescription = typeof r.productDescription === "string" ? r.productDescription.trim() : "";
  const retailPriceGbp = Number(r.retailPriceGbp);
  const supplierName = typeof r.supplierName === "string" ? r.supplierName.trim() : "";
  const sourceReference = typeof r.sourceReference === "string" ? r.sourceReference.trim() : "";
  const supportingDocumentation = typeof r.supportingDocumentation === "string" ? r.supportingDocumentation.trim() : "";
  if (productName.length < 3 || productName.length > 140) {
    errors.push("Product name must be 3\u2013140 characters.");
  }
  if (!SKU_REGEX.test(proposedSku)) {
    errors.push("Proposed SKU must be 4\u201336 uppercase characters or hyphens.");
  }
  if (ingredientsAndComposition.length < 5 || ingredientsAndComposition.length > 600) {
    errors.push("Ingredients and composition must be 5\u2013600 characters.");
  }
  if (categoryName.length < 2 || categoryName.length > 80) {
    errors.push("Category name is required.");
  }
  if (productDescription.length < 15 || productDescription.length > 1500) {
    errors.push("Product description must be 15\u20131500 characters.");
  }
  if (!Number.isFinite(retailPriceGbp) || retailPriceGbp <= 0 || retailPriceGbp > 1e4) {
    errors.push("Retail price in GBP must be greater than 0.");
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
      supportingDocumentation
    }
  };
}
function validateStaffProvisionPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const errors = [];
  const name = typeof r.name === "string" ? r.name.trim() : "";
  const email = typeof r.email === "string" ? r.email.trim().toLowerCase() : "";
  const role = typeof r.role === "string" ? r.role.trim() : "";
  const reason = typeof r.reason === "string" ? r.reason.trim() : "";
  if (name.length < 2 || name.length > 100) errors.push("Staff full name must be 2\u2013100 characters.");
  if (email.length > 254 || !EMAIL_REGEX.test(email)) errors.push("Valid email address is required.");
  if (!ASSIGNABLE_ROLES.has(role)) errors.push("Valid RBAC role is required.");
  if (reason.length < 8 || reason.length > 400) {
    errors.push("Substantive audit reason (8\u2013400 characters) is required.");
  }
  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: {
      name,
      email,
      role,
      reason
    }
  };
}
var VALID_DUP_DECISIONS = /* @__PURE__ */ new Set(["MERGED", "RETAINED_SEPARATELY", "REJECTED_MATCH"]);
var VALID_SUPPLIER_VERIFICATION = /* @__PURE__ */ new Set([
  "VERIFIED",
  "PENDING_VERIFICATION",
  "UNVERIFIED",
  "REJECTED"
]);
var VALID_IMAGE_RIGHTS = /* @__PURE__ */ new Set([
  "LICENSED",
  "OWNER_CREATED",
  "SUPPLIER_AUTHORISED",
  "REQUIRES_VERIFICATION",
  "PROHIBITED_UNLICENSED"
]);
function validateAcquisitionBatchImportPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const useFixtures = Boolean(r.useFixtures);
  const dryRun = Boolean(r.dryRun);
  const autoPublish = Boolean(r.autoPublish) && !useFixtures;
  const atomicRollbackOnError = Boolean(r.atomicRollbackOnError);
  const sourceName = typeof r.sourceName === "string" && r.sourceName.trim().length > 0 ? r.sourceName.trim().slice(0, 140) : useFixtures ? "Phase 4 Non-Production Test Fixtures" : "";
  const sourceUrl = typeof r.sourceUrl === "string" ? r.sourceUrl.trim().slice(0, 300) : "";
  const sourceType = typeof r.sourceType === "string" && r.sourceType.trim().length > 0 ? r.sourceType.trim().slice(0, 60) : useFixtures ? "FIXTURE_TEST" : "AUTHORISED_SUPPLIER_FEED";
  const records = Array.isArray(r.records) ? r.records : [];
  const errors = [];
  if (!sourceName) {
    errors.push("sourceName is required.");
  }
  if (!useFixtures && records.length === 0) {
    errors.push("records array must contain at least 1 acquisition product item.");
  }
  if (records.length > 200) {
    errors.push("Single HTTP import batch cannot exceed 200 records.");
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
      records
    }
  };
}
function validateStagedProductPatchPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const errors = [];
  const reason = typeof r.reason === "string" ? r.reason.trim() : "";
  if (reason.length < 5 || reason.length > 400) {
    errors.push("An audit reason (5\u2013400 characters) is required.");
  }
  let proposedGbpPrice = void 0;
  if (r.proposedGbpPrice === null || r.proposedGbpPrice === "") {
    proposedGbpPrice = null;
  } else if (r.proposedGbpPrice !== void 0) {
    const num = Number(r.proposedGbpPrice);
    if (!Number.isFinite(num) || num <= 0 || num > 1e4) {
      errors.push("proposedGbpPrice must be null or a valid positive GBP amount <= 10000.");
    } else {
      proposedGbpPrice = Math.round(num * 100) / 100;
    }
  }
  let sourceVerificationStatus;
  if (r.sourceVerificationStatus !== void 0) {
    if (typeof r.sourceVerificationStatus !== "string" || !VALID_SUPPLIER_VERIFICATION.has(r.sourceVerificationStatus)) {
      errors.push("Invalid sourceVerificationStatus.");
    } else {
      sourceVerificationStatus = r.sourceVerificationStatus;
    }
  }
  const rawImgUpdates = Array.isArray(r.imageRightsUpdates) ? r.imageRightsUpdates : void 0;
  const imageRightsUpdates = [];
  if (rawImgUpdates) {
    for (const item of rawImgUpdates) {
      if (!item || typeof item !== "object") continue;
      const obj = item;
      const imageId = typeof obj.imageId === "string" ? obj.imageId.trim() : "";
      const status = typeof obj.usageRightsStatus === "string" ? obj.usageRightsStatus.trim() : "";
      const rightsEvidence = typeof obj.rightsEvidence === "string" ? obj.rightsEvidence.trim().slice(0, 300) : "";
      if (imageId && VALID_IMAGE_RIGHTS.has(status)) {
        imageRightsUpdates.push({
          imageId,
          usageRightsStatus: status,
          rightsEvidence
        });
      }
    }
  }
  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: {
      storefrontDescription: typeof r.storefrontDescription === "string" ? r.storefrontDescription.trim() : void 0,
      shortDescription: typeof r.shortDescription === "string" ? r.shortDescription.trim() : void 0,
      proposedGbpPrice,
      supplierName: typeof r.supplierName === "string" ? r.supplierName.trim() : void 0,
      supportingDocumentation: typeof r.supportingDocumentation === "string" ? r.supportingDocumentation.trim() : void 0,
      sourceVerificationStatus,
      seoTitle: typeof r.seoTitle === "string" ? r.seoTitle.trim().slice(0, 120) : void 0,
      metaDescription: typeof r.metaDescription === "string" ? r.metaDescription.trim().slice(0, 320) : void 0,
      imageRightsUpdates: imageRightsUpdates.length > 0 ? imageRightsUpdates : void 0,
      reason
    }
  };
}
function validateDuplicateResolutionPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const decision = typeof r.decision === "string" ? r.decision.trim() : "";
  const notes = typeof r.notes === "string" ? r.notes.trim() : "";
  const errors = [];
  if (!VALID_DUP_DECISIONS.has(decision)) {
    errors.push("Decision must be MERGED, RETAINED_SEPARATELY, or REJECTED_MATCH.");
  }
  if (notes.length < 5 || notes.length > 400) {
    errors.push("Resolution notes (5\u2013400 characters) are required.");
  }
  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    data: {
      decision,
      notes
    }
  };
}
var VALID_FEED_FORMATS = /* @__PURE__ */ new Set(["CSV", "XLSX", "XML", "JSON"]);
var TARGET_FIELD_SET = new Set(TARGET_ACQUISITION_FIELDS);
function validateSupplierFileInspectPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const errors = [];
  const fileName = typeof r.fileName === "string" ? r.fileName.trim().slice(0, 180) : "";
  const base64 = typeof r.fileContentBase64 === "string" ? r.fileContentBase64.trim() : "";
  const fmtRaw = typeof r.explicitFormat === "string" ? r.explicitFormat.trim().toUpperCase() : "";
  if (!fileName) errors.push("fileName is required.");
  if (!base64) errors.push("fileContentBase64 is required.");
  if (fmtRaw && !VALID_FEED_FORMATS.has(fmtRaw)) {
    errors.push("explicitFormat must be CSV, XLSX, XML, or JSON.");
  }
  let buffer = Buffer.alloc(0);
  if (base64) {
    buffer = Buffer.from(base64, "base64");
    if (buffer.byteLength === 0) {
      errors.push("Uploaded file content is empty or invalid base64.");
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
      explicitFormat: fmtRaw ? fmtRaw : void 0
    }
  };
}
function validateSupplierFileImportPayload(body) {
  const baseCheck = validateSupplierFileInspectPayload(body);
  if (!baseCheck.valid || !baseCheck.data) {
    return { valid: false, errors: baseCheck.errors };
  }
  const r = body;
  const errors = [];
  const sourceName = typeof r.sourceName === "string" && r.sourceName.trim().length > 0 ? r.sourceName.trim().slice(0, 140) : baseCheck.data.fileName;
  const sourceUrl = typeof r.sourceUrl === "string" ? r.sourceUrl.trim().slice(0, 300) : "";
  const supplierName = typeof r.supplierName === "string" ? r.supplierName.trim().slice(0, 140) : "";
  const dryRun = Boolean(r.dryRun);
  const autoPublish = Boolean(r.autoPublish);
  const atomicRollbackOnError = Boolean(r.atomicRollbackOnError);
  const columnMapping = {};
  if (r.columnMapping !== void 0) {
    if (!r.columnMapping || typeof r.columnMapping !== "object" || Array.isArray(r.columnMapping)) {
      errors.push("columnMapping must be a key-value map object.");
    } else {
      for (const [targetKey, sourceCol] of Object.entries(r.columnMapping)) {
        if (!TARGET_FIELD_SET.has(targetKey)) {
          errors.push(`Unknown target field in columnMapping: "${targetKey}".`);
          continue;
        }
        if (typeof sourceCol === "string" && sourceCol.trim()) {
          columnMapping[targetKey] = sourceCol.trim().slice(0, 140);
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
      columnMapping
    }
  };
}
function validateLiveDiscoverPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, errors: ["Request payload must be a JSON object."] };
  }
  const r = body;
  const includeWellcome = typeof r.includeWellcome === "boolean" ? r.includeWellcome : true;
  const includePrintful = typeof r.includePrintful === "boolean" ? r.includePrintful : true;
  const rawLimit = Number(r.limitPerSource ?? 6);
  const limitPerSource = Number.isFinite(rawLimit) ? Math.max(1, Math.min(20, Math.floor(rawLimit))) : 6;
  const dryRun = typeof r.dryRun === "boolean" ? r.dryRun : true;
  const autoPublish = Boolean(r.autoPublish) && !dryRun;
  if (!includeWellcome && !includePrintful) {
    return { valid: false, errors: ["Select at least one live UK/EU catalogue source to discover."] };
  }
  return {
    valid: true,
    errors: [],
    data: {
      includeWellcome,
      includePrintful,
      limitPerSource,
      dryRun,
      autoPublish
    }
  };
}

// src/server/repositories/catalogueRepository.ts
var INTERNAL_SPEC_KEY_REGEX = /supplier|wholesale|base\s*cost|catalog\s*id|staging|internal|profit|margin/i;
function sanitizePublicSpecifications(specs) {
  if (!specs || typeof specs !== "object") return void 0;
  const out = {};
  for (const [k, v] of Object.entries(specs)) {
    if (!k || !v) continue;
    if (INTERNAL_SPEC_KEY_REGEX.test(k)) continue;
    out[k] = String(v);
  }
  return Object.keys(out).length > 0 ? out : void 0;
}
function deriveOverallAvailability(isDemo, inventoryRows, variantAvailabilities) {
  if (isDemo) return "DEMO_ONLY";
  const totalQuantity = inventoryRows.reduce((acc, i) => acc + i.quantity, 0);
  const tracksStock = inventoryRows.some((i) => i.trackInventory);
  if (!tracksStock) {
    const allAvailabilities = [
      ...inventoryRows.map((i) => i.availability),
      ...variantAvailabilities
    ];
    if (allAvailabilities.includes("IN_STOCK")) return "IN_STOCK";
    if (allAvailabilities.includes("LOW_STOCK")) return "LOW_STOCK";
    if (allAvailabilities.length > 0 && allAvailabilities.every((a) => a === "OUT_OF_STOCK")) {
      return "OUT_OF_STOCK";
    }
    return "IN_STOCK";
  }
  return totalQuantity > 5 ? "IN_STOCK" : totalQuantity > 0 ? "LOW_STOCK" : "OUT_OF_STOCK";
}
async function listPublishedProducts(filters) {
  const categoryFilter = sanitizeCategoryQuery(filters?.category);
  const searchFilter = sanitizeSearchQuery(filters?.q);
  const page = Math.max(1, Math.floor(filters?.page ?? 1));
  const limit = Math.min(500, Math.max(1, Math.floor(filters?.limit ?? 300)));
  const offset = (page - 1) * limit;
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    const filtered = PUBLIC_DEMO_PRODUCTS.filter((record) => {
      if (categoryFilter && categoryFilter !== "All" && record.category !== categoryFilter) {
        return false;
      }
      if (searchFilter.length > 0) {
        const haystack = [
          record.name,
          record.sku,
          record.category,
          record.subtitle,
          record.searchMetadata.searchableText
        ].join(" ").toLowerCase();
        if (!haystack.includes(searchFilter)) {
          return false;
        }
      }
      return true;
    });
    const sliced = filtered.slice(offset, offset + limit);
    return {
      products: sliced,
      total: filtered.length,
      page,
      limit,
      source: "static-demo-fallback",
      isDemoCatalogue: true
    };
  }
  const conditions = [eq(products.workflowState, "PUBLISHED"), eq(products.archived, false)];
  const [{ liveNonDemoCount }] = await db.select({ liveNonDemoCount: sql2`count(*)::int` }).from(products).where(
    and(
      eq(products.workflowState, "PUBLISHED"),
      eq(products.archived, false),
      eq(products.isDemo, false)
    )
  );
  if (Number(liveNonDemoCount ?? 0) > 0) {
    conditions.push(eq(products.isDemo, false));
  }
  if (categoryFilter && categoryFilter !== "All") {
    const catRow = await db.select({ id: productCategories.id }).from(productCategories).where(eq(productCategories.name, categoryFilter)).limit(1);
    if (!catRow[0]) {
      return {
        products: [],
        total: 0,
        page,
        limit,
        source: "neon-postgresql",
        isDemoCatalogue: false
      };
    }
    conditions.push(eq(products.categoryId, catRow[0].id));
  }
  if (searchFilter.length > 0) {
    const pattern = `%${searchFilter}%`;
    const searchExpr = or(
      ilike(products.name, pattern),
      ilike(products.sku, pattern),
      ilike(products.subtitle, pattern),
      ilike(products.searchableText, pattern)
    );
    if (searchExpr) {
      conditions.push(searchExpr);
    }
  }
  const whereClause = and(...conditions);
  const [{ totalCount }] = await db.select({ totalCount: sql2`count(*)::int` }).from(products).where(whereClause);
  const productRows = await db.select({
    product: products,
    categoryName: productCategories.name
  }).from(products).innerJoin(productCategories, eq(products.categoryId, productCategories.id)).where(whereClause).orderBy(desc(products.featured), asc(products.name)).limit(limit).offset(offset);
  if (productRows.length === 0) {
    return {
      products: [],
      total: totalCount ?? 0,
      page,
      limit,
      source: "neon-postgresql",
      isDemoCatalogue: false
    };
  }
  const productIds = productRows.map((r) => r.product.id);
  const [imageRows, variantRows, inventoryRows] = await Promise.all([
    db.select().from(productImages).where(inArray(productImages.productId, productIds)).orderBy(asc(productImages.sortOrder)),
    db.select().from(productVariants).where(inArray(productVariants.productId, productIds)).orderBy(asc(productVariants.sortOrder)),
    db.select().from(inventory).where(inArray(inventory.productId, productIds))
  ]);
  const inventoryByVariant = new Map(inventoryRows.map((row) => [row.variantId, row]));
  const projected = productRows.map(({ product, categoryName }) => {
    const imgs = imageRows.filter((img) => img.productId === product.id).map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      aspectRatio: img.aspectRatio ?? "4:3",
      isPrimary: img.isPrimary,
      ...img.usageRightsStatus === "LICENSED" && img.source ? { source: img.source } : {},
      ...img.usageRightsStatus === "LICENSED" && img.rightsEvidence ? { licence: img.rightsEvidence } : {}
    }));
    const vars = variantRows.filter((v) => v.productId === product.id).map((v) => {
      const inv = inventoryByVariant.get(v.id);
      return {
        id: v.id,
        sku: v.sku,
        label: v.label,
        optionName: v.optionName,
        optionValue: v.optionValue,
        priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
        salePriceGbp: v.salePriceGbp !== null ? Number(v.salePriceGbp) : null,
        inventoryQuantity: inv?.quantity ?? 0,
        availability: inv?.availability ?? v.availability
      };
    });
    const prodInv = inventoryRows.filter((i) => i.productId === product.id);
    const totalQuantity = prodInv.reduce((acc, i) => acc + i.quantity, 0);
    const isEnquiryOnly = product.enquiryOnly || product.priceGbp === null;
    const overallAvailability = deriveOverallAvailability(
      product.isDemo,
      prodInv,
      vars.map((v) => v.availability)
    );
    const publicSpecs = sanitizePublicSpecifications(product.specifications);
    return toPublicProduct({
      id: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      subtitle: product.subtitle,
      category: categoryName,
      description: product.description,
      details: product.details,
      specifications: publicSpecs,
      materialsAndComposition: product.materialsAndComposition,
      currency: "GBP",
      priceGbp: product.priceGbp !== null ? Number(product.priceGbp) : null,
      salePriceGbp: product.salePriceGbp !== null ? Number(product.salePriceGbp) : null,
      enquiryOnly: isEnquiryOnly,
      images: imgs,
      variants: vars,
      inventory: {
        totalQuantity,
        lowStockThreshold: prodInv[0]?.lowStockThreshold ?? 5,
        trackInventory: prodInv.some((i) => i.trackInventory),
        availability: overallAvailability
      },
      searchMetadata: {
        keywords: product.searchKeywords,
        tags: product.searchTags,
        materialSummary: product.materialSummary,
        searchableText: product.searchableText
      },
      seoMetadata: {
        metaTitle: product.seoTitle,
        metaDescription: product.seoDescription,
        canonicalSlug: product.slug,
        noIndex: product.seoNoIndex
      },
      isDemo: product.isDemo,
      featured: product.featured,
      publicComplianceNotice: product.publicComplianceNotice,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      complianceReview: {
        productName: product.name,
        sku: product.sku,
        ingredientsAndComposition: product.materialsAndComposition,
        productCategory: categoryName,
        productDescription: product.description,
        retailPrice: product.priceGbp !== null ? Number(product.priceGbp) : null,
        productImages: imgs.map((i) => i.url),
        workflowState: "PUBLISHED",
        reviewerUid: "verified-in-db",
        reviewerName: null,
        reviewDate: "verified-in-db"
      }
    });
  });
  return {
    products: projected,
    total: totalCount ?? projected.length,
    page,
    limit,
    source: "neon-postgresql",
    isDemoCatalogue: projected.length > 0 && projected.every((p) => p.isDemo)
  };
}
async function getPublishedProductBySlug(slug) {
  const cleanSlug = slug.trim().toLowerCase();
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    const match = PUBLIC_DEMO_PRODUCTS.find((item) => item.slug.toLowerCase() === cleanSlug) ?? null;
    return {
      product: match,
      source: "static-demo-fallback",
      isDemoItem: Boolean(match?.isDemo)
    };
  }
  const rows = await db.select({
    product: products,
    categoryName: productCategories.name
  }).from(products).innerJoin(productCategories, eq(products.categoryId, productCategories.id)).where(and(eq(products.slug, cleanSlug), eq(products.workflowState, "PUBLISHED"), eq(products.archived, false))).limit(1);
  const row = rows[0];
  if (!row) {
    return { product: null, source: "neon-postgresql", isDemoItem: false };
  }
  const [imageRows, variantRows, inventoryRows] = await Promise.all([
    db.select().from(productImages).where(eq(productImages.productId, row.product.id)).orderBy(asc(productImages.sortOrder)),
    db.select().from(productVariants).where(eq(productVariants.productId, row.product.id)).orderBy(asc(productVariants.sortOrder)),
    db.select().from(inventory).where(eq(inventory.productId, row.product.id))
  ]);
  const inventoryByVariant = new Map(inventoryRows.map((i) => [i.variantId, i]));
  const totalQuantity = inventoryRows.reduce((acc, i) => acc + i.quantity, 0);
  const detailPublicSpecs = sanitizePublicSpecifications(row.product.specifications);
  const detailAvailability = deriveOverallAvailability(
    row.product.isDemo,
    inventoryRows,
    variantRows.map((v) => v.availability)
  );
  const projected = toPublicProduct({
    id: row.product.id,
    slug: row.product.slug,
    sku: row.product.sku,
    name: row.product.name,
    brand: row.product.brand,
    subtitle: row.product.subtitle,
    category: row.categoryName,
    description: row.product.description,
    details: row.product.details,
    specifications: detailPublicSpecs,
    materialsAndComposition: row.product.materialsAndComposition,
    currency: "GBP",
    priceGbp: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
    salePriceGbp: row.product.salePriceGbp !== null ? Number(row.product.salePriceGbp) : null,
    enquiryOnly: row.product.enquiryOnly || row.product.priceGbp === null,
    images: imageRows.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
      aspectRatio: img.aspectRatio ?? "4:3",
      isPrimary: img.isPrimary,
      ...img.usageRightsStatus === "LICENSED" && img.source ? { source: img.source } : {},
      ...img.usageRightsStatus === "LICENSED" && img.rightsEvidence ? { licence: img.rightsEvidence } : {}
    })),
    variants: variantRows.map((v) => {
      const inv = inventoryByVariant.get(v.id);
      return {
        id: v.id,
        sku: v.sku,
        label: v.label,
        optionName: v.optionName,
        optionValue: v.optionValue,
        priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
        salePriceGbp: v.salePriceGbp !== null ? Number(v.salePriceGbp) : null,
        inventoryQuantity: inv?.quantity ?? 0,
        availability: inv?.availability ?? v.availability
      };
    }),
    inventory: {
      totalQuantity,
      lowStockThreshold: inventoryRows[0]?.lowStockThreshold ?? 5,
      trackInventory: inventoryRows.some((i) => i.trackInventory),
      availability: detailAvailability
    },
    searchMetadata: {
      keywords: row.product.searchKeywords,
      tags: row.product.searchTags,
      materialSummary: row.product.materialSummary,
      searchableText: row.product.searchableText
    },
    seoMetadata: {
      metaTitle: row.product.seoTitle,
      metaDescription: row.product.seoDescription,
      canonicalSlug: row.product.slug,
      noIndex: row.product.seoNoIndex
    },
    isDemo: row.product.isDemo,
    featured: row.product.featured,
    publicComplianceNotice: row.product.publicComplianceNotice,
    createdAt: row.product.createdAt.toISOString(),
    updatedAt: row.product.updatedAt.toISOString(),
    complianceReview: {
      productName: row.product.name,
      sku: row.product.sku,
      ingredientsAndComposition: row.product.materialsAndComposition,
      productCategory: row.categoryName,
      productDescription: row.product.description,
      retailPrice: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
      productImages: imageRows.map((i) => i.url),
      workflowState: "PUBLISHED",
      reviewerUid: "verified-in-db",
      reviewerName: null,
      reviewDate: "verified-in-db"
    }
  });
  return {
    product: projected,
    source: "neon-postgresql",
    isDemoItem: row.product.isDemo
  };
}

// src/server/contactRedirect.ts
var BRAND_NAME = "Shroom Bros UK";
var CANONICAL_DOMAIN = "https://shroombros.uk";
var MAX_ENCODED_MESSAGE_LENGTH = 950;
var ORDER_TOKEN_TTL_MS = 72 * 60 * 60 * 1e3;
var aggregateClicks = /* @__PURE__ */ new Map();
function stripQuotes(raw) {
  const trimmed = raw?.trim() ?? "";
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2 || trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}
function getNormalizedWhatsAppNumber() {
  const raw = stripQuotes(process.env.WHATSAPP_NUMBER);
  if (!raw) return null;
  const digits = raw.replace(/[\s\-()+]/g, "");
  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    return null;
  }
  return digits;
}
function getNormalizedTelegramUsername() {
  const raw = stripQuotes(process.env.TELEGRAM_USERNAME).replace(/^https?:\/\/(www\.)?t\.me\//i, "").replace(/^@/, "").replace(/\/.*$/, "").trim();
  if (!raw) return null;
  if (!/^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(raw)) {
    return null;
  }
  return raw;
}
function getOrderTokenSecret() {
  return stripQuotes(process.env.BETTER_AUTH_SECRET) || stripQuotes(process.env.CONTACT_TOKEN_SECRET) || "sb-uk-contact-order-token-dev-secret";
}
function createSignedOrderContactToken(orderReference) {
  const cleanRef = orderReference.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 32);
  const payload = Buffer.from(
    JSON.stringify({
      o: cleanRef,
      exp: Date.now() + ORDER_TOKEN_TTL_MS
    })
  ).toString("base64url");
  const sig = crypto2.createHmac("sha256", getOrderTokenSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function verifySignedOrderContactToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return null;
  const expectedSig = crypto2.createHmac("sha256", getOrderTokenSecret()).update(payload).digest("base64url");
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto2.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof decoded.o !== "string" || typeof decoded.exp !== "number" || decoded.exp < Date.now()) {
      return null;
    }
    const cleanRef = decoded.o.replace(/[^A-Z0-9-]/g, "").slice(0, 32);
    return cleanRef || null;
  } catch {
    return null;
  }
}
function sanitizeQueryString(val, maxLen = 120) {
  if (typeof val !== "string") return "";
  return val.replace(/[\r\n\t\x00-\x1F\x7F]/g, " ").trim().slice(0, maxLen);
}
function sanitizeRelativePagePath(raw) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  const clean = raw.split("?")[0]?.split("#")[0]?.replace(/[^a-zA-Z0-9/_-]/g, "") ?? "/";
  return clean.startsWith("/") ? clean.slice(0, 120) : "/";
}
function sanitizeTitle(raw) {
  return raw.replace(/https?:\/\/\S+/gi, "").replace(/[<>]/g, "").trim().slice(0, 80);
}
function withUtm(url, channel, campaign) {
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}utm_source=${channel}&utm_medium=chat&utm_campaign=${campaign}`;
}
function truncateMessageForUrl(message) {
  if (encodeURIComponent(message).length <= MAX_ENCODED_MESSAGE_LENGTH) {
    return message;
  }
  const lines = message.split("\n");
  let acc = "";
  for (const line of lines) {
    const candidate = acc ? `${acc}
${line}` : line;
    if (encodeURIComponent(candidate).length > MAX_ENCODED_MESSAGE_LENGTH - 24) {
      break;
    }
    acc = candidate;
  }
  return acc || message.slice(0, 280);
}
async function resolveProductBySlugOrId(identifier) {
  if (!identifier) return null;
  const bySlug = await getPublishedProductBySlug(identifier);
  if (bySlug.product) return bySlug.product;
  const catalogue = await listPublishedProducts({ limit: 500 });
  const lower = identifier.toLowerCase();
  return catalogue.products.find(
    (p) => p.id.toLowerCase() === lower || p.slug.toLowerCase() === lower || p.sku.toLowerCase() === lower
  ) ?? null;
}
function resolveVariant(product, variantParam) {
  if (!variantParam) return product.variants[0] ?? null;
  const lower = variantParam.toLowerCase();
  return product.variants.find(
    (v) => v.id.toLowerCase() === lower || v.sku.toLowerCase() === lower || v.label.toLowerCase() === lower
  ) ?? product.variants[0] ?? null;
}
async function resolveCartOrWholesaleItems(itemsParam) {
  if (!itemsParam) return [];
  const pairs = itemsParam.split(",").map((entry) => entry.trim()).filter(Boolean).slice(0, 10);
  if (pairs.length === 0) return [];
  const catalogue = await listPublishedProducts({ limit: 500 });
  const resolved = [];
  for (const pair of pairs) {
    const [rawId, rawQty] = pair.split(":");
    const id = (rawId ?? "").trim().toLowerCase();
    const qty = Math.min(999, Math.max(1, Number.parseInt(rawQty ?? "1", 10) || 1));
    if (!id) continue;
    let matchedProduct = null;
    let matchedVariant = null;
    for (const p of catalogue.products) {
      const vMatch = p.variants.find(
        (v) => v.sku.toLowerCase() === id || v.id.toLowerCase() === id
      );
      if (vMatch) {
        matchedProduct = p;
        matchedVariant = vMatch;
        break;
      }
      if (p.slug.toLowerCase() === id || p.sku.toLowerCase() === id || p.id.toLowerCase() === id) {
        matchedProduct = p;
        matchedVariant = p.variants[0] ?? null;
        break;
      }
    }
    if (matchedProduct) {
      resolved.push({ product: matchedProduct, variant: matchedVariant, quantity: qty });
    }
  }
  return resolved;
}
function buildProductMessage(product, variant, quantity, channel) {
  const templates = CONTACT_CHANNELS_CONFIG.messageTemplates.product;
  const greeting = templates.greeting.replace("{Brand}", BRAND_NAME);
  const lines = [greeting, product.name];
  if (variant && variant.label && product.variants.length > 1) {
    lines.push(`Variant: ${variant.label}`);
  } else if (variant && variant.label && variant.label.toLowerCase() !== "default") {
    lines.push(`Variant: ${variant.label}`);
  }
  if (quantity > 1) {
    lines.push(`Quantity: ${quantity}`);
  }
  if (CONTACT_CHANNELS_CONFIG.showPriceInMessage) {
    const variantPrice = variant?.salePriceGbp ?? variant?.priceGbp ?? null;
    if (variantPrice !== null && variantPrice > 0) {
      const calc = getLineTotalGbp(
        variant?.priceGbp ?? variantPrice,
        variant?.salePriceGbp ?? null,
        quantity
      );
      lines.push(
        quantity > 1 ? `Price: ${formatGbp(calc.lineTotalGbp)} (${formatGbp(calc.unitPriceGbp)} each)` : `Price: ${formatGbp(variantPrice)}`
      );
    } else {
      const display = getProductPriceDisplay(product);
      if (display.label) {
        lines.push(`Price: ${display.label}`);
      }
    }
  }
  const sku = variant?.sku || product.sku;
  if (sku) {
    lines.push(`SKU: ${sku}`);
  }
  const canonicalProductUrl = `${CANONICAL_DOMAIN}/shop/${product.slug}`;
  lines.push(withUtm(canonicalProductUrl, channel, "product_enquiry"));
  lines.push(templates.closing || "Is it available?");
  return lines.join("\n");
}
function buildGeneralMessage(channel, pagePath, pageTitle) {
  const greeting = CONTACT_CHANNELS_CONFIG.messageTemplates.general.greeting.replace(
    "{Brand}",
    BRAND_NAME
  );
  const lines = [greeting];
  if (pageTitle) {
    lines.push(pageTitle);
  }
  const canonicalUrl = `${CANONICAL_DOMAIN}${pagePath === "/" ? "" : pagePath}`;
  lines.push(withUtm(canonicalUrl, channel, "general_enquiry"));
  return lines.join("\n");
}
async function handleContactChannelRedirect(req, res) {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (!CONTACT_CHANNELS_CONFIG.enabled) {
    res.status(404).type("text/plain").send("Contact channel is currently disabled.");
    return;
  }
  const rawChannel = String(req.params.channel ?? "").toLowerCase();
  if (rawChannel !== "whatsapp" && rawChannel !== "telegram") {
    res.status(404).type("text/plain").send("Unknown contact channel.");
    return;
  }
  const channel = rawChannel;
  if (!CONTACT_CHANNELS_CONFIG[channel]?.enabled) {
    res.status(404).type("text/plain").send("Requested contact channel is disabled.");
    return;
  }
  const waNumber = channel === "whatsapp" ? getNormalizedWhatsAppNumber() : null;
  const tgUsername = channel === "telegram" ? getNormalizedTelegramUsername() : null;
  if (channel === "whatsapp" && !waNumber || channel === "telegram" && !tgUsername) {
    res.status(503).type("text/plain").send("Contact channel is not configured on the server.");
    return;
  }
  const loc = sanitizeQueryString(req.query.loc, 32) || "unknown";
  const statKey = `${channel}:${loc}`;
  aggregateClicks.set(statKey, (aggregateClicks.get(statKey) ?? 0) + 1);
  const pParam = sanitizeQueryString(req.query.p, 120);
  const vParam = sanitizeQueryString(req.query.v, 80);
  const qRaw = Number.parseInt(sanitizeQueryString(req.query.q, 8), 10);
  const qParam = Number.isFinite(qRaw) ? Math.min(999, Math.max(1, qRaw)) : 1;
  const ctxParam = sanitizeQueryString(req.query.ctx, 24).toLowerCase();
  const itemsParam = sanitizeQueryString(req.query.items, 600);
  const invParam = sanitizeQueryString(req.query.inv, 32).toUpperCase().replace(/[^A-Z0-9-]/g, "");
  const catParam = sanitizeQueryString(req.query.cat, 60);
  const orderToken = sanitizeQueryString(req.query.ot, 240);
  const pagePath = sanitizeRelativePagePath(sanitizeQueryString(req.query.page, 140));
  const pageTitle = sanitizeTitle(sanitizeQueryString(req.query.title, 80));
  let message = "";
  try {
    if (pParam) {
      const product = await resolveProductBySlugOrId(pParam);
      if (product) {
        const variant = resolveVariant(product, vParam);
        message = buildProductMessage(product, variant, qParam, channel);
      }
    }
    if (!message && ctxParam === "order") {
      const verifiedOrderRef = verifySignedOrderContactToken(orderToken);
      if (verifiedOrderRef) {
        message = CONTACT_CHANNELS_CONFIG.messageTemplates.order.greeting.replace("{Brand}", BRAND_NAME).replace("{orderNumber}", verifiedOrderRef);
      } else {
        message = `Hello ${BRAND_NAME}, I have a question about my order on ${withUtm(
          `${CANONICAL_DOMAIN}/track-your-order`,
          channel,
          "order_help"
        )}.`;
      }
    }
    if (!message && ctxParam === "cart") {
      const resolvedItems = await resolveCartOrWholesaleItems(itemsParam);
      if (resolvedItems.length > 0) {
        const greeting = CONTACT_CHANNELS_CONFIG.messageTemplates.cart.greeting.replace(
          "{Brand}",
          BRAND_NAME
        );
        let total = 0;
        const lines = [greeting];
        for (const entry of resolvedItems.slice(0, 10)) {
          const base = entry.variant?.priceGbp ?? entry.variant?.salePriceGbp ?? entry.product.priceGbp ?? entry.product.salePriceGbp ?? 0;
          const sale = entry.variant?.salePriceGbp ?? entry.product.salePriceGbp ?? null;
          const calc = getLineTotalGbp(base, sale, entry.quantity);
          total += calc.lineTotalGbp;
          const label = entry.variant?.label && entry.product.variants.length > 1 ? `${entry.product.name} (${entry.variant.label})` : entry.product.name;
          lines.push(`- ${label} x ${entry.quantity}`);
        }
        if (CONTACT_CHANNELS_CONFIG.showPriceInMessage && total > 0) {
          lines.push(`Cart total: ${formatGbp(Math.round(total * 100) / 100)}`);
        }
        lines.push(withUtm(`${CANONICAL_DOMAIN}/shop`, channel, "cart_help"));
        message = lines.join("\n");
      } else {
        message = `Hello ${BRAND_NAME}, I need help with my shopping bag on ${withUtm(
          `${CANONICAL_DOMAIN}/shop`,
          channel,
          "cart_help"
        )}.`;
      }
    }
    if (!message && ctxParam === "wholesale") {
      const greeting = CONTACT_CHANNELS_CONFIG.messageTemplates.wholesale.greeting.replace(
        "{Brand}",
        BRAND_NAME
      );
      const resolvedItems = await resolveCartOrWholesaleItems(itemsParam);
      const lines = [greeting];
      if (invParam && /^[A-Z0-9-]{4,32}$/.test(invParam)) {
        lines.push(`Pro-forma Invoice: ${invParam}`);
      }
      if (resolvedItems.length > 0) {
        let total = 0;
        for (const entry of resolvedItems.slice(0, 10)) {
          const base = entry.variant?.priceGbp ?? entry.variant?.salePriceGbp ?? entry.product.priceGbp ?? entry.product.salePriceGbp ?? 0;
          const sale = entry.variant?.salePriceGbp ?? entry.product.salePriceGbp ?? null;
          const calc = getLineTotalGbp(base, sale, entry.quantity);
          total += calc.lineTotalGbp;
          lines.push(`- ${entry.product.name} x ${entry.quantity}`);
        }
        if (CONTACT_CHANNELS_CONFIG.showPriceInMessage && total > 0) {
          lines.push(`Estimated bulk total: ${formatGbp(Math.round(total * 100) / 100)}`);
        }
      } else if (catParam) {
        lines.push(`Category: ${catParam}`);
      }
      lines.push(withUtm(`${CANONICAL_DOMAIN}/wholesale`, channel, "wholesale_enquiry"));
      message = lines.join("\n");
    }
    if (!message && ctxParam === "crypto") {
      message = `Hello ${BRAND_NAME}, I need help with a cryptocurrency payment or sharing my payment confirmation.
${withUtm(
        `${CANONICAL_DOMAIN}/how-to-pay-with-crypto`,
        channel,
        "crypto_help"
      )}`;
    }
    if (!message && ctxParam === "returns") {
      message = `Hello ${BRAND_NAME}, I have a question about returns or refunds.
${withUtm(
        `${CANONICAL_DOMAIN}/returns-and-refund`,
        channel,
        "returns_help"
      )}`;
    }
    if (!message) {
      message = buildGeneralMessage(channel, pagePath, pageTitle);
    }
  } catch (err) {
    console.error("[Shroom Bros UK] Contact redirect fallback:", err);
    message = buildGeneralMessage(channel, "/", "");
  }
  const finalMessage = truncateMessageForUrl(message);
  const encodedText = encodeURIComponent(finalMessage);
  const destination = channel === "whatsapp" ? `https://wa.me/${waNumber}?text=${encodedText}` : `https://t.me/${tgUsername}?text=${encodedText}`;
  res.redirect(302, destination);
}

// src/server/email/templates/OrderCustomerConfirmationEmail.tsx
import { Fragment as Fragment2, jsx as jsx10, jsxs as jsxs10 } from "react/jsx-runtime";
function fmt2(amount) {
  return `\xA3${Number(amount).toFixed(2)}`;
}
function OrderCustomerConfirmationEmail({
  orderReference,
  customerName,
  addressLine1,
  city,
  postcode,
  country,
  shippingLabel,
  shippingGbp,
  subtotalGbp,
  cryptoDiscountGbp = 0,
  totalGbp,
  paymentMethod,
  items,
  customerNotes,
  supportEmail = EMAIL_BRAND.supportEmail
}) {
  const paymentLabel = paymentMethod === "crypto" ? "Cryptocurrency (BTC / ETH / LTC / Monero)" : "UK Bank Transfer (Faster Payments)";
  const whatsappText = encodeURIComponent(
    `Hi Shroom Bros UK, I just placed order ${orderReference} (${fmt2(totalGbp)}). Please share payment instructions.`
  );
  return /* @__PURE__ */ jsxs10(
    EmailLayout,
    {
      previewText: `Order ${orderReference} received \u2014 Total ${fmt2(totalGbp)}`,
      badge: "Customer Order Confirmation",
      heading: `Thank you for your order, ${customerName}!`,
      subheading: `Order Reference: ${orderReference}`,
      audience: "customer",
      supportEmail,
      children: [
        /* @__PURE__ */ jsxs10(Text10, { style: EMAIL_STYLES.paragraph, children: [
          "We have received your order on ",
          /* @__PURE__ */ jsx10("strong", { children: "Shroom Bros UK" }),
          ". Below is your order summary and next steps to complete payment for fast, discreet dispatch."
        ] }),
        /* @__PURE__ */ jsxs10(Section10, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx10(Text10, { style: EMAIL_STYLES.sectionLabel, children: "Order Summary" }),
          /* @__PURE__ */ jsxs10(
            "table",
            {
              width: "100%",
              cellPadding: 0,
              cellSpacing: 0,
              style: { borderCollapse: "collapse", fontSize: "13px", color: EMAIL_BRAND.body },
              children: [
                /* @__PURE__ */ jsx10("thead", { children: /* @__PURE__ */ jsxs10("tr", { children: [
                  /* @__PURE__ */ jsx10(
                    "th",
                    {
                      align: "left",
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "0 0 8px",
                        fontSize: "11px",
                        color: EMAIL_BRAND.muted,
                        textTransform: "uppercase"
                      },
                      children: "Item"
                    }
                  ),
                  /* @__PURE__ */ jsx10(
                    "th",
                    {
                      align: "right",
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "0 0 8px",
                        fontSize: "11px",
                        color: EMAIL_BRAND.muted,
                        textTransform: "uppercase"
                      },
                      children: "Total"
                    }
                  )
                ] }) }),
                /* @__PURE__ */ jsx10("tbody", { children: items.map((item, idx) => /* @__PURE__ */ jsxs10("tr", { children: [
                  /* @__PURE__ */ jsxs10(
                    "td",
                    {
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "10px 8px 10px 0"
                      },
                      children: [
                        /* @__PURE__ */ jsx10("strong", { style: { color: EMAIL_BRAND.ink }, children: item.name }),
                        /* @__PURE__ */ jsx10("br", {}),
                        /* @__PURE__ */ jsxs10("span", { style: { fontSize: "12px", color: EMAIL_BRAND.muted }, children: [
                          item.variantLabel,
                          " \xD7 ",
                          item.quantity,
                          " (",
                          fmt2(item.unitPriceGbp),
                          " each)"
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsx10(
                    "td",
                    {
                      align: "right",
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "10px 0",
                        fontWeight: 700,
                        color: EMAIL_BRAND.ink,
                        whiteSpace: "nowrap"
                      },
                      children: fmt2(item.unitPriceGbp * item.quantity)
                    }
                  )
                ] }, `${item.sku}-${idx}`)) })
              ]
            }
          ),
          /* @__PURE__ */ jsx10(
            "table",
            {
              width: "100%",
              cellPadding: 0,
              cellSpacing: 0,
              style: { marginTop: "12px", fontSize: "13px", color: EMAIL_BRAND.body },
              children: /* @__PURE__ */ jsxs10("tbody", { children: [
                /* @__PURE__ */ jsxs10("tr", { children: [
                  /* @__PURE__ */ jsx10("td", { style: { padding: "4px 0", color: EMAIL_BRAND.muted }, children: "Subtotal" }),
                  /* @__PURE__ */ jsx10("td", { align: "right", style: { padding: "4px 0", fontWeight: 600 }, children: fmt2(subtotalGbp) })
                ] }),
                cryptoDiscountGbp > 0 ? /* @__PURE__ */ jsxs10("tr", { children: [
                  /* @__PURE__ */ jsx10("td", { style: { padding: "4px 0", color: "#047857", fontWeight: 600 }, children: "5% Crypto Payment Discount" }),
                  /* @__PURE__ */ jsxs10("td", { align: "right", style: { padding: "4px 0", color: "#047857", fontWeight: 700 }, children: [
                    "-",
                    fmt2(cryptoDiscountGbp)
                  ] })
                ] }) : null,
                /* @__PURE__ */ jsxs10("tr", { children: [
                  /* @__PURE__ */ jsx10("td", { style: { padding: "4px 0", color: EMAIL_BRAND.muted }, children: shippingLabel }),
                  /* @__PURE__ */ jsx10("td", { align: "right", style: { padding: "4px 0", fontWeight: 600 }, children: shippingGbp === 0 ? "Free" : fmt2(shippingGbp) })
                ] }),
                /* @__PURE__ */ jsxs10("tr", { children: [
                  /* @__PURE__ */ jsx10(
                    "td",
                    {
                      style: {
                        padding: "10px 0 0",
                        borderTop: `1px solid ${EMAIL_BRAND.border}`,
                        fontSize: "15px",
                        fontWeight: 700,
                        color: EMAIL_BRAND.ink
                      },
                      children: "Order Total (GBP)"
                    }
                  ),
                  /* @__PURE__ */ jsx10(
                    "td",
                    {
                      align: "right",
                      style: {
                        padding: "10px 0 0",
                        borderTop: `1px solid ${EMAIL_BRAND.border}`,
                        fontSize: "16px",
                        fontWeight: 700,
                        color: EMAIL_BRAND.primary
                      },
                      children: fmt2(totalGbp)
                    }
                  )
                ] })
              ] })
            }
          )
        ] }),
        /* @__PURE__ */ jsxs10(Section10, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx10(Text10, { style: EMAIL_STYLES.sectionLabel, children: "Delivery & Payment" }),
          /* @__PURE__ */ jsxs10(Text10, { style: { fontSize: "13px", lineHeight: "1.65", margin: "0 0 8px", color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx10("strong", { children: "Shipping Method:" }),
            " ",
            shippingLabel,
            /* @__PURE__ */ jsx10("br", {}),
            /* @__PURE__ */ jsx10("strong", { children: "Delivery Address:" }),
            " ",
            addressLine1,
            ", ",
            city,
            ", ",
            postcode,
            ", ",
            country,
            /* @__PURE__ */ jsx10("br", {}),
            /* @__PURE__ */ jsx10("strong", { children: "Payment Method:" }),
            " ",
            paymentLabel
          ] }),
          customerNotes ? /* @__PURE__ */ jsxs10(Text10, { style: { fontSize: "12px", lineHeight: "1.5", margin: "8px 0 0", color: EMAIL_BRAND.muted }, children: [
            /* @__PURE__ */ jsx10("strong", { children: "Delivery Notes:" }),
            " ",
            customerNotes
          ] }) : null
        ] }),
        /* @__PURE__ */ jsxs10(Text10, { style: EMAIL_STYLES.paragraph, children: [
          /* @__PURE__ */ jsx10("strong", { children: "Next Step:" }),
          " Our dispatch team will send your",
          " ",
          paymentMethod === "crypto" ? "cryptocurrency wallet details" : "UK bank transfer details",
          " ",
          "shortly. For instant payment instructions and same-day dispatch, tap WhatsApp below and quote ",
          /* @__PURE__ */ jsx10("strong", { children: orderReference }),
          "."
        ] }),
        /* @__PURE__ */ jsx10(Section10, { style: { marginTop: "18px" }, children: (() => {
          const orderToken = encodeURIComponent(createSignedOrderContactToken(orderReference));
          const waHref = `${EMAIL_BRAND.siteUrl}/contact/whatsapp?ctx=order&ot=${orderToken}&loc=email`;
          const tgHref = `${EMAIL_BRAND.siteUrl}/contact/telegram?ctx=order&ot=${orderToken}&loc=email`;
          return /* @__PURE__ */ jsxs10(Fragment2, { children: [
            /* @__PURE__ */ jsx10(
              Button8,
              {
                href: waHref,
                style: { ...EMAIL_STYLES.whatsappButton, marginRight: "10px", marginBottom: "8px" },
                children: "Complete Payment via WhatsApp"
              }
            ),
            /* @__PURE__ */ jsx10(
              Button8,
              {
                href: tgHref,
                style: { ...EMAIL_STYLES.telegramButton, marginRight: "10px", marginBottom: "8px" },
                children: "Message on Telegram"
              }
            ),
            /* @__PURE__ */ jsx10(
              Button8,
              {
                href: `${EMAIL_BRAND.siteUrl}/track-your-order`,
                style: EMAIL_STYLES.secondaryButton,
                children: "Track Your Order"
              }
            )
          ] });
        })() })
      ]
    }
  );
}

// src/server/email/templates/OrderStatusUpdateEmail.tsx
import { Button as Button9, Section as Section11, Text as Text11 } from "@react-email/components";
import { Fragment as Fragment3, jsx as jsx11, jsxs as jsxs11 } from "react/jsx-runtime";
var STATUS_COPY = {
  PENDING_PAYMENT: {
    label: "Pending Payment",
    headline: "Your order is awaiting payment",
    message: "Your order is currently marked as Pending Payment. If you need payment instructions for UK Bank Transfer or Cryptocurrency, please reply to this email or message us on WhatsApp.",
    pillBg: "#fef3c7",
    pillColor: "#92400e"
  },
  PAID: {
    label: "Payment Confirmed",
    headline: "We have received your payment!",
    message: "Thank you \u2014 your payment has been confirmed. Your order is now queued with our dispatch team for discreet preparation and packing.",
    pillBg: "#d1fae5",
    pillColor: "#065f46"
  },
  PROCESSING: {
    label: "Processing & Packing",
    headline: "Your order is being prepared",
    message: "Our team is currently packing your items in discreet, smell-proof packaging. You will receive another update as soon as your parcel is handed to the courier.",
    pillBg: "#e0f2fe",
    pillColor: "#075985"
  },
  SHIPPED: {
    label: "Shipped / Dispatched",
    headline: "Your order is on its way!",
    message: "Great news \u2014 your Shroom Bros UK parcel has been dispatched via tracked delivery. You can follow your parcel using the tracking details below.",
    pillBg: "#e0e7ff",
    pillColor: "#3730a3"
  },
  DELIVERED: {
    label: "Delivered",
    headline: "Your order has been delivered",
    message: "Your order has been marked as delivered. Thank you for shopping with Shroom Bros UK \u2014 we appreciate your trust and look forward to serving you again.",
    pillBg: "#dcfce7",
    pillColor: "#166534"
  },
  CANCELLED: {
    label: "Cancelled",
    headline: "Your order has been cancelled",
    message: "This order has been marked as cancelled. If you believe this was in error or would like to place a new order, please reply to this email or message us on WhatsApp.",
    pillBg: "#fee2e2",
    pillColor: "#991b1b"
  }
};
function OrderStatusUpdateEmail({
  orderReference,
  customerName,
  newStatus,
  shippingLabel,
  trackingNumber,
  addressSummary,
  totalGbp,
  supportEmail = EMAIL_BRAND.supportEmail
}) {
  const meta = STATUS_COPY[newStatus] ?? STATUS_COPY.PROCESSING;
  const whatsappText = encodeURIComponent(
    `Hi Shroom Bros UK, I have a question regarding my order ${orderReference} (Status: ${meta.label}).`
  );
  return /* @__PURE__ */ jsxs11(
    EmailLayout,
    {
      previewText: `Order ${orderReference} status updated: ${meta.label}`,
      badge: "Customer Copy \xB7 Order Update",
      heading: meta.headline,
      subheading: `Order Reference: ${orderReference}`,
      audience: "customer",
      supportEmail,
      children: [
        /* @__PURE__ */ jsxs11(Text11, { style: EMAIL_STYLES.paragraph, children: [
          "Hello ",
          customerName,
          ","
        ] }),
        /* @__PURE__ */ jsx11(Text11, { style: EMAIL_STYLES.paragraph, children: meta.message }),
        /* @__PURE__ */ jsxs11(Section11, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx11(Text11, { style: EMAIL_STYLES.sectionLabel, children: "Current Order Status" }),
          /* @__PURE__ */ jsx11(
            Text11,
            {
              style: {
                backgroundColor: meta.pillBg,
                color: meta.pillColor,
                borderRadius: "999px",
                display: "inline-block",
                fontSize: "12px",
                fontWeight: 700,
                margin: "0 0 14px",
                padding: "5px 12px"
              },
              children: meta.label
            }
          ),
          /* @__PURE__ */ jsxs11(Text11, { style: { fontSize: "13px", lineHeight: "1.7", margin: 0, color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx11("strong", { children: "Order Reference:" }),
            " ",
            orderReference,
            /* @__PURE__ */ jsx11("br", {}),
            /* @__PURE__ */ jsx11("strong", { children: "Shipping Method:" }),
            " ",
            shippingLabel,
            /* @__PURE__ */ jsx11("br", {}),
            /* @__PURE__ */ jsx11("strong", { children: "Destination:" }),
            " ",
            addressSummary,
            /* @__PURE__ */ jsx11("br", {}),
            /* @__PURE__ */ jsx11("strong", { children: "Order Total:" }),
            " \xA3",
            Number(totalGbp).toFixed(2)
          ] }),
          trackingNumber ? /* @__PURE__ */ jsxs11(
            Text11,
            {
              style: {
                backgroundColor: "#eef2ff",
                border: "1px solid #c7d2fe",
                borderRadius: "8px",
                color: "#312e81",
                fontSize: "13px",
                lineHeight: "1.6",
                margin: "14px 0 0",
                padding: "10px 14px"
              },
              children: [
                /* @__PURE__ */ jsx11("strong", { children: "Courier Tracking Number:" }),
                " ",
                /* @__PURE__ */ jsx11("span", { style: { fontFamily: "monospace", fontWeight: 700 }, children: trackingNumber })
              ]
            }
          ) : null
        ] }),
        /* @__PURE__ */ jsx11(Section11, { style: { marginTop: "18px" }, children: (() => {
          const orderToken = encodeURIComponent(createSignedOrderContactToken(orderReference));
          const waHref = `${EMAIL_BRAND.siteUrl}/contact/whatsapp?ctx=order&ot=${orderToken}&loc=email`;
          const tgHref = `${EMAIL_BRAND.siteUrl}/contact/telegram?ctx=order&ot=${orderToken}&loc=email`;
          return /* @__PURE__ */ jsxs11(Fragment3, { children: [
            /* @__PURE__ */ jsx11(
              Button9,
              {
                href: `${EMAIL_BRAND.siteUrl}/track-your-order`,
                style: { ...EMAIL_STYLES.primaryButton, marginRight: "10px", marginBottom: "8px" },
                children: "Track Your Order"
              }
            ),
            /* @__PURE__ */ jsx11(
              Button9,
              {
                href: waHref,
                style: { ...EMAIL_STYLES.whatsappButton, marginRight: "10px", marginBottom: "8px" },
                children: "Chat on WhatsApp"
              }
            ),
            /* @__PURE__ */ jsx11(Button9, { href: tgHref, style: EMAIL_STYLES.telegramButton, children: "Message on Telegram" })
          ] });
        })() })
      ]
    }
  );
}

// src/server/email/templates/PasswordResetEmail.tsx
import { Button as Button10, Section as Section12, Text as Text12 } from "@react-email/components";
import { jsx as jsx12, jsxs as jsxs12 } from "react/jsx-runtime";
function PasswordResetEmail({
  recipientName,
  resetUrl,
  supportEmail
}) {
  return /* @__PURE__ */ jsxs12(
    EmailLayout,
    {
      previewText: "Reset your Shroom Bros UK password",
      badge: "Account Security",
      heading: "Password Reset Request",
      audience: "customer",
      supportEmail,
      children: [
        /* @__PURE__ */ jsxs12(Text12, { style: EMAIL_STYLES.paragraph, children: [
          "Hello ",
          recipientName,
          ","
        ] }),
        /* @__PURE__ */ jsxs12(Text12, { style: EMAIL_STYLES.paragraph, children: [
          "We received a request to reset the password for your ",
          /* @__PURE__ */ jsx12("strong", { children: "Shroom Bros UK" }),
          " ",
          "account. Use the secure button below to choose a new password."
        ] }),
        /* @__PURE__ */ jsx12(Section12, { style: { margin: "20px 0" }, children: /* @__PURE__ */ jsx12(Button10, { href: resetUrl, style: EMAIL_STYLES.primaryButton, children: "Reset Password" }) }),
        /* @__PURE__ */ jsx12(Text12, { style: EMAIL_STYLES.mutedParagraph, children: "If you did not request a password reset, you can safely ignore this message\u2014your password will remain unchanged." })
      ]
    }
  );
}

// src/server/email/templates/WholesaleProformaInvoiceEmail.tsx
import { Button as Button11, Section as Section13, Text as Text13 } from "@react-email/components";
import { jsx as jsx13, jsxs as jsxs13 } from "react/jsx-runtime";
function fmt3(amount) {
  return `\xA3${Number(amount).toFixed(2)}`;
}
function WholesaleProformaInvoiceEmail({
  invoiceNumber,
  buyerName,
  buyerEmail,
  buyerNotes,
  issuedAtFormatted,
  validUntilFormatted,
  totalUnits,
  retailSubtotalGbp,
  tierSavingsGbp,
  grandTotalGbp,
  resumeUrl,
  items,
  audience = "customer",
  supportEmail = EMAIL_BRAND.supportEmail
}) {
  const isAdmin = audience === "admin";
  return /* @__PURE__ */ jsxs13(
    EmailLayout,
    {
      previewText: `Proforma Invoice ${invoiceNumber} \u2014 ${fmt3(grandTotalGbp)} (${totalUnits} units)`,
      badge: isAdmin ? "Admin Copy \xB7 Wholesale Invoice Lead" : "Proforma Invoice",
      heading: `Proforma Invoice \xB7 ${invoiceNumber}`,
      subheading: `Issued ${issuedAtFormatted} \xB7 Valid until ${validUntilFormatted}`,
      audience,
      supportEmail,
      children: [
        /* @__PURE__ */ jsx13(Text13, { style: EMAIL_STYLES.paragraph, children: isAdmin ? `A buyer (${buyerName || "Wholesale Customer"} \xB7 ${buyerEmail}) requested a copy of Proforma Invoice ${invoiceNumber} and asked Shroom Bros UK to follow up.` : `Hello ${buyerName || "there"}, here is your Shroom Bros UK Proforma Invoice for your selected wholesale items. This is a price quote and order summary (not a payment receipt).` }),
        /* @__PURE__ */ jsxs13(Section13, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsxs13(Text13, { style: EMAIL_STYLES.sectionLabel, children: [
            "Selected Products (",
            items.length,
            " line",
            items.length === 1 ? "" : "s",
            " \xB7 ",
            totalUnits,
            " units)"
          ] }),
          /* @__PURE__ */ jsxs13(
            "table",
            {
              width: "100%",
              cellPadding: 0,
              cellSpacing: 0,
              style: { borderCollapse: "collapse", fontSize: "12px", color: EMAIL_BRAND.body },
              children: [
                /* @__PURE__ */ jsx13("thead", { children: /* @__PURE__ */ jsxs13("tr", { children: [
                  /* @__PURE__ */ jsx13(
                    "th",
                    {
                      align: "left",
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "0 0 8px",
                        fontSize: "11px",
                        color: EMAIL_BRAND.muted,
                        textTransform: "uppercase"
                      },
                      children: "Item & Variant"
                    }
                  ),
                  /* @__PURE__ */ jsx13(
                    "th",
                    {
                      align: "right",
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "0 0 8px",
                        fontSize: "11px",
                        color: EMAIL_BRAND.muted,
                        textTransform: "uppercase"
                      },
                      children: "Line Total"
                    }
                  )
                ] }) }),
                /* @__PURE__ */ jsx13("tbody", { children: items.map((line, i) => /* @__PURE__ */ jsxs13("tr", { children: [
                  /* @__PURE__ */ jsxs13(
                    "td",
                    {
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "9px 8px 9px 0"
                      },
                      children: [
                        /* @__PURE__ */ jsx13("strong", { style: { color: EMAIL_BRAND.ink }, children: line.name }),
                        /* @__PURE__ */ jsx13("br", {}),
                        /* @__PURE__ */ jsxs13("span", { style: { color: EMAIL_BRAND.muted }, children: [
                          "SKU: ",
                          line.sku,
                          " \xB7 ",
                          line.variantLabel,
                          " \xB7 Qty ",
                          line.quantity,
                          " \xD7",
                          " ",
                          fmt3(line.unitPriceGbp),
                          line.discountPercent > 0 ? ` (${line.tierLabel}, -${line.discountPercent}%)` : ""
                        ] })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsx13(
                    "td",
                    {
                      align: "right",
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "9px 0",
                        fontWeight: 700,
                        color: EMAIL_BRAND.ink,
                        whiteSpace: "nowrap"
                      },
                      children: fmt3(line.lineTotalGbp)
                    }
                  )
                ] }, `${line.sku}-${i}`)) })
              ]
            }
          ),
          /* @__PURE__ */ jsx13(
            "table",
            {
              width: "100%",
              cellPadding: 0,
              cellSpacing: 0,
              style: { marginTop: "12px", fontSize: "13px", color: EMAIL_BRAND.body },
              children: /* @__PURE__ */ jsxs13("tbody", { children: [
                /* @__PURE__ */ jsxs13("tr", { children: [
                  /* @__PURE__ */ jsx13("td", { style: { padding: "3px 0", color: EMAIL_BRAND.muted }, children: "Retail Subtotal" }),
                  /* @__PURE__ */ jsx13("td", { align: "right", style: { padding: "3px 0" }, children: fmt3(retailSubtotalGbp) })
                ] }),
                tierSavingsGbp > 0 ? /* @__PURE__ */ jsxs13("tr", { children: [
                  /* @__PURE__ */ jsx13("td", { style: { padding: "3px 0", color: "#047857", fontWeight: 700 }, children: "Wholesale Tier Savings" }),
                  /* @__PURE__ */ jsxs13("td", { align: "right", style: { padding: "3px 0", color: "#047857", fontWeight: 700 }, children: [
                    "-",
                    fmt3(tierSavingsGbp)
                  ] })
                ] }) : null,
                /* @__PURE__ */ jsxs13("tr", { children: [
                  /* @__PURE__ */ jsx13("td", { style: { padding: "3px 0", color: EMAIL_BRAND.muted }, children: "Shipping" }),
                  /* @__PURE__ */ jsx13("td", { align: "right", style: { padding: "3px 0" }, children: grandTotalGbp > 500 ? "Free UK Priority (over \xA3500)" : "Calculated at checkout" })
                ] }),
                /* @__PURE__ */ jsxs13("tr", { children: [
                  /* @__PURE__ */ jsx13(
                    "td",
                    {
                      style: {
                        padding: "10px 0 0",
                        borderTop: `1px solid ${EMAIL_BRAND.border}`,
                        fontSize: "15px",
                        fontWeight: 700,
                        color: EMAIL_BRAND.ink
                      },
                      children: "Estimated Total (GBP)"
                    }
                  ),
                  /* @__PURE__ */ jsx13(
                    "td",
                    {
                      align: "right",
                      style: {
                        padding: "10px 0 0",
                        borderTop: `1px solid ${EMAIL_BRAND.border}`,
                        fontSize: "16px",
                        fontWeight: 700,
                        color: EMAIL_BRAND.primary
                      },
                      children: fmt3(grandTotalGbp)
                    }
                  )
                ] })
              ] })
            }
          )
        ] }),
        buyerNotes ? /* @__PURE__ */ jsxs13(Text13, { style: EMAIL_STYLES.mutedParagraph, children: [
          /* @__PURE__ */ jsx13("strong", { children: "Notes:" }),
          " ",
          buyerNotes
        ] }) : null,
        /* @__PURE__ */ jsxs13(Text13, { style: EMAIL_STYLES.mutedParagraph, children: [
          "Prices valid until ",
          /* @__PURE__ */ jsx13("strong", { children: validUntilFormatted }),
          " (subject to stock availability). Pay with Cryptocurrency at checkout for an extra ",
          /* @__PURE__ */ jsx13("strong", { children: "5% OFF" }),
          "."
        ] }),
        /* @__PURE__ */ jsx13(Section13, { style: { marginTop: "16px" }, children: /* @__PURE__ */ jsx13(Button11, { href: resumeUrl, style: EMAIL_STYLES.primaryButton, children: "Resume Your Wholesale Order" }) })
      ]
    }
  );
}

// src/server/email/emailService.ts
var memoryOutboxStore = /* @__PURE__ */ new Map();
async function renderTemplateToHtmlAndText(templateId, props) {
  let element;
  switch (templateId) {
    case "contact-support-notification":
      element = React.createElement(
        ContactSupportNotificationEmail,
        props
      );
      break;
    case "contact-customer-acknowledgement":
      element = React.createElement(
        ContactCustomerAcknowledgementEmail,
        props
      );
      break;
    case "order-customer-confirmation":
      element = React.createElement(
        OrderCustomerConfirmationEmail,
        props
      );
      break;
    case "order-admin-notification":
      element = React.createElement(
        OrderAdminNotificationEmail,
        props
      );
      break;
    case "order-status-update":
      element = React.createElement(
        OrderStatusUpdateEmail,
        props
      );
      break;
    case "wholesale-proforma-invoice":
      element = React.createElement(
        WholesaleProformaInvoiceEmail,
        props
      );
      break;
    case "newsletter-confirmation":
      element = React.createElement(
        NewsletterConfirmationEmail,
        props
      );
      break;
    case "newsletter-admin-notification":
      element = React.createElement(
        NewsletterAdminNotificationEmail,
        props
      );
      break;
    case "password-reset":
      element = React.createElement(
        PasswordResetEmail,
        props
      );
      break;
    case "email-verification":
      element = React.createElement(
        EmailVerificationEmail,
        props
      );
      break;
    case "admin-product-review":
      element = React.createElement(
        AdminProductReviewEmail,
        props
      );
      break;
    case "admin-account-notification":
      element = React.createElement(
        AdminAccountNotificationEmail,
        props
      );
      break;
  }
  const [html, text2] = await Promise.all([
    render(element),
    render(element, { plainText: true })
  ]);
  return { html, text: text2 };
}
async function findOutboxByEventId(eventId, useMemoryOnly) {
  const db = useMemoryOnly ? null : getDb();
  if (!db) {
    return memoryOutboxStore.get(eventId) ?? null;
  }
  const rows = await db.select().from(emailOutbox).where(eq2(emailOutbox.eventId, eventId)).limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    eventId: row.eventId,
    recipient: row.recipient,
    sender: row.sender,
    subject: row.subject,
    templateId: row.templateId,
    deliveryStatus: row.deliveryStatus,
    resendMessageId: row.resendMessageId ?? null,
    retryCount: row.retryCount,
    failureReason: row.failureReason ?? null,
    payload: row.payload,
    persistedToDatabase: true,
    lastAttemptAt: row.lastAttemptAt ? row.lastAttemptAt.toISOString() : null
  };
}
async function upsertOutboxRecord(record, useMemoryOnly) {
  const db = useMemoryOnly ? null : getDb();
  if (!db) {
    memoryOutboxStore.set(record.eventId, {
      ...record,
      persistedToDatabase: false,
      lastAttemptAt: record.lastAttemptAt ? record.lastAttemptAt.toISOString() : null
    });
    return false;
  }
  await db.insert(emailOutbox).values({
    eventId: record.eventId,
    recipient: record.recipient,
    sender: record.sender,
    subject: record.subject,
    templateId: record.templateId,
    deliveryStatus: record.deliveryStatus,
    resendMessageId: record.resendMessageId,
    retryCount: record.retryCount,
    failureReason: record.failureReason,
    payload: record.payload,
    lastAttemptAt: record.lastAttemptAt
  }).onConflictDoUpdate({
    target: emailOutbox.eventId,
    set: {
      deliveryStatus: record.deliveryStatus,
      resendMessageId: record.resendMessageId,
      retryCount: record.retryCount,
      failureReason: record.failureReason,
      lastAttemptAt: record.lastAttemptAt
    }
  });
  return true;
}
async function dispatchTransactionalEmail(params, transportOptions) {
  const useMemoryOnly = Boolean(transportOptions?.useMemoryOutboxForTest);
  const existing = await findOutboxByEventId(params.eventId, useMemoryOnly);
  if (existing && existing.deliveryStatus === "SENT") {
    return {
      eventId: existing.eventId,
      deliveryStatus: "SENT",
      resendMessageId: existing.resendMessageId,
      deduplicated: true,
      persistedToDatabase: existing.persistedToDatabase,
      failureReason: null
    };
  }
  const config = getEmailConfigStatus();
  const senderAddress = config.emailFrom;
  const senderClient = transportOptions?.senderOverride ?? getResendClient();
  const priorRetries = existing?.retryCount ?? 0;
  let rendered;
  try {
    rendered = await renderTemplateToHtmlAndText(params.templateId, params.templateProps);
  } catch (renderErr) {
    const reason = renderErr instanceof Error ? renderErr.message : "Email template rendering failed.";
    const persisted2 = await upsertOutboxRecord(
      {
        eventId: params.eventId,
        recipient: params.recipient,
        sender: senderAddress,
        subject: params.subject,
        templateId: params.templateId,
        deliveryStatus: "FAILED",
        resendMessageId: null,
        retryCount: priorRetries + 1,
        failureReason: reason,
        payload: params.templateProps,
        lastAttemptAt: /* @__PURE__ */ new Date()
      },
      useMemoryOnly
    );
    return {
      eventId: params.eventId,
      deliveryStatus: "FAILED",
      resendMessageId: null,
      deduplicated: false,
      persistedToDatabase: persisted2,
      failureReason: reason
    };
  }
  let persisted = await upsertOutboxRecord(
    {
      eventId: params.eventId,
      recipient: params.recipient,
      sender: senderAddress,
      subject: params.subject,
      templateId: params.templateId,
      deliveryStatus: "QUEUED",
      resendMessageId: existing?.resendMessageId ?? null,
      retryCount: priorRetries,
      failureReason: null,
      payload: params.templateProps,
      lastAttemptAt: /* @__PURE__ */ new Date()
    },
    useMemoryOnly
  );
  if (!senderClient) {
    const reason = config.reasonIfDisabled ?? "Resend email transport is not configured.";
    persisted = await upsertOutboxRecord(
      {
        eventId: params.eventId,
        recipient: params.recipient,
        sender: senderAddress,
        subject: params.subject,
        templateId: params.templateId,
        deliveryStatus: "SKIPPED_UNCONFIGURED",
        resendMessageId: null,
        retryCount: priorRetries,
        failureReason: reason,
        payload: params.templateProps,
        lastAttemptAt: /* @__PURE__ */ new Date()
      },
      useMemoryOnly
    );
    return {
      eventId: params.eventId,
      deliveryStatus: "SKIPPED_UNCONFIGURED",
      resendMessageId: null,
      deduplicated: false,
      persistedToDatabase: persisted,
      failureReason: reason
    };
  }
  try {
    const response = await senderClient.emails.send(
      {
        from: senderAddress,
        to: params.recipient,
        subject: params.subject,
        html: rendered.html,
        text: rendered.text,
        replyTo: params.replyTo,
        attachments: params.attachments
      },
      { idempotencyKey: params.eventId }
    );
    if (response.error) {
      const failureReason = response.error.message || "Resend API rejected delivery request.";
      persisted = await upsertOutboxRecord(
        {
          eventId: params.eventId,
          recipient: params.recipient,
          sender: senderAddress,
          subject: params.subject,
          templateId: params.templateId,
          deliveryStatus: "FAILED",
          resendMessageId: null,
          retryCount: priorRetries + 1,
          failureReason,
          payload: params.templateProps,
          lastAttemptAt: /* @__PURE__ */ new Date()
        },
        useMemoryOnly
      );
      return {
        eventId: params.eventId,
        deliveryStatus: "FAILED",
        resendMessageId: null,
        deduplicated: false,
        persistedToDatabase: persisted,
        failureReason
      };
    }
    const messageId = response.data?.id ?? null;
    persisted = await upsertOutboxRecord(
      {
        eventId: params.eventId,
        recipient: params.recipient,
        sender: senderAddress,
        subject: params.subject,
        templateId: params.templateId,
        deliveryStatus: "SENT",
        resendMessageId: messageId,
        retryCount: priorRetries,
        failureReason: null,
        payload: params.templateProps,
        lastAttemptAt: /* @__PURE__ */ new Date()
      },
      useMemoryOnly
    );
    return {
      eventId: params.eventId,
      deliveryStatus: "SENT",
      resendMessageId: messageId,
      deduplicated: false,
      persistedToDatabase: persisted,
      failureReason: null
    };
  } catch (err) {
    const failureReason = err instanceof Error ? err.message : "Unexpected Resend transport error.";
    persisted = await upsertOutboxRecord(
      {
        eventId: params.eventId,
        recipient: params.recipient,
        sender: senderAddress,
        subject: params.subject,
        templateId: params.templateId,
        deliveryStatus: "FAILED",
        resendMessageId: null,
        retryCount: priorRetries + 1,
        failureReason,
        payload: params.templateProps,
        lastAttemptAt: /* @__PURE__ */ new Date()
      },
      useMemoryOnly
    );
    return {
      eventId: params.eventId,
      deliveryStatus: "FAILED",
      resendMessageId: null,
      deduplicated: false,
      persistedToDatabase: persisted,
      failureReason
    };
  }
}
async function retryFailedOutboxEmails(transportOptions) {
  const maxRetries = transportOptions?.maxRetries ?? 3;
  const targetEventId = transportOptions?.eventId?.trim();
  const useMemoryOnly = Boolean(transportOptions?.useMemoryOutboxForTest);
  const db = useMemoryOnly ? null : getDb();
  let candidates = [];
  if (!db) {
    candidates = Array.from(memoryOutboxStore.values()).filter(
      (item) => (item.deliveryStatus === "FAILED" || item.deliveryStatus === "QUEUED") && item.retryCount < maxRetries && (!targetEventId || item.eventId === targetEventId)
    );
  } else {
    const rows = await db.select().from(emailOutbox).where(inArray2(emailOutbox.deliveryStatus, ["FAILED", "QUEUED"]));
    candidates = rows.filter(
      (row) => row.retryCount < maxRetries && (!targetEventId || row.eventId === targetEventId)
    ).map((row) => ({
      eventId: row.eventId,
      recipient: row.recipient,
      sender: row.sender,
      subject: row.subject,
      templateId: row.templateId,
      deliveryStatus: row.deliveryStatus,
      resendMessageId: row.resendMessageId ?? null,
      retryCount: row.retryCount,
      failureReason: row.failureReason ?? null,
      payload: row.payload,
      persistedToDatabase: true,
      lastAttemptAt: row.lastAttemptAt ? row.lastAttemptAt.toISOString() : null
    }));
  }
  const results = [];
  for (const candidate of candidates) {
    const outcome = await dispatchTransactionalEmail(
      {
        eventId: candidate.eventId,
        recipient: candidate.recipient,
        subject: candidate.subject,
        templateId: candidate.templateId,
        templateProps: candidate.payload
      },
      transportOptions
    );
    results.push(outcome);
  }
  return results;
}
async function listOutboxRecords(options) {
  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 200);
  const useMemoryOnly = Boolean(options?.useMemoryOutboxForTest);
  const db = useMemoryOnly ? null : getDb();
  if (!db) {
    return Array.from(memoryOutboxStore.values()).slice(0, limit);
  }
  const rows = await db.select().from(emailOutbox).limit(limit);
  return rows.map((row) => ({
    eventId: row.eventId,
    recipient: row.recipient,
    sender: row.sender,
    subject: row.subject,
    templateId: row.templateId,
    deliveryStatus: row.deliveryStatus,
    resendMessageId: row.resendMessageId ?? null,
    retryCount: row.retryCount,
    failureReason: row.failureReason ?? null,
    payload: row.payload,
    persistedToDatabase: true,
    lastAttemptAt: row.lastAttemptAt ? row.lastAttemptAt.toISOString() : null
  }));
}
async function sendContactFormEmails(params, transportOptions) {
  const { supportEmail } = getEmailConfigStatus();
  const [supportNotification, customerAcknowledgement] = await Promise.all([
    dispatchTransactionalEmail(
      {
        eventId: `contact-support:${params.referenceCode}`,
        recipient: supportEmail,
        subject: `[Shroom Bros UK Inquiry] ${params.topic} (${params.referenceCode})`,
        templateId: "contact-support-notification",
        replyTo: params.email,
        templateProps: {
          referenceCode: params.referenceCode,
          senderName: params.name,
          senderEmail: params.email,
          topic: params.topic,
          message: params.message
        }
      },
      transportOptions
    ),
    dispatchTransactionalEmail(
      {
        eventId: `contact-ack:${params.referenceCode}`,
        recipient: params.email,
        subject: `We received your Shroom Bros UK inquiry (${params.referenceCode})`,
        templateId: "contact-customer-acknowledgement",
        replyTo: supportEmail,
        templateProps: {
          referenceCode: params.referenceCode,
          customerName: params.name,
          topic: params.topic,
          message: params.message,
          supportEmail
        }
      },
      transportOptions
    )
  ]);
  return { supportNotification, customerAcknowledgement };
}
async function sendOrderEmails(params, transportOptions) {
  const { supportEmail } = getEmailConfigStatus();
  const [adminNotification, customerConfirmation] = await Promise.all([
    dispatchTransactionalEmail(
      {
        eventId: `order-admin:${params.orderReference}`,
        recipient: supportEmail,
        subject: `[New Order] ${params.orderReference} \u2014 \xA3${params.totalGbp.toFixed(2)} (${params.customerName})`,
        templateId: "order-admin-notification",
        replyTo: params.customerEmail,
        templateProps: {
          orderReference: params.orderReference,
          orderCreatedAt: params.orderCreatedAt ?? (/* @__PURE__ */ new Date()).toISOString(),
          customerName: params.customerName,
          customerEmail: params.customerEmail,
          customerPhone: params.customerPhone,
          addressLine1: params.addressLine1,
          city: params.city,
          postcode: params.postcode,
          country: params.country,
          shippingMethod: params.shippingMethod,
          shippingLabel: params.shippingLabel,
          shippingGbp: params.shippingGbp,
          subtotalGbp: params.subtotalGbp,
          bulkSavingsGbp: params.bulkSavingsGbp ?? 0,
          seasonalDiscountGbp: params.seasonalDiscountGbp ?? 0,
          seasonalPromoLabel: params.seasonalPromoLabel ?? null,
          cryptoDiscountGbp: params.cryptoDiscountGbp ?? 0,
          totalGbp: params.totalGbp,
          paymentMethod: params.paymentMethod,
          items: params.items,
          customerNotes: params.customerNotes ?? "",
          excludeFromSocialProof: Boolean(params.excludeFromSocialProof)
        }
      },
      transportOptions
    ),
    dispatchTransactionalEmail(
      {
        eventId: `order-customer:${params.orderReference}`,
        recipient: params.customerEmail,
        subject: `Order Confirmation \xB7 ${params.orderReference} \u2014 Shroom Bros UK`,
        templateId: "order-customer-confirmation",
        replyTo: supportEmail,
        templateProps: {
          orderReference: params.orderReference,
          customerName: params.customerName,
          customerEmail: params.customerEmail,
          addressLine1: params.addressLine1,
          city: params.city,
          postcode: params.postcode,
          country: params.country,
          shippingLabel: params.shippingLabel,
          shippingGbp: params.shippingGbp,
          subtotalGbp: params.subtotalGbp,
          cryptoDiscountGbp: params.cryptoDiscountGbp ?? 0,
          totalGbp: params.totalGbp,
          paymentMethod: params.paymentMethod,
          items: params.items,
          customerNotes: params.customerNotes ?? "",
          supportEmail
        }
      },
      transportOptions
    )
  ]);
  return { adminNotification, customerConfirmation };
}
var ORDER_STATUS_SUBJECT_LABELS = {
  PENDING_PAYMENT: "Pending Payment",
  PAID: "Payment Confirmed",
  PROCESSING: "Processing & Packing",
  SHIPPED: "Shipped / Dispatched",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled"
};
async function sendOrderStatusUpdateEmail(params, transportOptions) {
  const { supportEmail } = getEmailConfigStatus();
  const statusLabel = ORDER_STATUS_SUBJECT_LABELS[params.newStatus] ?? params.newStatus;
  return dispatchTransactionalEmail(
    {
      eventId: `order-status:${params.orderReference}:${params.newStatus}:${Date.now()}`,
      recipient: params.customerEmail,
      subject: `Order ${params.orderReference} Update: ${statusLabel} \u2014 Shroom Bros UK`,
      templateId: "order-status-update",
      replyTo: supportEmail,
      templateProps: {
        orderReference: params.orderReference,
        customerName: params.customerName,
        previousStatus: params.previousStatus,
        newStatus: params.newStatus,
        shippingLabel: params.shippingLabel,
        trackingNumber: params.trackingNumber ?? "",
        addressSummary: params.addressSummary,
        totalGbp: params.totalGbp,
        supportEmail
      }
    },
    transportOptions
  );
}
async function sendWholesaleProformaInvoiceEmail(params, transportOptions) {
  const { supportEmail } = getEmailConfigStatus();
  const attachments = params.pdfBuffer && params.pdfFilename ? [{ filename: params.pdfFilename, content: params.pdfBuffer }] : void 0;
  const buyerDispatch = await dispatchTransactionalEmail(
    {
      eventId: `wholesale-invoice-buyer:${params.invoiceNumber}`,
      recipient: params.buyerEmail,
      subject: `Your proforma invoice ${params.invoiceNumber} from Shroom Bros UK`,
      templateId: "wholesale-proforma-invoice",
      replyTo: supportEmail,
      attachments,
      templateProps: {
        ...params,
        pdfBuffer: void 0,
        audience: "customer",
        supportEmail
      }
    },
    transportOptions
  );
  let adminDispatch;
  if (params.copyToStore) {
    adminDispatch = await dispatchTransactionalEmail(
      {
        eventId: `wholesale-invoice-admin:${params.invoiceNumber}`,
        recipient: supportEmail,
        subject: `[Wholesale Invoice Lead] ${params.invoiceNumber} \u2014 \xA3${params.grandTotalGbp.toFixed(2)}`,
        templateId: "wholesale-proforma-invoice",
        replyTo: params.buyerEmail,
        attachments,
        templateProps: {
          ...params,
          pdfBuffer: void 0,
          audience: "admin",
          supportEmail
        }
      },
      transportOptions
    );
  }
  return { buyerDispatch, adminDispatch };
}
async function sendNewsletterConfirmationEmail(params, transportOptions) {
  const { supportEmail } = getEmailConfigStatus();
  const [customerCopy] = await Promise.all([
    dispatchTransactionalEmail(
      {
        eventId: `newsletter-confirm:${params.subscriberId}`,
        recipient: params.email,
        subject: "Shroom Bros UK \u2014 Newsletter Subscription Confirmed",
        templateId: "newsletter-confirmation",
        replyTo: supportEmail,
        templateProps: {
          subscriberEmail: params.email,
          unsubscribeUrl: params.unsubscribeUrl,
          supportEmail
        }
      },
      transportOptions
    ),
    dispatchTransactionalEmail(
      {
        eventId: `newsletter-admin:${params.subscriberId}`,
        recipient: supportEmail,
        subject: `[New Subscriber] ${params.email}`,
        templateId: "newsletter-admin-notification",
        replyTo: params.email,
        templateProps: {
          subscriberEmail: params.email,
          consentSource: params.consentSource ?? "storefront",
          subscribedAt: (/* @__PURE__ */ new Date()).toISOString()
        }
      },
      transportOptions
    )
  ]);
  return customerCopy;
}
async function sendPasswordResetEmail(params, transportOptions) {
  const { supportEmail } = getEmailConfigStatus();
  return dispatchTransactionalEmail(
    {
      eventId: `password-reset:${params.userId}:${params.tokenSuffix}`,
      recipient: params.email,
      subject: "Reset your Shroom Bros UK password",
      templateId: "password-reset",
      replyTo: supportEmail,
      templateProps: {
        recipientName: params.recipientName,
        resetUrl: params.resetUrl,
        supportEmail
      }
    },
    transportOptions
  );
}
async function sendEmailVerificationEmail(params, transportOptions) {
  const { supportEmail } = getEmailConfigStatus();
  return dispatchTransactionalEmail(
    {
      eventId: `email-verify:${params.userId}:${params.tokenSuffix}`,
      recipient: params.email,
      subject: "Verify your Shroom Bros UK email address",
      templateId: "email-verification",
      replyTo: supportEmail,
      templateProps: {
        recipientName: params.recipientName,
        verificationUrl: params.verificationUrl,
        supportEmail
      }
    },
    transportOptions
  );
}
async function sendAdminProductReviewNotification(params, transportOptions) {
  const { supportEmail } = getEmailConfigStatus();
  return dispatchTransactionalEmail(
    {
      eventId: `admin-review:${params.auditEventId}`,
      recipient: params.recipientEmail ?? supportEmail,
      subject: `[Governance] ${params.sku} transitioned to ${params.toState}`,
      templateId: "admin-product-review",
      templateProps: {
        productId: params.productId,
        productName: params.productName,
        sku: params.sku,
        action: params.action,
        fromState: params.fromState,
        toState: params.toState,
        actorRole: params.actorRole,
        reason: params.reason
      }
    },
    transportOptions
  );
}
async function sendAdminAccountNotification(params, transportOptions) {
  const { supportEmail } = getEmailConfigStatus();
  return dispatchTransactionalEmail(
    {
      eventId: `admin-account:${params.eventKey}`,
      recipient: supportEmail,
      subject: `[RBAC] Staff role updated for ${params.targetEmail}`,
      templateId: "admin-account-notification",
      templateProps: {
        targetEmail: params.targetEmail,
        assignedRole: params.assignedRole,
        assignedByEmail: params.assignedByEmail,
        timestamp: params.timestamp
      }
    },
    transportOptions
  );
}

// src/server/auth.ts
function cleanEnvValue2(raw) {
  const trimmed = raw?.trim() ?? "";
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2 || trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}
function isAuthSecretConfigured() {
  const secret = cleanEnvValue2(process.env.BETTER_AUTH_SECRET);
  return secret.length >= 32 && !secret.includes("MY_BETTER_AUTH_SECRET") && !secret.includes("REPLACE_WITH");
}
function isDeployedVercelRuntime() {
  return process.env.VERCEL === "1" || process.env.VERCEL_ENV === "preview" || process.env.VERCEL_ENV === "production";
}
function normalizeOriginCandidate(raw, isHostOnly = false) {
  const trimmed = cleanEnvValue2(raw);
  if (!trimmed || trimmed.startsWith("MY_") || trimmed.includes("REPLACE_WITH")) {
    return null;
  }
  const withScheme = !/^https?:\/\//i.test(trimmed) && (isHostOnly || !trimmed.includes("://")) ? `https://${trimmed}` : trimmed;
  try {
    return new URL(withScheme).origin;
  } catch {
    return null;
  }
}
function resolveBetterAuthBaseUrl() {
  const explicitAuth = normalizeOriginCandidate(process.env.BETTER_AUTH_URL);
  if (explicitAuth) return explicitAuth;
  const explicitApp = normalizeOriginCandidate(process.env.APP_URL);
  if (explicitApp) return explicitApp;
  const vercelUrl = normalizeOriginCandidate(process.env.VERCEL_URL, true);
  if (vercelUrl) return vercelUrl;
  if (isDeployedVercelRuntime()) {
    return "https://shroombros.uk";
  }
  return "http://localhost:3000";
}
function getAuthReadinessStatus() {
  const databaseConfigured = isDatabaseConfigured();
  const secretConfigured = isAuthSecretConfigured();
  const baseUrl = resolveBetterAuthBaseUrl();
  const invalidLocalhostOnVercel = isDeployedVercelRuntime() && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(baseUrl);
  const configured = databaseConfigured && secretConfigured && !invalidLocalhostOnVercel;
  let reasonIfDisabled;
  if (!databaseConfigured) {
    reasonIfDisabled = "Neon DATABASE_URL is not configured.";
  } else if (!secretConfigured) {
    reasonIfDisabled = "BETTER_AUTH_SECRET (minimum 32 characters) is not configured.";
  } else if (invalidLocalhostOnVercel) {
    reasonIfDisabled = "BETTER_AUTH_URL / APP_URL must not point to localhost in a deployed Vercel environment.";
  }
  return {
    provider: "better-auth",
    configured,
    databaseConfigured,
    secretConfigured,
    baseUrl,
    reasonIfDisabled
  };
}
function buildAuthInstance() {
  const db = getDb();
  const readiness = getAuthReadinessStatus();
  if (!db || !readiness.configured) {
    return null;
  }
  const baseURL = readiness.baseUrl;
  const isProd = process.env.NODE_ENV === "production";
  const useHttpsCookies = isProd || baseURL.startsWith("https://");
  const trustedOriginsSet = /* @__PURE__ */ new Set([
    baseURL,
    "https://www.shroombros.uk",
    "https://shroombros.uk"
  ]);
  if (!isDeployedVercelRuntime() && !isProd) {
    trustedOriginsSet.add("http://localhost:3000");
    trustedOriginsSet.add("http://127.0.0.1:3000");
  }
  for (const [candidate, hostOnly] of [
    [process.env.APP_URL, false],
    [process.env.BETTER_AUTH_URL, false],
    [process.env.VERCEL_URL, true],
    [process.env.VERCEL_BRANCH_URL, true]
  ]) {
    const origin = normalizeOriginCandidate(candidate, hostOnly);
    if (origin) {
      trustedOriginsSet.add(origin);
    }
  }
  return betterAuth({
    appName: "Shroom Bros UK",
    baseURL,
    basePath: "/api/auth",
    secret: cleanEnvValue2(process.env.BETTER_AUTH_SECRET),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: schema_exports,
      usePlural: true
    }),
    trustedOrigins: Array.from(trustedOriginsSet),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      async sendResetPassword({ user, url, token }) {
        await sendPasswordResetEmail({
          userId: user.id,
          email: user.email,
          recipientName: user.name || user.email,
          resetUrl: url,
          tokenSuffix: token.slice(-12)
        });
      }
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      expiresIn: 60 * 60,
      async sendVerificationEmail({ user, url, token }) {
        await sendEmailVerificationEmail({
          userId: user.id,
          email: user.email,
          recipientName: user.name || user.email,
          verificationUrl: url,
          tokenSuffix: token.slice(-12)
        });
      }
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for", "x-real-ip"]
      },
      useSecureCookies: useHttpsCookies,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        path: "/"
      }
    }
  });
}
var globalAuthCache = globalThis;
function getBetterAuth() {
  if (!isDatabaseConfigured() || !isAuthSecretConfigured()) {
    return null;
  }
  if (!globalAuthCache.__sbBetterAuth) {
    const instance = buildAuthInstance();
    if (!instance) return null;
    globalAuthCache.__sbBetterAuth = instance;
  }
  return globalAuthCache.__sbBetterAuth;
}
async function resolveServerAuthSession(nodeHeaders) {
  const auth = getBetterAuth();
  const db = getDb();
  if (!auth || !db) {
    return null;
  }
  const sessionResult = await auth.api.getSession({
    headers: fromNodeHeaders(nodeHeaders)
  });
  if (!sessionResult || !sessionResult.user || !sessionResult.session) {
    return null;
  }
  const roleRows = await db.select({ role: staffRoles.role }).from(staffRoles).where(and2(eq3(staffRoles.userId, sessionResult.user.id), eq3(staffRoles.active, true))).limit(1);
  const resolvedRole = roleRows[0]?.role ?? "CUSTOMER";
  return {
    userId: sessionResult.user.id,
    email: sessionResult.user.email,
    name: sessionResult.user.name,
    emailVerified: Boolean(sessionResult.user.emailVerified),
    role: resolvedRole,
    sessionId: sessionResult.session.id
  };
}
async function assignStaffRoleInDb(params) {
  const db = getDb();
  if (!db) {
    return { ok: false, statusCode: 503, error: "Database is not configured." };
  }
  const cleanEmail = params.targetEmail.trim().toLowerCase();
  const now = /* @__PURE__ */ new Date();
  const txResult = await db.transaction(async (tx) => {
    const userRows = await tx.select({ id: users.id, email: users.email, name: users.name }).from(users).where(eq3(users.email, cleanEmail)).limit(1);
    const targetUser = userRows[0];
    if (!targetUser) {
      return {
        ok: false,
        statusCode: 404,
        error: `No registered Better Auth user found for ${cleanEmail}.`
      };
    }
    const currentRoleRows = await tx.select().from(staffRoles).where(eq3(staffRoles.userId, targetUser.id)).limit(1);
    const existingRole = currentRoleRows[0];
    const isCurrentlyActiveOwner = existingRole?.role === "OWNER_ADMIN" && existingRole.active === true;
    const wouldRemoveOwnerPrivilege = isCurrentlyActiveOwner && (!params.active || params.role !== "OWNER_ADMIN");
    if (wouldRemoveOwnerPrivilege) {
      const [{ ownerCount }] = await tx.select({ ownerCount: sql3`count(*)::int` }).from(staffRoles).where(and2(eq3(staffRoles.role, "OWNER_ADMIN"), eq3(staffRoles.active, true)));
      if ((ownerCount ?? 0) <= 1) {
        return {
          ok: false,
          statusCode: 409,
          error: "Cannot revoke or demote the last active OWNER_ADMIN without provisioning another active OWNER_ADMIN first."
        };
      }
    }
    await tx.insert(staffRoles).values({
      userId: targetUser.id,
      role: params.role,
      assignedByUserId: params.assignedByUserId,
      active: params.active,
      assignedAt: now,
      updatedAt: now
    }).onConflictDoUpdate({
      target: staffRoles.userId,
      set: {
        role: params.role,
        assignedByUserId: params.assignedByUserId,
        active: params.active,
        updatedAt: now
      }
    });
    await tx.insert(governanceAuditLog).values({
      entityType: "STAFF",
      entityLabel: targetUser.email,
      productId: null,
      actorUserId: params.assignedByUserId,
      actorEmail: params.assignedByEmail,
      actorRole: "OWNER_ADMIN",
      action: params.active ? "STAFF_ROLE_UPDATED" : "STAFF_ACCESS_DEACTIVATED",
      fromState: null,
      toState: null,
      reason: params.reason?.trim() || `Owner updated role for ${targetUser.email} to ${params.role} (active=${params.active}).`,
      revisionSnapshot: {
        targetUserId: targetUser.id,
        targetEmail: targetUser.email,
        previousRole: existingRole?.role ?? "CUSTOMER",
        previousActive: existingRole?.active ?? false,
        newRole: params.role,
        newActive: params.active
      }
    });
    return { ok: true, targetUser };
  });
  if (!txResult.ok) {
    return txResult;
  }
  let emailNotificationStatus = "SKIPPED_UNCONFIGURED";
  try {
    const emailOutcome = await sendAdminAccountNotification({
      eventKey: `${txResult.targetUser.id}:${params.role}:${now.toISOString()}`,
      targetEmail: txResult.targetUser.email,
      assignedRole: params.active ? params.role : `${params.role} (REVOKED)`,
      assignedByEmail: params.assignedByEmail,
      timestamp: now.toISOString()
    });
    emailNotificationStatus = emailOutcome.deliveryStatus;
  } catch {
    emailNotificationStatus = "FAILED";
  }
  return { ok: true, statusCode: 200, emailNotificationStatus };
}
async function listStaffRolesFromDb() {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  const rows = await db.select({
    userId: staffRoles.userId,
    email: users.email,
    name: users.name,
    role: staffRoles.role,
    active: staffRoles.active,
    assignedAt: staffRoles.assignedAt
  }).from(staffRoles).innerJoin(users, eq3(staffRoles.userId, users.id));
  return rows.map((row) => ({
    userId: row.userId,
    email: row.email,
    name: row.name,
    role: row.role,
    active: row.active,
    assignedAt: row.assignedAt.toISOString()
  }));
}

// src/server/authRbac.ts
var ALL_USER_ROLES = /* @__PURE__ */ new Set([
  "OWNER_ADMIN",
  "COMPLIANCE_REVIEWER",
  "CATALOGUE_MANAGER",
  "CUSTOMER"
]);
var betterAuthSessionResolver = {
  isAuthActive() {
    return getAuthReadinessStatus().configured;
  },
  async resolvePrincipal(req) {
    const session = await resolveServerAuthSession(req.headers);
    if (!session) {
      return null;
    }
    return {
      uid: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
      sessionVerifiedByServer: true
    };
  }
};
function requireServerRoles(allowedRoles, resolver = betterAuthSessionResolver) {
  const allowedSet = new Set(allowedRoles);
  return async (req, res, next) => {
    try {
      if (!resolver.isAuthActive()) {
        res.status(401).json({
          error: "Authentication required.",
          code: "AUTH_NOT_ACTIVE_FAIL_CLOSED",
          message: "Governance and privileged endpoints fail closed until Better Auth and Neon PostgreSQL RBAC are configured."
        });
        return;
      }
      const principal = await resolver.resolvePrincipal(req);
      if (!principal || !principal.sessionVerifiedByServer) {
        res.status(401).json({
          error: "Authenticated staff session required.",
          code: "UNAUTHORIZED"
        });
        return;
      }
      if (!ALL_USER_ROLES.has(principal.role) || !allowedSet.has(principal.role)) {
        res.status(403).json({
          error: "Insufficient permissions for this resource.",
          code: "FORBIDDEN"
        });
        return;
      }
      req.principal = principal;
      next();
    } catch {
      res.status(401).json({
        error: "Authentication verification failed.",
        code: "UNAUTHORIZED"
      });
    }
  };
}

// src/server/env.ts
import fs from "fs";
import path from "path";
function stripSurroundingQuotes(raw) {
  const trimmed = raw?.trim() ?? "";
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2 || trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}
function parseOptionalHttpOrigin(rawValue, varName, isVercel) {
  const cleaned = stripSurroundingQuotes(rawValue);
  if (!cleaned || cleaned === "MY_APP_URL" || cleaned.startsWith("MY_") || cleaned.includes("REPLACE_WITH")) {
    return null;
  }
  const withScheme = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const parsedUrl = new URL(withScheme);
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      if (isVercel) {
        console.warn(`[env] Ignoring invalid ${varName} protocol "${parsedUrl.protocol}".`);
        return null;
      }
      throw new Error(`Invalid ${varName} protocol "${parsedUrl.protocol}". Use http: or https:.`);
    }
    return parsedUrl.origin;
  } catch (err) {
    if (isVercel) {
      console.warn(`[env] Ignoring malformed ${varName} "${cleaned}".`);
      return null;
    }
    if (err instanceof Error && err.message.startsWith("Invalid ")) throw err;
    throw new Error(`Invalid ${varName} "${cleaned}". Expected a valid http(s) URL.`);
  }
}
function validateServerEnv(options) {
  const isVercel = process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
  const rawNodeEnv = stripSurroundingQuotes(process.env.NODE_ENV) || "development";
  const nodeEnv = rawNodeEnv === "production" || rawNodeEnv === "test" || rawNodeEnv === "development" ? rawNodeEnv : isVercel ? "production" : (() => {
    throw new Error(
      `Invalid NODE_ENV "${rawNodeEnv}". Expected "development", "production", or "test".`
    );
  })();
  const rawPort = stripSurroundingQuotes(process.env.PORT) || "3000";
  const parsedPort = Number(rawPort);
  const port = Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535 ? parsedPort : isVercel ? 3e3 : (() => {
    throw new Error(`Invalid PORT "${rawPort}". Expected an integer between 1 and 65535.`);
  })();
  const appOrigin = parseOptionalHttpOrigin(process.env.APP_URL, "APP_URL", isVercel);
  const betterAuthOrigin = parseOptionalHttpOrigin(
    process.env.BETTER_AUTH_URL,
    "BETTER_AUTH_URL",
    isVercel
  );
  const isProduction = nodeEnv === "production";
  if (options?.requireStandaloneDist && isProduction && !isVercel && options.projectRootDir) {
    const distDir = path.resolve(options.projectRootDir, "dist");
    const distIndex = path.join(distDir, "index.html");
    if (!fs.existsSync(distIndex)) {
      throw new Error(
        `Missing production frontend build at "${distIndex}". Run "npm run build" before starting standalone server.`
      );
    }
  }
  return {
    port,
    nodeEnv,
    isProduction,
    isVercel,
    appOrigin,
    betterAuthOrigin
  };
}

// src/server/rateLimit.ts
var rateLimitStores = /* @__PURE__ */ new Map();
function extractClientIp(req) {
  const forwarded = req.header("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.ip || req.socket?.remoteAddress || "unknown";
}
function createRateLimitMiddleware(options) {
  let store = rateLimitStores.get(options.bucketName);
  if (!store) {
    store = /* @__PURE__ */ new Map();
    rateLimitStores.set(options.bucketName, store);
  }
  return (req, res, next) => {
    const clientIp = extractClientIp(req);
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const bucket = store.get(clientIp) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);
    res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
    if (bucket.timestamps.length >= options.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1e3));
      res.setHeader("X-RateLimit-Remaining", "0");
      res.setHeader("Retry-After", String(retryAfterSec));
      res.status(429).json({
        error: "Too many requests. Please wait before trying again.",
        code: "RATE_LIMITED",
        retryAfterSeconds: retryAfterSec
      });
      return;
    }
    bucket.timestamps.push(now);
    store.set(clientIp, bucket);
    res.setHeader(
      "X-RateLimit-Remaining",
      String(Math.max(0, options.maxRequests - bucket.timestamps.length))
    );
    next();
  };
}

// src/server/repositories/adminRepository.ts
import crypto3 from "crypto";
import { and as and3, asc as asc2, desc as desc2, eq as eq4, gte, ilike as ilike2, inArray as inArray3, lte, or as or2, sql as sql4 } from "drizzle-orm";
function assertDbConfigured() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  return db;
}
async function getAdminOverviewMetrics() {
  const db = assertDbConfigured();
  const [stateCounts, invMetrics, recentRows, orderMetrics] = await Promise.all([
    db.select({
      workflowState: products.workflowState,
      archived: products.archived,
      count: sql4`count(*)::int`
    }).from(products).groupBy(products.workflowState, products.archived),
    db.select({
      totalInventoryItems: sql4`count(*)::int`,
      totalUnitsOnHand: sql4`coalesce(sum(${inventory.quantity}), 0)::int`,
      lowStockProducts: sql4`count(*) filter (where ${inventory.trackInventory} = true and ${inventory.quantity} <= ${inventory.lowStockThreshold})::int`
    }).from(inventory),
    db.select().from(governanceAuditLog).orderBy(desc2(governanceAuditLog.createdAt)).limit(12),
    db.select({
      totalOrders: sql4`count(*)::int`,
      pendingOrders: sql4`count(*) filter (where ${orders.status} in ('PENDING_PAYMENT', 'PAID', 'PROCESSING'))::int`,
      totalRevenueGbp: sql4`coalesce(sum(${orders.totalGbp}) filter (where ${orders.status} <> 'CANCELLED'), 0)::float8`
    }).from(orders).catch(() => [{ totalOrders: 0, pendingOrders: 0, totalRevenueGbp: 0 }])
  ]);
  let totalPublishedProducts = 0;
  let draftProducts = 0;
  let pendingProductReviews = 0;
  let productsUnderReview = 0;
  let approvedAwaitingPublication = 0;
  let rejectedProducts = 0;
  let suspendedProducts = 0;
  let archivedProducts = 0;
  for (const row of stateCounts) {
    const c = Number(row.count) || 0;
    if (row.archived) {
      archivedProducts += c;
      continue;
    }
    switch (row.workflowState) {
      case "PUBLISHED":
        totalPublishedProducts += c;
        break;
      case "PENDING_REVIEW":
        pendingProductReviews += c;
        draftProducts += c;
        break;
      case "NEEDS_MORE_INFORMATION":
        draftProducts += c;
        break;
      case "UNDER_REVIEW":
        productsUnderReview += c;
        break;
      case "APPROVED":
        approvedAwaitingPublication += c;
        break;
      case "REJECTED":
        rejectedProducts += c;
        break;
      case "SUSPENDED":
        suspendedProducts += c;
        break;
    }
  }
  return {
    metrics: {
      totalPublishedProducts,
      draftProducts,
      pendingProductReviews,
      productsUnderReview,
      approvedAwaitingPublication,
      rejectedProducts,
      suspendedProducts,
      archivedProducts,
      totalInventoryItems: Number(invMetrics[0]?.totalInventoryItems ?? 0),
      totalUnitsOnHand: Number(invMetrics[0]?.totalUnitsOnHand ?? 0),
      lowStockProducts: Number(invMetrics[0]?.lowStockProducts ?? 0),
      totalOrders: Number(orderMetrics[0]?.totalOrders ?? 0),
      pendingOrders: Number(orderMetrics[0]?.pendingOrders ?? 0),
      totalRevenueGbp: Math.round((Number(orderMetrics[0]?.totalRevenueGbp ?? 0) + Number.EPSILON) * 100) / 100
    },
    recentActivities: recentRows.map((row) => ({
      id: row.id,
      entityType: row.entityType,
      entityLabel: row.entityLabel || row.productId || "System",
      actorEmail: row.actorEmail || row.actorUserId || "system",
      actorRole: row.actorRole,
      action: row.action,
      fromState: row.fromState,
      toState: row.toState,
      reason: row.reason,
      createdAt: row.createdAt.toISOString()
    }))
  };
}
async function listAdminProducts(params) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];
  if (!params.includeArchived) {
    conditions.push(eq4(products.archived, false));
  }
  if (params.categoryId && params.categoryId !== "ALL") {
    conditions.push(eq4(products.categoryId, params.categoryId));
  }
  if (params.status && params.status !== "ALL") {
    conditions.push(eq4(products.workflowState, params.status));
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or2(ilike2(products.name, pattern), ilike2(products.sku, pattern));
    if (expr) conditions.push(expr);
  }
  const whereClause = conditions.length > 0 ? and3(...conditions) : void 0;
  const [{ total }] = await db.select({ total: sql4`count(*)::int` }).from(products).where(whereClause);
  const rows = await db.select({
    product: products,
    categoryName: productCategories.name,
    categorySlug: productCategories.slug,
    review: governanceReviews
  }).from(products).innerJoin(productCategories, eq4(products.categoryId, productCategories.id)).leftJoin(governanceReviews, eq4(governanceReviews.productId, products.id)).where(whereClause).orderBy(desc2(products.updatedAt), asc2(products.name)).limit(params.limit).offset(offset);
  if (rows.length === 0) {
    return { items: [], total: Number(total ?? 0), page: params.page, limit: params.limit };
  }
  const ids = rows.map((r) => r.product.id);
  const [imgRows, varRows, invRows] = await Promise.all([
    db.select().from(productImages).where(inArray3(productImages.productId, ids)).orderBy(asc2(productImages.sortOrder)),
    db.select().from(productVariants).where(inArray3(productVariants.productId, ids)).orderBy(asc2(productVariants.sortOrder)),
    db.select().from(inventory).where(inArray3(inventory.productId, ids))
  ]);
  const invByVariant = new Map(invRows.map((i) => [i.variantId, i]));
  const items = rows.map(({ product, categoryName, categorySlug, review }) => {
    const imgs = imgRows.filter((i) => i.productId === product.id);
    const vars = varRows.filter((v) => v.productId === product.id).map((v) => {
      const inv = invByVariant.get(v.id);
      return {
        id: v.id,
        sku: v.sku,
        label: v.label,
        optionName: v.optionName,
        optionValue: v.optionValue,
        priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
        salePriceGbp: v.salePriceGbp !== null ? Number(v.salePriceGbp) : null,
        quantity: inv?.quantity ?? 0,
        lowStockThreshold: inv?.lowStockThreshold ?? 5,
        availability: inv?.availability ?? v.availability
      };
    });
    const totalStock = vars.reduce((sum, v) => sum + v.quantity, 0);
    return {
      id: product.id,
      slug: product.slug,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      subtitle: product.subtitle,
      description: product.description,
      materialsAndComposition: product.materialsAndComposition,
      categoryId: product.categoryId,
      categoryName,
      categorySlug,
      priceGbp: product.priceGbp !== null ? Number(product.priceGbp) : null,
      salePriceGbp: product.salePriceGbp !== null ? Number(product.salePriceGbp) : null,
      enquiryOnly: product.enquiryOnly || product.priceGbp === null,
      seoTitle: product.seoTitle,
      seoDescription: product.seoDescription,
      seoNoIndex: product.seoNoIndex,
      workflowState: product.workflowState,
      archived: product.archived,
      featured: product.featured,
      isDemo: product.isDemo,
      totalStock,
      images: imgs.map((i) => ({
        id: i.id,
        url: i.url,
        alt: i.alt,
        isPrimary: i.isPrimary
      })),
      variants: vars,
      review: review ? {
        legalEligibilityVerified: review.legalEligibilityVerified,
        controlledSubstanceCleared: review.controlledSubstanceCleared,
        reviewNotes: review.reviewNotes,
        reviewedAt: review.reviewedAt?.toISOString() ?? null,
        lastMaterialEditAt: review.lastMaterialEditAt?.toISOString() ?? null
      } : null,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString()
    };
  });
  return { items, total: Number(total ?? 0), page: params.page, limit: params.limit };
}
async function createAdminProduct(payload, actor) {
  const db = assertDbConfigured();
  const flagged = containsIntakeBlocklistedTerms(
    `${payload.name} ${payload.materialsAndComposition} ${payload.description}`
  );
  if (flagged) {
    return {
      ok: false,
      statusCode: 400,
      error: `Controlled-substance term "${flagged}" is prohibited.`
    };
  }
  return db.transaction(async (tx) => {
    const [cat] = await tx.select().from(productCategories).where(eq4(productCategories.id, payload.categoryId)).limit(1);
    if (!cat) {
      return { ok: false, statusCode: 400, error: "Selected category does not exist." };
    }
    const dup = await tx.select({ id: products.id }).from(products).where(or2(eq4(products.sku, payload.sku), eq4(products.slug, payload.slug))).limit(1);
    if (dup[0]) {
      return {
        ok: false,
        statusCode: 409,
        error: "A product with that SKU or slug already exists."
      };
    }
    const shouldPublishNow = payload.publishNow && actor.role === "OWNER_ADMIN";
    const initialWorkflow = shouldPublishNow ? "PUBLISHED" : "PENDING_REVIEW";
    const now = /* @__PURE__ */ new Date();
    const [inserted] = await tx.insert(products).values({
      categoryId: payload.categoryId,
      slug: payload.slug,
      sku: payload.sku,
      name: payload.name,
      subtitle: payload.subtitle,
      description: payload.description,
      details: [payload.materialsAndComposition],
      materialsAndComposition: payload.materialsAndComposition,
      currency: "GBP",
      priceGbp: payload.priceGbp !== null ? payload.priceGbp.toFixed(2) : null,
      salePriceGbp: payload.salePriceGbp !== null ? payload.salePriceGbp.toFixed(2) : null,
      enquiryOnly: payload.enquiryOnly || payload.priceGbp === null,
      searchKeywords: [cat.name.toLowerCase(), payload.sku.toLowerCase()],
      searchTags: [cat.name],
      materialSummary: payload.materialsAndComposition.slice(0, 120),
      searchableText: `${payload.name} ${payload.subtitle} ${payload.materialsAndComposition} ${cat.name}`,
      seoTitle: payload.seoTitle,
      seoDescription: payload.seoDescription,
      seoNoIndex: !shouldPublishNow,
      workflowState: initialWorkflow,
      archived: false,
      isDemo: false,
      featured: payload.featured
    }).returning();
    for (let i = 0; i < payload.images.length; i++) {
      const img = payload.images[i];
      await tx.insert(productImages).values({
        productId: inserted.id,
        url: img.url,
        alt: img.alt || payload.name,
        aspectRatio: "4:3",
        isPrimary: img.isPrimary || i === 0,
        sortOrder: i
      });
    }
    for (let i = 0; i < payload.variants.length; i++) {
      const v = payload.variants[i];
      const [insertedVar] = await tx.insert(productVariants).values({
        productId: inserted.id,
        sku: v.sku,
        label: v.label,
        optionName: v.optionName,
        optionValue: v.optionValue,
        priceGbp: v.priceGbp !== null ? v.priceGbp.toFixed(2) : null,
        salePriceGbp: v.salePriceGbp !== null ? v.salePriceGbp.toFixed(2) : null,
        availability: v.availability,
        sortOrder: i
      }).returning();
      await tx.insert(inventory).values({
        productId: inserted.id,
        variantId: insertedVar.id,
        quantity: v.quantity,
        lowStockThreshold: v.lowStockThreshold,
        trackInventory: true,
        availability: v.availability
      });
    }
    await tx.insert(governanceReviews).values({
      productId: inserted.id,
      reviewerUserId: shouldPublishNow ? actor.uid : null,
      workflowState: initialWorkflow,
      legalEligibilityVerified: shouldPublishNow,
      controlledSubstanceCleared: shouldPublishNow,
      reviewedAt: shouldPublishNow ? now : null,
      reviewNotes: shouldPublishNow ? "Created and published directly by OWNER_ADMIN via Admin Catalogue." : "Created via Admin Product Catalogue; awaiting compliance review."
    });
    await tx.insert(governanceAuditLog).values({
      entityType: "PRODUCT",
      entityLabel: `${inserted.name} (${inserted.sku})`,
      productId: inserted.id,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: shouldPublishNow ? "PRODUCT_CREATED_PUBLISHED" : "PRODUCT_CREATED",
      fromState: initialWorkflow,
      toState: initialWorkflow,
      reason: payload.reason || (shouldPublishNow ? "Created and published new retail merchandise listing." : "Created new product draft in PENDING_REVIEW."),
      revisionSnapshot: {
        sku: inserted.sku,
        slug: inserted.slug,
        priceGbp: payload.priceGbp,
        enquiryOnly: payload.enquiryOnly
      }
    });
    return { ok: true, statusCode: 201, productId: inserted.id };
  });
}
async function updateAdminProduct(productId, payload, actor) {
  const db = assertDbConfigured();
  const flagged = containsIntakeBlocklistedTerms(
    `${payload.name} ${payload.materialsAndComposition} ${payload.description}`
  );
  if (flagged) {
    return {
      ok: false,
      statusCode: 400,
      error: `Controlled-substance term "${flagged}" is prohibited.`
    };
  }
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(products).where(eq4(products.id, productId)).limit(1);
    if (!existing) {
      return { ok: false, statusCode: 404, error: "Product not found." };
    }
    const [cat] = await tx.select().from(productCategories).where(eq4(productCategories.id, payload.categoryId)).limit(1);
    if (!cat) {
      return { ok: false, statusCode: 400, error: "Selected category does not exist." };
    }
    const materialChanged = existing.name !== payload.name || existing.sku !== payload.sku || existing.categoryId !== payload.categoryId || existing.description !== payload.description || existing.materialsAndComposition !== payload.materialsAndComposition;
    const wasApprovedOrPublished = existing.workflowState === "APPROVED" || existing.workflowState === "PUBLISHED";
    const keepPublishedByOwner = actor.role === "OWNER_ADMIN" && payload.publishNow;
    const mustResetToPending = materialChanged && wasApprovedOrPublished && !keepPublishedByOwner;
    const nextState = keepPublishedByOwner ? "PUBLISHED" : mustResetToPending ? "PENDING_REVIEW" : existing.workflowState;
    const now = /* @__PURE__ */ new Date();
    await tx.update(products).set({
      categoryId: payload.categoryId,
      slug: payload.slug,
      sku: payload.sku,
      name: payload.name,
      subtitle: payload.subtitle,
      description: payload.description,
      materialsAndComposition: payload.materialsAndComposition,
      priceGbp: payload.priceGbp !== null ? payload.priceGbp.toFixed(2) : null,
      salePriceGbp: payload.salePriceGbp !== null ? payload.salePriceGbp.toFixed(2) : null,
      enquiryOnly: payload.enquiryOnly || payload.priceGbp === null,
      seoTitle: payload.seoTitle,
      seoDescription: payload.seoDescription,
      seoNoIndex: nextState !== "PUBLISHED",
      workflowState: nextState,
      featured: payload.featured,
      searchableText: `${payload.name} ${payload.subtitle} ${payload.materialsAndComposition} ${cat.name}`,
      updatedAt: now
    }).where(eq4(products.id, productId));
    await tx.delete(productImages).where(eq4(productImages.productId, productId));
    for (let i = 0; i < payload.images.length; i++) {
      const img = payload.images[i];
      await tx.insert(productImages).values({
        productId,
        url: img.url,
        alt: img.alt || payload.name,
        aspectRatio: "4:3",
        isPrimary: img.isPrimary || i === 0,
        sortOrder: i
      });
    }
    const existingVars = await tx.select().from(productVariants).where(eq4(productVariants.productId, productId)).orderBy(asc2(productVariants.sortOrder));
    const existingInvRows = await tx.select().from(inventory).where(eq4(inventory.productId, productId));
    const existingVarById = new Map(existingVars.map((v) => [v.id, v]));
    const existingVarBySku = new Map(existingVars.map((v) => [v.sku, v]));
    const invByVariantId = new Map(existingInvRows.map((i) => [i.variantId, i]));
    const keptVariantIds = /* @__PURE__ */ new Set();
    const toProcess = payload.variants.map((v, idx) => {
      const matched = (v.id ? existingVarById.get(v.id) : void 0) ?? existingVarBySku.get(v.sku);
      if (matched) keptVariantIds.add(matched.id);
      return { input: v, matched, idx };
    });
    const removedIds = existingVars.filter((ev) => !keptVariantIds.has(ev.id)).map((ev) => ev.id);
    if (removedIds.length > 0) {
      await tx.delete(productVariants).where(inArray3(productVariants.id, removedIds));
    }
    for (const { input, matched, idx } of toProcess) {
      if (matched) {
        await tx.update(productVariants).set({
          sku: input.sku,
          label: input.label,
          optionName: input.optionName,
          optionValue: input.optionValue,
          priceGbp: input.priceGbp !== null ? input.priceGbp.toFixed(2) : null,
          salePriceGbp: input.salePriceGbp !== null ? input.salePriceGbp.toFixed(2) : null,
          availability: input.availability,
          sortOrder: idx,
          updatedAt: now
        }).where(eq4(productVariants.id, matched.id));
        const inv = invByVariantId.get(matched.id);
        if (inv) {
          await tx.update(inventory).set({
            quantity: input.quantity,
            availability: input.availability,
            lowStockThreshold: input.lowStockThreshold,
            updatedAt: now
          }).where(eq4(inventory.id, inv.id));
          if (inv.quantity !== input.quantity) {
            await tx.insert(inventoryAdjustments).values({
              inventoryId: inv.id,
              productId,
              variantId: matched.id,
              sku: input.sku,
              previousQuantity: inv.quantity,
              quantityDelta: input.quantity - inv.quantity,
              newQuantity: input.quantity,
              reason: payload.reason || "Updated via product editor",
              actorUserId: actor.uid,
              actorEmail: actor.email
            });
          }
        } else {
          await tx.insert(inventory).values({
            productId,
            variantId: matched.id,
            quantity: input.quantity,
            lowStockThreshold: input.lowStockThreshold,
            trackInventory: true,
            availability: input.availability
          });
        }
      } else {
        const [insertedVar] = await tx.insert(productVariants).values({
          productId,
          sku: input.sku,
          label: input.label,
          optionName: input.optionName,
          optionValue: input.optionValue,
          priceGbp: input.priceGbp !== null ? input.priceGbp.toFixed(2) : null,
          salePriceGbp: input.salePriceGbp !== null ? input.salePriceGbp.toFixed(2) : null,
          availability: input.availability,
          sortOrder: idx
        }).returning();
        await tx.insert(inventory).values({
          productId,
          variantId: insertedVar.id,
          quantity: input.quantity,
          lowStockThreshold: input.lowStockThreshold,
          trackInventory: true,
          availability: input.availability
        });
      }
    }
    if (mustResetToPending) {
      await tx.update(governanceReviews).set({
        workflowState: "PENDING_REVIEW",
        legalEligibilityVerified: false,
        lastMaterialEditAt: now,
        reviewNotes: `Material fields (${MATERIAL_COMPLIANCE_FIELDS.join(", ")}) edited; re-review required.`,
        updatedAt: now
      }).where(eq4(governanceReviews.productId, productId));
    }
    await tx.insert(governanceAuditLog).values({
      entityType: "PRODUCT",
      entityLabel: `${payload.name} (${payload.sku})`,
      productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: mustResetToPending ? "MATERIAL_EDIT_REQUIRES_REREVIEW" : "PRODUCT_UPDATED",
      fromState: existing.workflowState,
      toState: nextState,
      reason: payload.reason || (mustResetToPending ? "Material compliance fields updated; product reset to PENDING_REVIEW." : "Updated product listing & variants."),
      revisionSnapshot: {
        previousName: existing.name,
        newName: payload.name,
        previousPriceGbp: existing.priceGbp !== null ? Number(existing.priceGbp) : null,
        newPriceGbp: payload.priceGbp,
        variantCount: payload.variants.length,
        materialChanged
      }
    });
    return {
      ok: true,
      statusCode: 200,
      resetToPending: mustResetToPending,
      workflowState: nextState
    };
  });
}
async function toggleAdminProductStatus(productId, active, reason, actor) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(products).where(eq4(products.id, productId)).limit(1);
    if (!existing) {
      return { ok: false, statusCode: 404, error: "Product not found." };
    }
    if (active) {
      const flagged = containsIntakeBlocklistedTerms(
        `${existing.name} ${existing.materialsAndComposition} ${existing.description}`
      );
      if (flagged) {
        return {
          ok: false,
          statusCode: 400,
          error: `Cannot activate product containing controlled-substance term "${flagged}".`
        };
      }
    }
    const now = /* @__PURE__ */ new Date();
    const nextState = active ? "PUBLISHED" : "SUSPENDED";
    await tx.update(products).set({
      workflowState: nextState,
      seoNoIndex: !active,
      archived: false,
      updatedAt: now
    }).where(eq4(products.id, productId));
    const [review] = await tx.select().from(governanceReviews).where(eq4(governanceReviews.productId, productId)).limit(1);
    if (review) {
      await tx.update(governanceReviews).set({
        workflowState: nextState,
        legalEligibilityVerified: active ? true : review.legalEligibilityVerified,
        controlledSubstanceCleared: active ? true : review.controlledSubstanceCleared,
        reviewedAt: active ? now : review.reviewedAt,
        reviewNotes: reason,
        updatedAt: now
      }).where(eq4(governanceReviews.id, review.id));
    } else {
      await tx.insert(governanceReviews).values({
        productId,
        reviewerUserId: actor.uid,
        workflowState: nextState,
        legalEligibilityVerified: active,
        controlledSubstanceCleared: active,
        reviewedAt: active ? now : null,
        reviewNotes: reason
      });
    }
    await tx.insert(governanceAuditLog).values({
      entityType: "PRODUCT",
      entityLabel: `${existing.name} (${existing.sku})`,
      productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: active ? "PUBLISHED" : "SUSPENDED",
      fromState: existing.workflowState,
      toState: nextState,
      reason
    });
    return { ok: true, statusCode: 200, workflowState: nextState };
  });
}
async function deleteAdminProduct(productId, reason, actor) {
  if (actor.role !== "OWNER_ADMIN") {
    return {
      ok: false,
      statusCode: 403,
      error: "Only OWNER_ADMIN principals may permanently delete catalogue products."
    };
  }
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(products).where(eq4(products.id, productId)).limit(1);
    if (!existing) {
      return { ok: false, statusCode: 404, error: "Product not found." };
    }
    await tx.insert(governanceAuditLog).values({
      entityType: "PRODUCT",
      entityLabel: `${existing.name} (${existing.sku})`,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "PRODUCT_DELETED",
      fromState: existing.workflowState,
      toState: null,
      reason,
      revisionSnapshot: {
        deletedProductId: existing.id,
        sku: existing.sku,
        slug: existing.slug,
        name: existing.name,
        priceGbp: existing.priceGbp !== null ? Number(existing.priceGbp) : null
      }
    });
    await tx.delete(products).where(eq4(products.id, productId));
    return { ok: true, statusCode: 200 };
  });
}
async function archiveAdminProduct(productId, reason, actor) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(products).where(eq4(products.id, productId)).limit(1);
    if (!existing) {
      return { ok: false, statusCode: 404, error: "Product not found." };
    }
    if (existing.workflowState === "PUBLISHED") {
      return {
        ok: false,
        statusCode: 409,
        error: "Published products must be suspended before archiving."
      };
    }
    await tx.update(products).set({ archived: true, seoNoIndex: true, updatedAt: /* @__PURE__ */ new Date() }).where(eq4(products.id, productId));
    await tx.insert(governanceAuditLog).values({
      entityType: "PRODUCT",
      entityLabel: `${existing.name} (${existing.sku})`,
      productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "PRODUCT_ARCHIVED",
      fromState: existing.workflowState,
      toState: existing.workflowState,
      reason
    });
    return { ok: true, statusCode: 200 };
  });
}
async function listAdminCategories() {
  const db = assertDbConfigured();
  const rows = await db.select({
    category: productCategories,
    productCount: sql4`count(${products.id})::int`
  }).from(productCategories).leftJoin(products, and3(eq4(products.categoryId, productCategories.id), eq4(products.archived, false))).groupBy(productCategories.id).orderBy(asc2(productCategories.sortOrder), asc2(productCategories.name));
  return rows.map(({ category, productCount }) => ({
    id: category.id,
    slug: category.slug,
    name: category.name,
    description: category.description,
    sortOrder: category.sortOrder,
    active: category.active,
    productCount: Number(productCount ?? 0),
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString()
  }));
}
async function createAdminCategory(input, actor) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const dup = await tx.select({ id: productCategories.id }).from(productCategories).where(or2(eq4(productCategories.slug, input.slug), eq4(productCategories.name, input.name))).limit(1);
    if (dup[0]) {
      return {
        ok: false,
        statusCode: 409,
        error: "A category with that name or slug already exists."
      };
    }
    const [created] = await tx.insert(productCategories).values(input).returning();
    await tx.insert(governanceAuditLog).values({
      entityType: "CATEGORY",
      entityLabel: created.name,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "CATEGORY_CREATED",
      fromState: null,
      toState: null,
      reason: `Created category "${created.name}" (${created.slug}).`
    });
    return { ok: true, statusCode: 201, category: created };
  });
}
async function updateAdminCategory(categoryId, input, actor) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(productCategories).where(eq4(productCategories.id, categoryId)).limit(1);
    if (!existing) {
      return { ok: false, statusCode: 404, error: "Category not found." };
    }
    const [updated] = await tx.update(productCategories).set({ ...input, updatedAt: /* @__PURE__ */ new Date() }).where(eq4(productCategories.id, categoryId)).returning();
    await tx.insert(governanceAuditLog).values({
      entityType: "CATEGORY",
      entityLabel: updated.name,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "CATEGORY_UPDATED",
      fromState: null,
      toState: null,
      reason: `Updated category "${updated.name}" (active=${updated.active}).`
    });
    return { ok: true, statusCode: 200, category: updated };
  });
}
async function deleteOrReassignAdminCategory(categoryId, reassignToCategoryId, actor) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(productCategories).where(eq4(productCategories.id, categoryId)).limit(1);
    if (!existing) {
      return { ok: false, statusCode: 404, error: "Category not found." };
    }
    const [{ refCount }] = await tx.select({ refCount: sql4`count(*)::int` }).from(products).where(eq4(products.categoryId, categoryId));
    const assignedProducts = Number(refCount ?? 0);
    if (assignedProducts > 0) {
      if (!reassignToCategoryId || reassignToCategoryId === categoryId) {
        return {
          ok: false,
          statusCode: 409,
          error: `Category contains ${assignedProducts} product(s). Select a target category to reassign them before deleting.`
        };
      }
      const [targetCat] = await tx.select().from(productCategories).where(eq4(productCategories.id, reassignToCategoryId)).limit(1);
      if (!targetCat) {
        return { ok: false, statusCode: 400, error: "Target reassignment category not found." };
      }
      await tx.update(products).set({ categoryId: reassignToCategoryId, updatedAt: /* @__PURE__ */ new Date() }).where(eq4(products.categoryId, categoryId));
    }
    await tx.delete(productCategories).where(eq4(productCategories.id, categoryId));
    await tx.insert(governanceAuditLog).values({
      entityType: "CATEGORY",
      entityLabel: existing.name,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "CATEGORY_DELETED",
      fromState: null,
      toState: null,
      reason: assignedProducts > 0 ? `Deleted category "${existing.name}" after reassigning ${assignedProducts} product(s).` : `Deleted empty category "${existing.name}".`
    });
    return { ok: true, statusCode: 200, reassignedCount: assignedProducts };
  });
}
async function listAdminInventory(params) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [eq4(products.archived, false)];
  if (params.lowStockOnly) {
    conditions.push(sql4`${inventory.quantity} <= ${inventory.lowStockThreshold}`);
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or2(
      ilike2(productVariants.sku, pattern),
      ilike2(products.name, pattern),
      ilike2(products.sku, pattern)
    );
    if (expr) conditions.push(expr);
  }
  const whereClause = and3(...conditions);
  const [{ total }] = await db.select({ total: sql4`count(*)::int` }).from(inventory).innerJoin(productVariants, eq4(inventory.variantId, productVariants.id)).innerJoin(products, eq4(inventory.productId, products.id)).where(whereClause);
  const [rows, adjustmentRows] = await Promise.all([
    db.select({
      inv: inventory,
      variant: productVariants,
      productName: products.name,
      productSlug: products.slug,
      productState: products.workflowState
    }).from(inventory).innerJoin(productVariants, eq4(inventory.variantId, productVariants.id)).innerJoin(products, eq4(inventory.productId, products.id)).where(whereClause).orderBy(asc2(inventory.quantity), asc2(productVariants.sku)).limit(params.limit).offset(offset),
    db.select().from(inventoryAdjustments).orderBy(desc2(inventoryAdjustments.createdAt)).limit(25)
  ]);
  return {
    items: rows.map((r) => ({
      inventoryId: r.inv.id,
      productId: r.inv.productId,
      variantId: r.variant.id,
      productName: r.productName,
      productSlug: r.productSlug,
      productState: r.productState,
      sku: r.variant.sku,
      variantLabel: r.variant.label,
      quantity: r.inv.quantity,
      lowStockThreshold: r.inv.lowStockThreshold,
      trackInventory: r.inv.trackInventory,
      availability: r.inv.availability,
      isLowStock: r.inv.trackInventory && r.inv.quantity <= r.inv.lowStockThreshold,
      updatedAt: r.inv.updatedAt.toISOString()
    })),
    adjustments: adjustmentRows.map((a) => ({
      id: a.id,
      sku: a.sku,
      previousQuantity: a.previousQuantity,
      quantityDelta: a.quantityDelta,
      newQuantity: a.newQuantity,
      reason: a.reason,
      actorEmail: a.actorEmail,
      createdAt: a.createdAt.toISOString()
    })),
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit
  };
}
async function adjustVariantInventory(variantId, input, actor) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const rows = await tx.select({
      inv: inventory,
      variant: productVariants,
      productName: products.name
    }).from(inventory).innerJoin(productVariants, eq4(inventory.variantId, productVariants.id)).innerJoin(products, eq4(inventory.productId, products.id)).where(eq4(inventory.variantId, variantId)).limit(1);
    const row = rows[0];
    if (!row) {
      return { ok: false, statusCode: 404, error: "Inventory variant not found." };
    }
    const prevQty = row.inv.quantity;
    const nextQty = prevQty + input.quantityDelta;
    if (nextQty < 0) {
      return {
        ok: false,
        statusCode: 400,
        error: `Adjustment would produce negative stock (${nextQty}). Current quantity is ${prevQty}.`
      };
    }
    const nextThreshold = input.lowStockThreshold ?? row.inv.lowStockThreshold;
    const nextAvailability = input.availability ?? (row.inv.availability === "DEMO_ONLY" ? "DEMO_ONLY" : nextQty === 0 ? "OUT_OF_STOCK" : nextQty <= nextThreshold ? "LOW_STOCK" : "IN_STOCK");
    const now = /* @__PURE__ */ new Date();
    await tx.update(inventory).set({
      quantity: nextQty,
      lowStockThreshold: nextThreshold,
      availability: nextAvailability,
      updatedAt: now
    }).where(eq4(inventory.id, row.inv.id));
    await tx.update(productVariants).set({ availability: nextAvailability, updatedAt: now }).where(eq4(productVariants.id, variantId));
    await tx.insert(inventoryAdjustments).values({
      inventoryId: row.inv.id,
      productId: row.inv.productId,
      variantId,
      sku: row.variant.sku,
      previousQuantity: prevQty,
      quantityDelta: input.quantityDelta,
      newQuantity: nextQty,
      reason: input.reason,
      actorUserId: actor.uid,
      actorEmail: actor.email
    });
    await tx.insert(governanceAuditLog).values({
      entityType: "INVENTORY",
      entityLabel: `${row.productName} (${row.variant.sku})`,
      productId: row.inv.productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "INVENTORY_ADJUSTED",
      fromState: null,
      toState: null,
      reason: `${input.reason} (${prevQty} -> ${nextQty})`,
      revisionSnapshot: {
        sku: row.variant.sku,
        previousQuantity: prevQty,
        quantityDelta: input.quantityDelta,
        newQuantity: nextQty
      }
    });
    return {
      ok: true,
      statusCode: 200,
      newQuantity: nextQty,
      availability: nextAvailability
    };
  });
}
async function listAdminStaging(params) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];
  if (params.status && params.status !== "ALL") {
    conditions.push(eq4(stagingImports.workflowState, params.status));
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or2(
      ilike2(stagingImports.productName, pattern),
      ilike2(stagingImports.proposedSku, pattern),
      ilike2(stagingImports.supplierName, pattern)
    );
    if (expr) conditions.push(expr);
  }
  const whereClause = conditions.length > 0 ? and3(...conditions) : void 0;
  const [{ total }] = await db.select({ total: sql4`count(*)::int` }).from(stagingImports).where(whereClause);
  const rows = await db.select().from(stagingImports).where(whereClause).orderBy(desc2(stagingImports.importedAt)).limit(params.limit).offset(offset);
  return {
    items: rows.map((r) => ({
      id: r.id,
      stagingCode: r.stagingCode,
      importBatchId: r.importBatchId,
      sourceReference: r.sourceReference,
      supplierName: r.supplierName,
      supportingDocumentation: r.supportingDocumentation,
      productName: r.productName,
      proposedSku: r.proposedSku,
      ingredientsAndComposition: r.ingredientsAndComposition,
      categoryName: r.categoryName,
      productDescription: r.productDescription,
      retailPriceGbp: Number(r.retailPriceGbp),
      workflowState: r.workflowState,
      publicationBlocked: r.publicationBlocked,
      complianceChecklistComplete: r.complianceChecklistComplete,
      holdingReason: r.holdingReason,
      importedAt: r.importedAt.toISOString(),
      updatedAt: r.updatedAt.toISOString()
    })),
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit
  };
}
async function updateAdminStagingMetadata(stagingId, input, actor) {
  const db = assertDbConfigured();
  const flagged = containsIntakeBlocklistedTerms(
    `${input.productName} ${input.ingredientsAndComposition} ${input.productDescription}`
  );
  if (flagged) {
    return {
      ok: false,
      statusCode: 400,
      error: `Controlled-substance term "${flagged}" is prohibited.`
    };
  }
  const [existing] = await db.select().from(stagingImports).where(eq4(stagingImports.id, stagingId)).limit(1);
  if (!existing) {
    return { ok: false, statusCode: 404, error: "Staged import record not found." };
  }
  if (existing.workflowState === "REJECTED") {
    return {
      ok: false,
      statusCode: 409,
      error: "Rejected staging records cannot be edited."
    };
  }
  await db.update(stagingImports).set({
    productName: input.productName,
    proposedSku: input.proposedSku,
    ingredientsAndComposition: input.ingredientsAndComposition,
    categoryName: input.categoryName,
    productDescription: input.productDescription,
    retailPriceGbp: input.retailPriceGbp.toFixed(2),
    supplierName: input.supplierName,
    sourceReference: input.sourceReference || existing.sourceReference,
    supportingDocumentation: input.supportingDocumentation,
    publicationBlocked: true,
    updatedAt: /* @__PURE__ */ new Date()
  }).where(eq4(stagingImports.id, stagingId));
  await db.insert(governanceAuditLog).values({
    entityType: "STAGING",
    entityLabel: `${input.productName} (${input.proposedSku})`,
    productId: null,
    actorUserId: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "STAGING_METADATA_UPDATED",
    fromState: existing.workflowState,
    toState: existing.workflowState,
    reason: `Updated staging metadata and supplier references for ${existing.stagingCode}.`
  });
  return { ok: true, statusCode: 200 };
}
async function submitStagingForHumanReview(stagingId, actor) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [staged] = await tx.select().from(stagingImports).where(eq4(stagingImports.id, stagingId)).limit(1);
    if (!staged) {
      return { ok: false, statusCode: 404, error: "Staged import record not found." };
    }
    if (staged.workflowState === "REJECTED") {
      return {
        ok: false,
        statusCode: 409,
        error: "Rejected staging records cannot be submitted for review."
      };
    }
    const flagged = containsIntakeBlocklistedTerms(
      `${staged.productName} ${staged.ingredientsAndComposition} ${staged.productDescription}`
    );
    if (flagged) {
      return {
        ok: false,
        statusCode: 400,
        error: `Controlled-substance term "${flagged}" detected.`
      };
    }
    let [cat] = await tx.select().from(productCategories).where(eq4(productCategories.name, staged.categoryName)).limit(1);
    if (!cat) {
      const catSlug = staged.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const [createdCat] = await tx.insert(productCategories).values({ slug: catSlug, name: staged.categoryName, active: true }).onConflictDoNothing({ target: productCategories.slug }).returning();
      cat = createdCat;
      if (!cat) {
        [cat] = await tx.select().from(productCategories).where(eq4(productCategories.slug, catSlug)).limit(1);
      }
    }
    const [existingProduct] = await tx.select().from(products).where(eq4(products.sku, staged.proposedSku)).limit(1);
    let productId;
    if (!existingProduct) {
      const baseSlug = staged.productName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      const uniqueSlug = `${baseSlug}-${staged.proposedSku.toLowerCase()}`.slice(0, 115);
      const [newProd] = await tx.insert(products).values({
        categoryId: cat.id,
        slug: uniqueSlug,
        sku: staged.proposedSku,
        name: staged.productName,
        subtitle: `${staged.categoryName} \xB7 Submitted from staging ${staged.stagingCode}`,
        description: staged.productDescription,
        details: [staged.ingredientsAndComposition],
        materialsAndComposition: staged.ingredientsAndComposition,
        currency: "GBP",
        priceGbp: staged.retailPriceGbp,
        seoTitle: `${staged.productName} | Shroom Bros UK`,
        seoDescription: staged.productDescription.slice(0, 160),
        seoNoIndex: true,
        workflowState: "UNDER_REVIEW",
        archived: false,
        isDemo: staged.isDemo,
        featured: false
      }).returning();
      productId = newProd.id;
      const [newVar] = await tx.insert(productVariants).values({
        productId,
        sku: `${staged.proposedSku}-STD`,
        label: "Standard",
        optionName: "Edition",
        optionValue: "Standard",
        priceGbp: staged.retailPriceGbp,
        availability: "OUT_OF_STOCK"
      }).returning();
      await tx.insert(inventory).values({
        productId,
        variantId: newVar.id,
        quantity: 0,
        lowStockThreshold: 5,
        trackInventory: true,
        availability: "OUT_OF_STOCK"
      });
      await tx.insert(governanceReviews).values({
        productId,
        workflowState: "UNDER_REVIEW",
        legalEligibilityVerified: false,
        controlledSubstanceCleared: false,
        reviewNotes: `Submitted from staging ${staged.stagingCode} (${staged.supplierName || staged.sourceReference}).`
      });
    } else {
      productId = existingProduct.id;
    }
    await tx.update(stagingImports).set({
      workflowState: "UNDER_REVIEW",
      publicationBlocked: true,
      complianceChecklistComplete: true,
      holdingReason: "Submitted to human compliance reviewer queue.",
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq4(stagingImports.id, stagingId));
    await tx.insert(governanceAuditLog).values({
      entityType: "PRODUCT",
      entityLabel: `${staged.productName} (${staged.proposedSku})`,
      productId,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "SUBMITTED_TO_REVIEW",
      fromState: staged.workflowState,
      toState: "UNDER_REVIEW",
      reason: `Submitted staged record ${staged.stagingCode} for human UK compliance review.`,
      revisionSnapshot: {
        stagingCode: staged.stagingCode,
        supplierName: staged.supplierName,
        sourceReference: staged.sourceReference,
        supportingDocumentation: staged.supportingDocumentation
      }
    });
    return { ok: true, statusCode: 200, productId };
  });
}
async function rejectAdminStaging(stagingId, reason, actor) {
  const db = assertDbConfigured();
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(stagingImports).where(eq4(stagingImports.id, stagingId)).limit(1);
    if (!existing) {
      return { ok: false, statusCode: 404, error: "Staged import record not found." };
    }
    await tx.update(stagingImports).set({
      workflowState: "REJECTED",
      publicationBlocked: true,
      complianceChecklistComplete: false,
      holdingReason: reason,
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq4(stagingImports.id, stagingId));
    await tx.insert(governanceAuditLog).values({
      entityType: "STAGING",
      entityLabel: `${existing.productName} (${existing.proposedSku})`,
      productId: null,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "STAGING_REJECTED",
      fromState: existing.workflowState,
      toState: "REJECTED",
      reason
    });
    return { ok: true, statusCode: 200 };
  });
}
async function listAdminReviews(params) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [eq4(products.archived, false)];
  if (params.status && params.status !== "ALL") {
    conditions.push(eq4(products.workflowState, params.status));
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or2(ilike2(products.name, pattern), ilike2(products.sku, pattern));
    if (expr) conditions.push(expr);
  }
  const whereClause = and3(...conditions);
  const [{ total }] = await db.select({ total: sql4`count(*)::int` }).from(products).where(whereClause);
  const rows = await db.select({
    product: products,
    categoryName: productCategories.name,
    review: governanceReviews
  }).from(products).innerJoin(productCategories, eq4(products.categoryId, productCategories.id)).leftJoin(governanceReviews, eq4(governanceReviews.productId, products.id)).where(whereClause).orderBy(desc2(products.updatedAt)).limit(params.limit).offset(offset);
  if (rows.length === 0) {
    return { items: [], total: Number(total ?? 0), page: params.page, limit: params.limit };
  }
  const productIds = rows.map((r) => r.product.id);
  const skus = rows.map((r) => r.product.sku);
  const [auditRows, stagingRows] = await Promise.all([
    db.select().from(governanceAuditLog).where(inArray3(governanceAuditLog.productId, productIds)).orderBy(desc2(governanceAuditLog.createdAt)),
    db.select().from(stagingImports).where(inArray3(stagingImports.proposedSku, skus))
  ]);
  const stagingBySku = new Map(stagingRows.map((s) => [s.proposedSku, s]));
  const items = rows.map(({ product, categoryName, review }) => {
    const staged = stagingBySku.get(product.sku);
    const history = auditRows.filter((a) => a.productId === product.id).slice(0, 8).map((a) => ({
      id: a.id,
      action: a.action,
      fromState: a.fromState,
      toState: a.toState,
      actorEmail: a.actorEmail || a.actorUserId || "system",
      actorRole: a.actorRole,
      reason: a.reason,
      createdAt: a.createdAt.toISOString()
    }));
    return {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      categoryName,
      description: product.description,
      materialsAndComposition: product.materialsAndComposition,
      priceGbp: product.priceGbp !== null ? Number(product.priceGbp) : null,
      enquiryOnly: product.enquiryOnly || product.priceGbp === null,
      workflowState: product.workflowState,
      legalEligibilityVerified: review?.legalEligibilityVerified ?? false,
      controlledSubstanceCleared: review?.controlledSubstanceCleared ?? false,
      reviewNotes: review?.reviewNotes ?? "",
      reviewedAt: review?.reviewedAt?.toISOString() ?? null,
      supplierName: staged?.supplierName || "Direct Catalogue Entry",
      sourceReference: staged?.sourceReference || "Direct Product Record",
      supportingDocumentation: staged?.supportingDocumentation || "None recorded",
      history
    };
  });
  return { items, total: Number(total ?? 0), page: params.page, limit: params.limit };
}
async function listAdminAuditLog(params) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];
  if (params.actorRole && params.actorRole !== "ALL") {
    conditions.push(eq4(governanceAuditLog.actorRole, params.actorRole));
  }
  if (params.entityType && params.entityType !== "ALL") {
    conditions.push(eq4(governanceAuditLog.entityType, params.entityType));
  }
  if (params.fromDate) {
    const start = new Date(params.fromDate);
    if (!Number.isNaN(start.getTime())) {
      conditions.push(gte(governanceAuditLog.createdAt, start));
    }
  }
  if (params.toDate) {
    const end = new Date(params.toDate);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      conditions.push(lte(governanceAuditLog.createdAt, end));
    }
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or2(
      ilike2(governanceAuditLog.entityLabel, pattern),
      ilike2(governanceAuditLog.actorEmail, pattern),
      ilike2(governanceAuditLog.action, pattern),
      ilike2(governanceAuditLog.reason, pattern)
    );
    if (expr) conditions.push(expr);
  }
  const whereClause = conditions.length > 0 ? and3(...conditions) : void 0;
  const [{ total }] = await db.select({ total: sql4`count(*)::int` }).from(governanceAuditLog).where(whereClause);
  const rows = await db.select().from(governanceAuditLog).where(whereClause).orderBy(desc2(governanceAuditLog.createdAt)).limit(params.limit).offset(offset);
  return {
    items: rows.map((row) => ({
      eventId: row.id,
      entityType: row.entityType,
      entityLabel: row.entityLabel || row.productId || "System",
      productId: row.productId,
      actorUid: row.actorUserId ?? "system",
      actorEmail: row.actorEmail || row.actorUserId || "system",
      actorRole: row.actorRole,
      action: row.action,
      fromState: row.fromState,
      toState: row.toState,
      reason: row.reason,
      revisionSnapshot: row.revisionSnapshot,
      timestamp: row.createdAt.toISOString()
    })),
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit
  };
}
async function listAdminStaffDirectory() {
  const db = assertDbConfigured();
  const [userRows, activityCounts] = await Promise.all([
    db.select({
      userId: users.id,
      name: users.name,
      email: users.email,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
      role: staffRoles.role,
      active: staffRoles.active,
      assignedAt: staffRoles.assignedAt,
      updatedAt: staffRoles.updatedAt
    }).from(users).leftJoin(staffRoles, eq4(staffRoles.userId, users.id)).orderBy(asc2(users.email)),
    db.select({
      actorUserId: governanceAuditLog.actorUserId,
      actionCount: sql4`count(*)::int`,
      lastActivityAt: sql4`max(${governanceAuditLog.createdAt})`
    }).from(governanceAuditLog).groupBy(governanceAuditLog.actorUserId)
  ]);
  const activityByUser = new Map(activityCounts.map((a) => [a.actorUserId, a]));
  return userRows.map((u) => {
    const act = activityByUser.get(u.userId);
    return {
      userId: u.userId,
      name: u.name,
      email: u.email,
      emailVerified: u.emailVerified,
      role: u.role ?? "CUSTOMER",
      active: u.role ? Boolean(u.active) : true,
      assignedAt: u.assignedAt?.toISOString() ?? null,
      createdAt: u.createdAt.toISOString(),
      actionCount: Number(act?.actionCount ?? 0),
      lastActivityAt: act?.lastActivityAt ?? null
    };
  });
}
async function provisionStaffAccountInDb(params) {
  const db = assertDbConfigured();
  const cleanEmail = params.email.trim().toLowerCase();
  const now = /* @__PURE__ */ new Date();
  const txResult = await db.transaction(async (tx) => {
    const [existingUser] = await tx.select().from(users).where(eq4(users.email, cleanEmail)).limit(1);
    let targetUserId;
    if (existingUser) {
      targetUserId = existingUser.id;
    } else {
      targetUserId = crypto3.randomUUID();
      await tx.insert(users).values({
        id: targetUserId,
        name: params.name,
        email: cleanEmail,
        emailVerified: false
      });
    }
    await tx.insert(staffRoles).values({
      userId: targetUserId,
      role: params.role,
      assignedByUserId: params.actor.uid,
      active: true,
      assignedAt: now,
      updatedAt: now
    }).onConflictDoUpdate({
      target: staffRoles.userId,
      set: {
        role: params.role,
        assignedByUserId: params.actor.uid,
        active: true,
        updatedAt: now
      }
    });
    await tx.insert(governanceAuditLog).values({
      entityType: "STAFF",
      entityLabel: cleanEmail,
      productId: null,
      actorUserId: params.actor.uid,
      actorEmail: params.actor.email,
      actorRole: "OWNER_ADMIN",
      action: "STAFF_PROVISIONED",
      fromState: null,
      toState: null,
      reason: params.reason,
      revisionSnapshot: {
        targetUserId,
        targetEmail: cleanEmail,
        assignedRole: params.role
      }
    });
    return { ok: true, targetUserId };
  });
  let emailNotificationStatus = "SKIPPED_UNCONFIGURED";
  try {
    const emailOutcome = await sendAdminAccountNotification({
      eventKey: `provision:${txResult.targetUserId}:${now.toISOString()}`,
      targetEmail: cleanEmail,
      assignedRole: params.role,
      assignedByEmail: params.actor.email,
      timestamp: now.toISOString()
    });
    emailNotificationStatus = emailOutcome.deliveryStatus;
  } catch {
    emailNotificationStatus = "FAILED";
  }
  return { ok: true, statusCode: 201, emailNotificationStatus };
}
async function listAdminEmailOutbox(params) {
  const db = assertDbConfigured();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];
  if (params.status && params.status !== "ALL") {
    conditions.push(
      eq4(
        emailOutbox.deliveryStatus,
        params.status
      )
    );
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or2(
      ilike2(emailOutbox.recipient, pattern),
      ilike2(emailOutbox.subject, pattern),
      ilike2(emailOutbox.templateId, pattern)
    );
    if (expr) conditions.push(expr);
  }
  const whereClause = conditions.length > 0 ? and3(...conditions) : void 0;
  const [{ total }] = await db.select({ total: sql4`count(*)::int` }).from(emailOutbox).where(whereClause);
  const rows = await db.select({
    id: emailOutbox.id,
    eventId: emailOutbox.eventId,
    recipient: emailOutbox.recipient,
    sender: emailOutbox.sender,
    subject: emailOutbox.subject,
    templateId: emailOutbox.templateId,
    deliveryStatus: emailOutbox.deliveryStatus,
    resendMessageId: emailOutbox.resendMessageId,
    retryCount: emailOutbox.retryCount,
    failureReason: emailOutbox.failureReason,
    createdAt: emailOutbox.createdAt,
    lastAttemptAt: emailOutbox.lastAttemptAt
  }).from(emailOutbox).where(whereClause).orderBy(desc2(emailOutbox.createdAt)).limit(params.limit).offset(offset);
  return {
    items: rows.map((r) => ({
      id: r.id,
      eventId: r.eventId,
      recipient: r.recipient,
      sender: r.sender,
      subject: r.subject,
      templateId: r.templateId,
      deliveryStatus: r.deliveryStatus,
      resendMessageId: r.resendMessageId,
      retryCount: r.retryCount,
      failureReason: r.failureReason,
      createdAt: r.createdAt.toISOString(),
      lastAttemptAt: r.lastAttemptAt?.toISOString() ?? null
    })),
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit
  };
}

// src/server/repositories/contentRepository.ts
import { and as and4, asc as asc3, desc as desc3, eq as eq5, ilike as ilike3, lte as lte2, or as or3, sql as sql5 } from "drizzle-orm";
async function listPublishedBlogPosts(params) {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(48, Math.max(1, params.limit ?? 18));
  const offset = (page - 1) * limit;
  const now = /* @__PURE__ */ new Date();
  const conditions = [];
  if (!params.includeScheduled) {
    conditions.push(lte2(blogPosts.publishedAt, now));
  }
  if (params.category && params.category !== "All") {
    conditions.push(eq5(blogPosts.category, params.category));
  }
  if (params.search && params.search.trim()) {
    const pattern = `%${params.search.trim()}%`;
    conditions.push(or3(ilike3(blogPosts.title, pattern), ilike3(blogPosts.excerpt, pattern)));
  }
  const whereClause = conditions.length > 0 ? and4(...conditions) : void 0;
  const [countRow] = await db.select({ count: sql5`count(*)::int` }).from(blogPosts).where(whereClause);
  const rows = await db.select({
    id: blogPosts.id,
    slug: blogPosts.slug,
    title: blogPosts.title,
    excerpt: blogPosts.excerpt,
    featuredImageUrl: blogPosts.featuredImageUrl,
    authorName: blogPosts.authorName,
    category: blogPosts.category,
    tags: blogPosts.tags,
    publishedAt: blogPosts.publishedAt
  }).from(blogPosts).where(whereClause).orderBy(desc3(blogPosts.publishedAt)).limit(limit).offset(offset);
  const catRows = await db.selectDistinct({ category: blogPosts.category }).from(blogPosts).where(params.includeScheduled ? void 0 : lte2(blogPosts.publishedAt, now));
  return {
    posts: rows.map((r) => ({
      ...r,
      tags: Array.isArray(r.tags) ? r.tags : [],
      publishedAt: r.publishedAt.toISOString()
    })),
    total: countRow?.count ?? 0,
    page,
    limit,
    categories: catRows.map((c) => c.category).sort()
  };
}
async function getPublishedBlogPostBySlug(slug, includeScheduled = false) {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  const now = /* @__PURE__ */ new Date();
  const conditions = [eq5(blogPosts.slug, slug)];
  if (!includeScheduled) {
    conditions.push(lte2(blogPosts.publishedAt, now));
  }
  const [row] = await db.select().from(blogPosts).where(and4(...conditions)).limit(1);
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    contentHtml: row.contentHtml,
    contentText: row.contentText,
    featuredImageUrl: row.featuredImageUrl,
    authorName: row.authorName,
    category: row.category,
    tags: Array.isArray(row.tags) ? row.tags : [],
    sourceUrl: row.sourceUrl,
    publishedAt: row.publishedAt.toISOString()
  };
}
async function listShroomdexEntries(params) {
  const db = getDb();
  if (!db) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  const conditions = [];
  if (params.potencyLevel && params.potencyLevel >= 1 && params.potencyLevel <= 5) {
    conditions.push(eq5(shroomdexEntries.potencyLevel, params.potencyLevel));
  }
  if (params.search && params.search.trim()) {
    const pattern = `%${params.search.trim()}%`;
    conditions.push(
      or3(
        ilike3(shroomdexEntries.name, pattern),
        ilike3(shroomdexEntries.species, pattern),
        ilike3(shroomdexEntries.effectsSummary, pattern)
      )
    );
  }
  const rows = await db.select().from(shroomdexEntries).where(conditions.length > 0 ? and4(...conditions) : void 0).orderBy(asc3(shroomdexEntries.sortOrder));
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    species: r.species,
    potencyLabel: r.potencyLabel,
    potencyLevel: r.potencyLevel,
    origin: r.origin,
    visualNotes: r.visualNotes,
    effectsSummary: r.effectsSummary,
    dosageGuide: r.dosageGuide,
    imageUrl: r.imageUrl,
    featured: r.featured
  }));
}

// src/server/repositories/formsRepository.ts
import crypto4 from "crypto";
import { and as and5, desc as desc4, eq as eq6, gte as gte2 } from "drizzle-orm";
var RECENT_CONTACT_WINDOW_MS = 10 * 60 * 1e3;
var memoryContactDedupeMap = /* @__PURE__ */ new Map();
function computeContactDedupeHash(input) {
  const normalized = [
    input.email.trim().toLowerCase(),
    input.topic.trim(),
    input.message.trim().replace(/\s+/g, " ").toLowerCase()
  ].join("|");
  return crypto4.createHash("sha256").update(normalized).digest("hex");
}
async function recordNewsletterSubscription(params) {
  const cleanEmail = params.email.trim().toLowerCase();
  const consentSource = params.consentSource ?? "storefront_footer";
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    const demoToken = crypto4.randomBytes(16).toString("hex");
    let emailStatus2 = "SKIPPED_UNCONFIGURED";
    try {
      const emailOutcome = await sendNewsletterConfirmationEmail({
        subscriberId: `demo-${demoToken}`,
        email: cleanEmail,
        unsubscribeUrl: `${params.appBaseUrl}/api/newsletter/unsubscribe?token=${demoToken}`,
        consentSource
      });
      emailStatus2 = emailOutcome.deliveryStatus;
    } catch {
      emailStatus2 = "SKIPPED_UNCONFIGURED";
    }
    return {
      accepted: true,
      persisted: false,
      alreadySubscribed: false,
      emailStatus: emailStatus2,
      message: `Validation passed for ${cleanEmail}. Connect Neon DATABASE_URL to persist newsletter consent records.`
    };
  }
  const existing = await db.select().from(newsletterSubscribers).where(eq6(newsletterSubscribers.email, cleanEmail)).limit(1);
  const now = /* @__PURE__ */ new Date();
  let subscriberId;
  let unsubscribeToken;
  let alreadySubscribed = false;
  if (existing[0]) {
    subscriberId = existing[0].id;
    unsubscribeToken = existing[0].unsubscribeToken;
    alreadySubscribed = existing[0].status === "SUBSCRIBED";
    if (!alreadySubscribed) {
      await db.update(newsletterSubscribers).set({
        status: "SUBSCRIBED",
        consentRecorded: true,
        consentSource,
        consentedAt: now,
        unsubscribedAt: null,
        updatedAt: now
      }).where(eq6(newsletterSubscribers.id, existing[0].id));
    }
  } else {
    unsubscribeToken = crypto4.randomBytes(24).toString("hex");
    const [inserted] = await db.insert(newsletterSubscribers).values({
      email: cleanEmail,
      status: "SUBSCRIBED",
      consentRecorded: true,
      consentSource,
      unsubscribeToken,
      consentedAt: now
    }).returning();
    subscriberId = inserted.id;
  }
  let emailStatus = "SKIPPED_UNCONFIGURED";
  if (!alreadySubscribed) {
    try {
      const emailOutcome = await sendNewsletterConfirmationEmail({
        subscriberId,
        email: cleanEmail,
        unsubscribeUrl: `${params.appBaseUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`,
        consentSource
      });
      emailStatus = emailOutcome.deliveryStatus;
    } catch {
      emailStatus = "FAILED";
    }
  }
  return {
    accepted: true,
    persisted: true,
    alreadySubscribed,
    emailStatus,
    message: alreadySubscribed ? `${cleanEmail} is already registered for Shroom Bros UK updates.` : `Consent recorded for ${cleanEmail}. Thank you for subscribing to Shroom Bros UK updates.`
  };
}
async function unsubscribeNewsletterByToken(token) {
  const cleanToken = token.trim();
  if (!/^[a-f0-9]{16,128}$/i.test(cleanToken)) {
    return { ok: false, message: "Invalid unsubscribe token format." };
  }
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    return {
      ok: false,
      message: "Newsletter unsubscribe requires an active Neon database connection."
    };
  }
  const existing = await db.select().from(newsletterSubscribers).where(eq6(newsletterSubscribers.unsubscribeToken, cleanToken)).limit(1);
  if (!existing[0]) {
    return { ok: false, message: "Unsubscribe link not found or expired." };
  }
  const now = /* @__PURE__ */ new Date();
  await db.update(newsletterSubscribers).set({
    status: "UNSUBSCRIBED",
    unsubscribedAt: now,
    updatedAt: now
  }).where(eq6(newsletterSubscribers.id, existing[0].id));
  return {
    ok: true,
    message: `${existing[0].email} has been unsubscribed from Shroom Bros UK mailing updates.`
  };
}
async function recordContactSubmission(params) {
  const dedupeHash = computeContactDedupeHash(params);
  const windowStart = new Date(Date.now() - RECENT_CONTACT_WINDOW_MS);
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    const prevTimestamp = memoryContactDedupeMap.get(dedupeHash);
    if (prevTimestamp && prevTimestamp > windowStart.getTime()) {
      return {
        accepted: false,
        duplicateDetected: true,
        persisted: false,
        message: "A matching inquiry was recently submitted. Please wait before resending."
      };
    }
    memoryContactDedupeMap.set(dedupeHash, Date.now());
    const referenceCode2 = `SB-INQ-${Date.now().toString(36).toUpperCase()}`;
    let supportNotificationStatus2 = "SKIPPED_UNCONFIGURED";
    let customerAcknowledgementStatus2 = "SKIPPED_UNCONFIGURED";
    try {
      const dispatch = await sendContactFormEmails({
        referenceCode: referenceCode2,
        name: params.name,
        email: params.email,
        topic: params.topic,
        message: params.message
      });
      supportNotificationStatus2 = dispatch.supportNotification.deliveryStatus;
      customerAcknowledgementStatus2 = dispatch.customerAcknowledgement.deliveryStatus;
    } catch {
    }
    return {
      accepted: true,
      duplicateDetected: false,
      persisted: false,
      referenceCode: referenceCode2,
      emailDispatch: {
        supportNotificationStatus: supportNotificationStatus2,
        customerAcknowledgementStatus: customerAcknowledgementStatus2
      },
      message: `Inquiry validated (${referenceCode2}). Connect Neon DATABASE_URL for persistent storage; direct support is available at support@shroombros.uk.`
    };
  }
  const recentMatches = await db.select({ id: contactSubmissions.id }).from(contactSubmissions).where(
    and5(
      eq6(contactSubmissions.dedupeHash, dedupeHash),
      gte2(contactSubmissions.createdAt, windowStart)
    )
  ).orderBy(desc4(contactSubmissions.createdAt)).limit(1);
  if (recentMatches[0]) {
    return {
      accepted: false,
      duplicateDetected: true,
      persisted: false,
      message: "A matching inquiry was already received recently. Please avoid duplicate submissions."
    };
  }
  const referenceCode = `SB-INQ-${Date.now().toString(36).toUpperCase()}-${crypto4.randomBytes(2).toString("hex").toUpperCase()}`;
  await db.insert(contactSubmissions).values({
    referenceCode,
    name: params.name,
    email: params.email,
    topic: params.topic,
    message: params.message,
    dedupeHash,
    status: "RECEIVED"
  });
  let supportNotificationStatus = "FAILED";
  let customerAcknowledgementStatus = "FAILED";
  try {
    const dispatch = await sendContactFormEmails({
      referenceCode,
      name: params.name,
      email: params.email,
      topic: params.topic,
      message: params.message
    });
    supportNotificationStatus = dispatch.supportNotification.deliveryStatus;
    customerAcknowledgementStatus = dispatch.customerAcknowledgement.deliveryStatus;
  } catch {
  }
  return {
    accepted: true,
    duplicateDetected: false,
    persisted: true,
    referenceCode,
    emailDispatch: {
      supportNotificationStatus,
      customerAcknowledgementStatus
    },
    message: `Inquiry logged under reference ${referenceCode}. Our UK support team responds via support@shroombros.uk.`
  };
}

// src/server/repositories/ordersRepository.ts
import crypto5 from "crypto";
import { and as and6, desc as desc5, eq as eq7, ilike as ilike4, or as or4, sql as sql6 } from "drizzle-orm";
var VALID_ORDER_STATUSES = /* @__PURE__ */ new Set([
  "PENDING_PAYMENT",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED"
]);
function assertDb() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  return db;
}
function toDto(row) {
  const rawMethod = row.shippingMethod;
  const shippingMethod = rawMethod === "europe" || rawMethod === "international" ? rawMethod : "uk";
  const paymentMethod = row.paymentMethod === "crypto" ? "crypto" : "bank_transfer";
  const status = VALID_ORDER_STATUSES.has(row.status) ? row.status : "PENDING_PAYMENT";
  return {
    id: row.id,
    orderReference: row.orderReference,
    status,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone ?? "",
    country: row.country,
    addressLine1: row.addressLine1,
    city: row.city,
    postcode: row.postcode,
    shippingMethod,
    shippingLabel: row.shippingLabel,
    paymentMethod,
    subtotalGbp: Number(row.subtotalGbp),
    shippingGbp: Number(row.shippingGbp),
    totalGbp: Number(row.totalGbp),
    items: Array.isArray(row.items) ? row.items : [],
    trackingNumber: row.trackingNumber,
    customerNotes: row.customerNotes,
    adminNotes: row.adminNotes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}
async function createOrder(input) {
  const db = assertDb();
  const suffix = crypto5.randomBytes(3).toString("hex").toUpperCase();
  const orderReference = `SB-UK-${suffix}`;
  const [created] = await db.insert(orders).values({
    orderReference,
    status: "PENDING_PAYMENT",
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerPhone: input.customerPhone,
    country: input.country,
    addressLine1: input.addressLine1,
    city: input.city,
    postcode: input.postcode,
    shippingMethod: input.shippingMethod,
    shippingLabel: input.shippingLabel,
    paymentMethod: input.paymentMethod,
    subtotalGbp: input.subtotalGbp.toFixed(2),
    shippingGbp: input.shippingGbp.toFixed(2),
    totalGbp: input.totalGbp.toFixed(2),
    items: input.items,
    trackingNumber: "",
    customerNotes: input.customerNotes,
    adminNotes: "",
    excludeFromSocialProof: Boolean(input.excludeFromSocialProof)
  }).returning();
  return toDto(created);
}
async function listAdminOrders(params) {
  const db = assertDb();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];
  if (params.status && params.status !== "ALL") {
    conditions.push(eq7(orders.status, params.status));
  }
  if (params.q && params.q.trim().length > 0) {
    const pattern = `%${params.q.trim()}%`;
    conditions.push(
      or4(
        ilike4(orders.orderReference, pattern),
        ilike4(orders.customerName, pattern),
        ilike4(orders.customerEmail, pattern),
        ilike4(orders.customerPhone, pattern),
        ilike4(orders.postcode, pattern),
        ilike4(orders.trackingNumber, pattern)
      )
    );
  }
  const whereClause = conditions.length > 0 ? and6(...conditions) : void 0;
  const [rows, countRows, summaryRows] = await Promise.all([
    db.select().from(orders).where(whereClause).orderBy(desc5(orders.createdAt)).limit(params.limit).offset(offset),
    db.select({ total: sql6`count(*)::int` }).from(orders).where(whereClause),
    db.select({
      totalOrders: sql6`count(*)::int`,
      pendingPayment: sql6`count(*) filter (where ${orders.status} = 'PENDING_PAYMENT')::int`,
      processing: sql6`count(*) filter (where ${orders.status} in ('PAID', 'PROCESSING'))::int`,
      fulfilled: sql6`count(*) filter (where ${orders.status} in ('SHIPPED', 'DELIVERED'))::int`,
      cancelled: sql6`count(*) filter (where ${orders.status} = 'CANCELLED')::int`,
      totalRevenueGbp: sql6`coalesce(sum(${orders.totalGbp}) filter (where ${orders.status} <> 'CANCELLED'), 0)::float8`
    }).from(orders)
  ]);
  const summary = summaryRows[0];
  return {
    items: rows.map(toDto),
    total: Number(countRows[0]?.total ?? 0),
    page: params.page,
    limit: params.limit,
    summary: {
      totalOrders: Number(summary?.totalOrders ?? 0),
      pendingPayment: Number(summary?.pendingPayment ?? 0),
      processing: Number(summary?.processing ?? 0),
      fulfilled: Number(summary?.fulfilled ?? 0),
      cancelled: Number(summary?.cancelled ?? 0),
      totalRevenueGbp: Math.round((Number(summary?.totalRevenueGbp ?? 0) + Number.EPSILON) * 100) / 100
    }
  };
}
async function updateAdminOrder(id, patch, actor, options) {
  const db = assertDb();
  const [existing] = await db.select().from(orders).where(eq7(orders.id, id)).limit(1);
  if (!existing) return null;
  const previousStatus = VALID_ORDER_STATUSES.has(existing.status) ? existing.status : "PENDING_PAYMENT";
  const nextShippingMethod = patch.shippingMethod ?? existing.shippingMethod;
  const nextShippingLabel = nextShippingMethod === "europe" ? "European Shipping" : nextShippingMethod === "international" ? "International Shipping" : "UK Shipping";
  const subtotal = Number(existing.subtotalGbp);
  const nextShippingGbp = typeof patch.shippingGbp === "number" && Number.isFinite(patch.shippingGbp) && patch.shippingGbp >= 0 ? patch.shippingGbp : Number(existing.shippingGbp);
  const nextTotalGbp = Math.round((subtotal + nextShippingGbp) * 100) / 100;
  const [updated] = await db.update(orders).set({
    status: patch.status ?? existing.status,
    customerName: patch.customerName !== void 0 ? patch.customerName : existing.customerName,
    customerEmail: patch.customerEmail !== void 0 ? patch.customerEmail : existing.customerEmail,
    customerPhone: patch.customerPhone !== void 0 ? patch.customerPhone : existing.customerPhone,
    country: patch.country !== void 0 ? patch.country : existing.country,
    addressLine1: patch.addressLine1 !== void 0 ? patch.addressLine1 : existing.addressLine1,
    city: patch.city !== void 0 ? patch.city : existing.city,
    postcode: patch.postcode !== void 0 ? patch.postcode : existing.postcode,
    shippingMethod: nextShippingMethod,
    shippingLabel: nextShippingLabel,
    shippingGbp: nextShippingGbp.toFixed(2),
    totalGbp: nextTotalGbp.toFixed(2),
    paymentMethod: patch.paymentMethod ?? existing.paymentMethod,
    trackingNumber: patch.trackingNumber !== void 0 ? patch.trackingNumber : existing.trackingNumber,
    customerNotes: patch.customerNotes !== void 0 ? patch.customerNotes : existing.customerNotes,
    adminNotes: patch.adminNotes !== void 0 ? patch.adminNotes : existing.adminNotes,
    updatedAt: /* @__PURE__ */ new Date()
  }).where(eq7(orders.id, id)).returning();
  await db.insert(governanceAuditLog).values({
    entityType: "ORDER",
    entityLabel: updated.orderReference,
    actorUserId: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "ORDER_UPDATED",
    reason: `Order ${updated.orderReference} updated (${existing.status} -> ${updated.status})${updated.trackingNumber ? ` \xB7 Tracking: ${updated.trackingNumber}` : ""}`
  });
  const dto = toDto(updated);
  let statusEmailStatus = null;
  if (dto.status !== previousStatus && !options?.suppressStatusEmail) {
    try {
      const dispatch = await sendOrderStatusUpdateEmail({
        orderReference: dto.orderReference,
        customerName: dto.customerName,
        customerEmail: dto.customerEmail,
        previousStatus,
        newStatus: dto.status,
        shippingLabel: dto.shippingLabel,
        trackingNumber: dto.trackingNumber,
        addressSummary: `${dto.addressLine1}, ${dto.city}, ${dto.postcode}, ${dto.country}`,
        totalGbp: dto.totalGbp
      });
      statusEmailStatus = dispatch.deliveryStatus;
    } catch {
      statusEmailStatus = "FAILED";
    }
  }
  return { order: dto, statusEmailStatus };
}
async function deleteAdminOrder(id, actor) {
  const db = assertDb();
  const [deleted] = await db.delete(orders).where(eq7(orders.id, id)).returning();
  if (!deleted) return false;
  await db.insert(governanceAuditLog).values({
    entityType: "ORDER",
    entityLabel: deleted.orderReference,
    actorUserId: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: "ORDER_DELETED",
    reason: `Order ${deleted.orderReference} (${deleted.customerEmail}) deleted by ${actor.email}.`
  });
  return true;
}
async function findOrderForTracking(orderReference, email) {
  const db = assertDb();
  const cleanRef = orderReference.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();
  const [row] = await db.select().from(orders).where(
    and6(
      sql6`upper(${orders.orderReference}) = ${cleanRef}`,
      sql6`lower(${orders.customerEmail}) = ${cleanEmail}`
    )
  ).limit(1);
  return row ? toDto(row) : null;
}

// src/server/repositories/orderUpdatesRepository.ts
import crypto6 from "crypto";
import * as React2 from "react";
import { render as render2 } from "@react-email/render";
import { and as and7, desc as desc6, eq as eq8, gte as gte3, sql as sql7 } from "drizzle-orm";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

// src/server/email/templates/OrderManualUpdateEmail.tsx
import { Button as Button12, Section as Section14, Text as Text14 } from "@react-email/components";
import { Fragment as Fragment4, jsx as jsx14, jsxs as jsxs14 } from "react/jsx-runtime";
function fmt4(amount) {
  return `\xA3${Number(amount).toFixed(2)}`;
}
var BADGE_BY_TYPE = {
  payment: "Order Payment Details",
  tracking: "Tracking & Delivery Update",
  message: "Order Update",
  request: "Action Needed \xB7 Order Confirmation"
};
function OrderManualUpdateEmail(props) {
  const {
    type,
    subtype,
    orderReference,
    orderDate,
    customerName,
    addressSummary,
    items,
    totalGbp,
    subject,
    note,
    attachmentNames = [],
    paymentMethodLabel,
    bankName,
    accountName,
    accountNumber,
    sortCodeOrIban,
    paymentReference,
    paymentDueDate,
    paymentInstructions,
    carrier,
    trackingNumber,
    trackingUrl,
    shippedDate,
    estimatedDelivery,
    shippedItemSkus,
    delayReason,
    customHeadline,
    customBodyHtml,
    ctaLabel,
    ctaUrl,
    requestTopic,
    requestQuestion,
    responseDeadline
  } = props;
  const heading = type === "message" && customHeadline ? customHeadline : type === "payment" ? subtype === "payment_received" ? `Payment Received \xB7 ${orderReference}` : subtype === "payment_reminder" ? `Payment Reminder \xB7 ${orderReference}` : `Payment Details \xB7 ${orderReference}` : type === "tracking" ? subtype === "delay_notice" ? `Delivery Update \xB7 ${orderReference}` : subtype === "delivered" ? `Order Delivered \xB7 ${orderReference}` : `Tracking Details \xB7 ${orderReference}` : `Action Needed \xB7 ${orderReference}`;
  const shippedSet = Array.isArray(shippedItemSkus) && shippedItemSkus.length > 0 ? new Set(shippedItemSkus) : null;
  return /* @__PURE__ */ jsxs14(
    EmailLayout,
    {
      previewText: subject,
      badge: BADGE_BY_TYPE[type],
      heading,
      subheading: `Order ${orderReference} \xB7 ${fmt4(totalGbp)} GBP`,
      audience: "customer",
      children: [
        /* @__PURE__ */ jsxs14(Text14, { style: EMAIL_STYLES.paragraph, children: [
          "Hi ",
          customerName,
          ","
        ] }),
        type === "payment" && /* @__PURE__ */ jsxs14(Section14, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx14(Text14, { style: EMAIL_STYLES.sectionLabel, children: subtype === "payment_received" ? "Payment Confirmation" : "Payment Instructions" }),
          /* @__PURE__ */ jsxs14(Text14, { style: { fontSize: "13px", lineHeight: "1.75", margin: 0, color: EMAIL_BRAND.body }, children: [
            /* @__PURE__ */ jsx14("strong", { children: "Order Reference:" }),
            " ",
            orderReference,
            /* @__PURE__ */ jsx14("br", {}),
            /* @__PURE__ */ jsx14("strong", { children: "Amount Due (GBP):" }),
            " ",
            /* @__PURE__ */ jsx14("strong", { style: { color: EMAIL_BRAND.primary }, children: fmt4(totalGbp) }),
            /* @__PURE__ */ jsx14("br", {}),
            paymentMethodLabel ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Payment Method:" }),
              " ",
              paymentMethodLabel,
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            bankName ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Bank / Provider:" }),
              " ",
              bankName,
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            accountName ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Account / Wallet Name:" }),
              " ",
              accountName,
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            accountNumber ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Account Number / Wallet Address:" }),
              " ",
              /* @__PURE__ */ jsx14("span", { style: { fontFamily: "monospace", fontWeight: 700 }, children: accountNumber }),
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            sortCodeOrIban ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Sort Code / IBAN / Network:" }),
              " ",
              sortCodeOrIban,
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            paymentReference ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Reference to Quote:" }),
              " ",
              /* @__PURE__ */ jsx14("strong", { style: { color: EMAIL_BRAND.ink }, children: paymentReference }),
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            paymentDueDate ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Due Date:" }),
              " ",
              paymentDueDate,
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null
          ] }),
          paymentInstructions ? /* @__PURE__ */ jsx14(Text14, { style: { ...EMAIL_STYLES.paragraph, marginTop: "12px", marginBottom: 0 }, children: paymentInstructions }) : null,
          /* @__PURE__ */ jsxs14(Text14, { style: { fontSize: "12px", color: EMAIL_BRAND.muted, margin: "12px 0 0" }, children: [
            "Reply directly to this email with your payment confirmation or screenshot so our team can dispatch your parcel promptly. Official payment methods are also listed at",
            " ",
            /* @__PURE__ */ jsx14("a", { href: `${EMAIL_BRAND.siteUrl}/payment-policy`, style: { color: EMAIL_BRAND.primary }, children: "shroombros.uk/payment-policy" }),
            "."
          ] })
        ] }),
        type === "tracking" && /* @__PURE__ */ jsxs14(Section14, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx14(Text14, { style: EMAIL_STYLES.sectionLabel, children: "Shipment & Tracking Details" }),
          /* @__PURE__ */ jsxs14(Text14, { style: { fontSize: "13px", lineHeight: "1.75", margin: 0, color: EMAIL_BRAND.body }, children: [
            carrier ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Carrier:" }),
              " ",
              carrier,
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            trackingNumber ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Tracking Number:" }),
              " ",
              /* @__PURE__ */ jsx14("span", { style: { fontFamily: "monospace", fontWeight: 700, color: EMAIL_BRAND.ink }, children: trackingNumber }),
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            shippedDate ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Dispatch Date:" }),
              " ",
              shippedDate,
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            estimatedDelivery ? /* @__PURE__ */ jsxs14(Fragment4, { children: [
              /* @__PURE__ */ jsx14("strong", { children: "Estimated Delivery:" }),
              " ",
              estimatedDelivery,
              /* @__PURE__ */ jsx14("br", {})
            ] }) : null,
            /* @__PURE__ */ jsx14("strong", { children: "Delivery Address:" }),
            " ",
            addressSummary
          ] }),
          delayReason ? /* @__PURE__ */ jsxs14(Text14, { style: { ...EMAIL_STYLES.paragraph, marginTop: "12px", marginBottom: 0 }, children: [
            /* @__PURE__ */ jsx14("strong", { children: "Delivery Notice:" }),
            " ",
            delayReason
          ] }) : null,
          trackingUrl ? /* @__PURE__ */ jsx14(Section14, { style: { marginTop: "14px" }, children: /* @__PURE__ */ jsx14(Button12, { href: trackingUrl, style: EMAIL_STYLES.primaryButton, children: "Track Your Parcel" }) }) : null
        ] }),
        type === "message" && /* @__PURE__ */ jsxs14(Section14, { style: EMAIL_STYLES.card, children: [
          customBodyHtml ? /* @__PURE__ */ jsx14(
            "div",
            {
              style: { fontSize: "14px", lineHeight: "1.65", color: EMAIL_BRAND.body },
              dangerouslySetInnerHTML: { __html: customBodyHtml }
            }
          ) : null,
          ctaLabel && ctaUrl ? /* @__PURE__ */ jsx14(Section14, { style: { marginTop: "14px" }, children: /* @__PURE__ */ jsx14(Button12, { href: ctaUrl, style: EMAIL_STYLES.primaryButton, children: ctaLabel }) }) : null
        ] }),
        type === "request" && /* @__PURE__ */ jsxs14(Section14, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsx14(Text14, { style: EMAIL_STYLES.sectionLabel, children: requestTopic || "Information Needed for Your Order" }),
          requestQuestion ? /* @__PURE__ */ jsx14(Text14, { style: { ...EMAIL_STYLES.paragraph, marginBottom: "10px" }, children: requestQuestion }) : null,
          responseDeadline ? /* @__PURE__ */ jsxs14(Text14, { style: { fontSize: "13px", margin: "0 0 8px", color: EMAIL_BRAND.ink }, children: [
            /* @__PURE__ */ jsx14("strong", { children: "Please reply by:" }),
            " ",
            responseDeadline
          ] }) : null,
          /* @__PURE__ */ jsx14(Text14, { style: { fontSize: "12px", lineHeight: "1.55", margin: 0, color: EMAIL_BRAND.muted }, children: "Simply reply directly to this email with your confirmation. For your security, Shroom Bros UK will never ask for your password or full payment card number." })
        ] }),
        note && note.trim().length > 0 && /* @__PURE__ */ jsxs14(
          Section14,
          {
            style: {
              backgroundColor: "#fdf3f9",
              borderLeft: `4px solid ${EMAIL_BRAND.primary}`,
              borderRadius: "8px",
              padding: "12px 16px",
              margin: "16px 0"
            },
            children: [
              /* @__PURE__ */ jsx14(Text14, { style: { ...EMAIL_STYLES.sectionLabel, marginBottom: "4px" }, children: "Note from Shroom Bros UK Support" }),
              /* @__PURE__ */ jsx14(Text14, { style: { fontSize: "13px", lineHeight: "1.6", margin: 0, color: EMAIL_BRAND.body }, children: note })
            ]
          }
        ),
        attachmentNames.length > 0 && /* @__PURE__ */ jsxs14(Text14, { style: { fontSize: "12px", color: EMAIL_BRAND.muted, margin: "12px 0" }, children: [
          /* @__PURE__ */ jsxs14("strong", { children: [
            "Attached files (",
            attachmentNames.length,
            "):"
          ] }),
          " ",
          attachmentNames.join(", ")
        ] }),
        /* @__PURE__ */ jsxs14(Section14, { style: EMAIL_STYLES.card, children: [
          /* @__PURE__ */ jsxs14(Text14, { style: EMAIL_STYLES.sectionLabel, children: [
            "Order Summary \xB7 ",
            orderReference,
            " (",
            orderDate,
            ")"
          ] }),
          /* @__PURE__ */ jsx14(
            "table",
            {
              width: "100%",
              cellPadding: 0,
              cellSpacing: 0,
              style: { borderCollapse: "collapse", fontSize: "12px", color: EMAIL_BRAND.body },
              children: /* @__PURE__ */ jsx14("tbody", { children: items.map((item, idx) => {
                const isShipped = !shippedSet || shippedSet.has(item.sku);
                return /* @__PURE__ */ jsxs14("tr", { children: [
                  /* @__PURE__ */ jsxs14(
                    "td",
                    {
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "6px 8px 6px 0"
                      },
                      children: [
                        /* @__PURE__ */ jsx14("strong", { style: { color: EMAIL_BRAND.ink }, children: item.name }),
                        " (",
                        item.variantLabel,
                        ") \xD7 ",
                        item.quantity,
                        shippedSet ? /* @__PURE__ */ jsxs14(
                          "span",
                          {
                            style: {
                              marginLeft: "6px",
                              fontSize: "11px",
                              fontWeight: 700,
                              color: isShipped ? "#047857" : "#b45309"
                            },
                            children: [
                              "[",
                              isShipped ? "Included in this parcel" : "Still to come",
                              "]"
                            ]
                          }
                        ) : null
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsx14(
                    "td",
                    {
                      align: "right",
                      style: {
                        borderBottom: `1px solid ${EMAIL_BRAND.border}`,
                        padding: "6px 0",
                        fontWeight: 700,
                        whiteSpace: "nowrap"
                      },
                      children: fmt4(item.unitPriceGbp * item.quantity)
                    }
                  )
                ] }, `${item.sku}-${idx}`);
              }) })
            }
          ),
          /* @__PURE__ */ jsxs14(Text14, { style: { fontSize: "13px", fontWeight: 700, margin: "10px 0 0", color: EMAIL_BRAND.ink }, children: [
            "Order Total: ",
            /* @__PURE__ */ jsx14("span", { style: { color: EMAIL_BRAND.primary }, children: fmt4(totalGbp) })
          ] })
        ] }),
        /* @__PURE__ */ jsx14(Section14, { style: { marginTop: "16px" }, children: /* @__PURE__ */ jsx14(Button12, { href: `${EMAIL_BRAND.siteUrl}/track-your-order`, style: EMAIL_STYLES.primaryButton, children: "View & Track Your Order" }) })
      ]
    }
  );
}

// src/server/repositories/orderUpdatesRepository.ts
var MAX_FILE_BYTES = 5 * 1024 * 1024;
var MAX_TOTAL_BYTES = 10 * 1024 * 1024;
var PER_ORDER_HOURLY_LIMIT = 10;
var PER_ADMIN_HOURLY_LIMIT = 60;
var PREVIEW_TTL_MS = 15 * 60 * 1e3;
var previewStore = /* @__PURE__ */ new Map();
function assertDb2() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  return db;
}
function sanitizeCustomMessageHtml(input) {
  let clean = input.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<iframe[\s\S]*?<\/iframe>/gi, "").replace(/<form[\s\S]*?<\/form>/gi, "").replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/javascript:/gi, "");
  clean = clean.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (full, tagName, attrs) => {
    const tag = tagName.toLowerCase();
    const isClose = full.startsWith("</");
    if (["p", "br", "strong", "b", "em", "i", "ul", "ol", "li"].includes(tag)) {
      return isClose ? `</${tag}>` : tag === "br" ? "<br />" : `<${tag}>`;
    }
    if (tag === "a") {
      if (isClose) return "</a>";
      const hrefMatch = attrs.match(/href\s*=\s*(?:"(https:\/\/[^"]+)"|'(https:\/\/[^']+)')/i);
      const safeHref = hrefMatch?.[1] || hrefMatch?.[2];
      if (!safeHref) return "";
      return `<a href="${safeHref.replace(/"/g, "&quot;")}" target="_blank" rel="noopener noreferrer">`;
    }
    return "";
  });
  if (!/<p[\s>]/i.test(clean) && clean.trim().length > 0) {
    clean = clean.split(/\n{2,}/).map((para) => `<p>${para.trim().replace(/\n/g, "<br />")}</p>`).join("");
  }
  return clean.trim();
}
function validateHttpsUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
function validateAttachmentMagicBytes(buf, filename) {
  const safeName = filename.replace(/[^a-zA-Z0-9._ -]/g, "_").replace(/\s+/g, " ").trim().slice(0, 120) || "attachment";
  if (buf.length === 0) {
    return { valid: false, detectedType: "", safeName, reason: "Empty file" };
  }
  if (buf.length > MAX_FILE_BYTES) {
    return { valid: false, detectedType: "", safeName, reason: "Exceeds 5 MB file limit" };
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { valid: true, detectedType: "application/pdf", safeName: safeName.endsWith(".pdf") ? safeName : `${safeName}.pdf` };
  }
  if (buf.length >= 8 && buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71) {
    return { valid: true, detectedType: "image/png", safeName: safeName.endsWith(".png") ? safeName : `${safeName}.png` };
  }
  if (buf.length >= 3 && buf[0] === 255 && buf[1] === 216 && buf[2] === 255) {
    return { valid: true, detectedType: "image/jpeg", safeName: /\.(jpe?g)$/i.test(safeName) ? safeName : `${safeName}.jpg` };
  }
  return {
    valid: false,
    detectedType: "",
    safeName,
    reason: "Unsupported file content (only verified PDF, PNG, and JPG files are allowed)"
  };
}
function sanitizePdfText(s) {
  return s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/[^\x20-\x7E\xA3]/g, "");
}
async function generateOrderReceiptPdf(order) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let y = 790;
  page.drawText("SHROOM BROS UK \u2014 ORDER RECEIPT", {
    x: 48,
    y,
    size: 16,
    font: bold,
    color: rgb(0.784, 0.071, 0.518)
  });
  y -= 24;
  page.drawText(sanitizePdfText(`Order Reference: ${order.orderReference}   |   Status: ${order.status}`), {
    x: 48,
    y,
    size: 10,
    font: bold,
    color: rgb(0.1, 0.1, 0.1)
  });
  y -= 16;
  page.drawText(sanitizePdfText(`Customer: ${order.customerName} (${order.customerEmail})`), {
    x: 48,
    y,
    size: 10,
    font
  });
  y -= 14;
  page.drawText(
    sanitizePdfText(`Delivery: ${order.addressLine1}, ${order.city}, ${order.postcode}, ${order.country}`),
    { x: 48, y, size: 10, font }
  );
  y -= 28;
  page.drawText("Items:", { x: 48, y, size: 11, font: bold });
  y -= 16;
  const items = Array.isArray(order.items) ? order.items : [];
  for (const item of items) {
    const lineTotal = (Number(item.unitPriceGbp) * Number(item.quantity)).toFixed(2);
    page.drawText(
      sanitizePdfText(`${item.quantity}x ${item.name} (${item.variantLabel}) \u2014 \xA3${lineTotal}`),
      { x: 48, y, size: 9.5, font }
    );
    y -= 14;
    if (y < 100) break;
  }
  y -= 14;
  page.drawText(sanitizePdfText(`Subtotal: \xA3${Number(order.subtotalGbp).toFixed(2)}`), { x: 48, y, size: 10, font });
  y -= 14;
  page.drawText(sanitizePdfText(`Shipping (${order.shippingLabel}): \xA3${Number(order.shippingGbp).toFixed(2)}`), {
    x: 48,
    y,
    size: 10,
    font
  });
  y -= 16;
  page.drawText(sanitizePdfText(`Grand Total (GBP): \xA3${Number(order.totalGbp).toFixed(2)}`), {
    x: 48,
    y,
    size: 12,
    font: bold,
    color: rgb(0.784, 0.071, 0.518)
  });
  const bytes = await doc.save();
  return Buffer.from(bytes);
}
function defaultSubjectFor(type, orderReference) {
  switch (type) {
    case "payment":
      return `Payment details for your order ${orderReference}`;
    case "tracking":
      return `Your order ${orderReference} has shipped: tracking inside`;
    case "request":
      return `Action needed: please confirm your details for order ${orderReference}`;
    default:
      return `An update on your order ${orderReference}`;
  }
}
async function previewOrderUpdate(orderId, input, actor) {
  const db = assertDb2();
  const [order] = await db.select().from(orders).where(eq8(orders.id, orderId)).limit(1);
  if (!order) {
    throw new Error("ORDER_NOT_FOUND");
  }
  const note = String(input.note ?? "").trim().slice(0, 1e3);
  const rawSubject = String(input.subject ?? "").trim();
  if (/[\r\n]/.test(rawSubject)) {
    throw new Error("Subject contains invalid header characters.");
  }
  const subject = (rawSubject || defaultSubjectFor(input.type, order.orderReference)).slice(0, 160);
  const fields = input.structuredFields ?? {};
  const warnings = [];
  if (input.type === "payment" && order.status === "PAID" && input.subtype !== "payment_received") {
    warnings.push("This order is already marked PAID. Double-check before sending payment instructions or reminders.");
  }
  if (input.type === "tracking" && (order.status === "CANCELLED" || order.status === "PENDING_PAYMENT")) {
    warnings.push(`This order is currently ${order.status}. Confirm dispatch status before sending tracking details.`);
  }
  const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1e3);
  const recentSameType = await db.select({ createdAt: orderUpdates.createdAt }).from(orderUpdates).where(
    and7(
      eq8(orderUpdates.orderId, orderId),
      eq8(orderUpdates.type, input.type),
      eq8(orderUpdates.isTest, false),
      gte3(orderUpdates.createdAt, tenMinsAgo)
    )
  ).orderBy(desc6(orderUpdates.createdAt)).limit(1);
  if (recentSameType.length > 0) {
    warnings.push(
      `You already sent a ${input.type} update for this order at ${recentSameType[0].createdAt.toISOString().slice(11, 16)} UTC.`
    );
  }
  if (input.type === "payment") {
    const accountNumber = String(fields.accountNumber ?? "").trim();
    const accountName = String(fields.accountName ?? "").trim();
    if (accountNumber || accountName) {
      const [lastPayment] = await db.select({ structuredFields: orderUpdates.structuredFields }).from(orderUpdates).where(and7(eq8(orderUpdates.type, "payment"), eq8(orderUpdates.isTest, false))).orderBy(desc6(orderUpdates.createdAt)).limit(1);
      if (lastPayment) {
        const prevNum = String(lastPayment.structuredFields?.accountNumber ?? "").trim();
        const prevName = String(lastPayment.structuredFields?.accountName ?? "").trim();
        if (prevNum && accountNumber && prevNum !== accountNumber || prevName && accountName && prevName !== accountName) {
          warnings.push("Details differ from your usual payment details previously sent for this store. Verify carefully before sending.");
        }
      }
    }
  }
  const attachmentsMeta = [];
  const attachmentPayloads = [];
  let totalBytes = 0;
  if (input.attachOrderReceiptPdf) {
    const pdfBuf = await generateOrderReceiptPdf(order);
    const filename = `Shroom-Bros-UK-Receipt-${order.orderReference}.pdf`;
    totalBytes += pdfBuf.length;
    attachmentsMeta.push({ name: filename, contentType: "application/pdf", sizeBytes: pdfBuf.length });
    attachmentPayloads.push({ filename, content: pdfBuf, contentType: "application/pdf" });
  }
  for (const att of input.attachments ?? []) {
    const buf = Buffer.from(String(att.base64 ?? ""), "base64");
    const check2 = validateAttachmentMagicBytes(buf, String(att.name ?? "attachment"));
    if (!check2.valid) {
      throw new Error(`Invalid attachment "${att.name}": ${check2.reason}`);
    }
    totalBytes += buf.length;
    if (totalBytes > MAX_TOTAL_BYTES) {
      throw new Error("Total attachment size exceeds 10 MB limit.");
    }
    attachmentsMeta.push({ name: check2.safeName, contentType: check2.detectedType, sizeBytes: buf.length });
    attachmentPayloads.push({ filename: check2.safeName, content: buf, contentType: check2.detectedType });
  }
  let safeTrackingUrl;
  if (input.type === "tracking") {
    const rawTrackingUrl = String(fields.trackingUrl ?? "").trim();
    if (rawTrackingUrl) {
      const validated = validateHttpsUrl(rawTrackingUrl);
      if (!validated) {
        throw new Error("Tracking URL must be a valid HTTPS link.");
      }
      safeTrackingUrl = validated;
    }
  }
  let safeCustomBodyHtml;
  let safeCtaUrl;
  if (input.type === "message") {
    safeCustomBodyHtml = sanitizeCustomMessageHtml(String(fields.bodyHtml ?? fields.body ?? ""));
    const rawCta = String(fields.ctaUrl ?? "").trim();
    if (rawCta) {
      const validated = validateHttpsUrl(rawCta);
      if (!validated) throw new Error("CTA URL must be a valid HTTPS link.");
      safeCtaUrl = validated;
    }
  }
  const linkedStatusChange = input.linkedStatusChange && VALID_ORDER_STATUSES.has(input.linkedStatusChange) ? input.linkedStatusChange : null;
  const templateProps = {
    type: input.type,
    subtype: input.subtype || input.type,
    orderReference: order.orderReference,
    orderDate: order.createdAt.toISOString().slice(0, 10),
    customerName: order.customerName,
    addressSummary: `${order.addressLine1}, ${order.city}, ${order.postcode}, ${order.country}`,
    items: Array.isArray(order.items) ? order.items : [],
    totalGbp: Number(order.totalGbp),
    subject,
    note,
    attachmentNames: attachmentsMeta.map((a) => a.name),
    paymentMethodLabel: String(fields.paymentMethodLabel ?? ""),
    bankName: String(fields.bankName ?? ""),
    accountName: String(fields.accountName ?? ""),
    accountNumber: String(fields.accountNumber ?? ""),
    sortCodeOrIban: String(fields.sortCodeOrIban ?? ""),
    paymentReference: String(fields.paymentReference ?? order.orderReference),
    paymentDueDate: String(fields.paymentDueDate ?? ""),
    paymentInstructions: String(fields.paymentInstructions ?? ""),
    carrier: String(fields.carrier ?? ""),
    trackingNumber: String(fields.trackingNumber ?? ""),
    trackingUrl: safeTrackingUrl,
    shippedDate: String(fields.shippedDate ?? ""),
    estimatedDelivery: String(fields.estimatedDelivery ?? ""),
    shippedItemSkus: Array.isArray(fields.shippedItemSkus) ? fields.shippedItemSkus.map(String) : void 0,
    delayReason: String(fields.delayReason ?? ""),
    customHeadline: String(fields.headline ?? ""),
    customBodyHtml: safeCustomBodyHtml,
    ctaLabel: String(fields.ctaLabel ?? ""),
    ctaUrl: safeCtaUrl,
    requestTopic: String(fields.requestTopic ?? ""),
    requestQuestion: String(fields.requestQuestion ?? ""),
    responseDeadline: String(fields.responseDeadline ?? "")
  };
  const element = React2.createElement(OrderManualUpdateEmail, templateProps);
  const [renderedHtml, renderedText] = await Promise.all([
    render2(element),
    render2(element, { plainText: true })
  ]);
  const renderedHtmlHash = crypto6.createHash("sha256").update(renderedHtml).digest("hex");
  const previewId = crypto6.randomBytes(16).toString("hex");
  const now = Date.now();
  for (const [k, v] of previewStore.entries()) {
    if (v.expiresAt < now) previewStore.delete(k);
  }
  previewStore.set(previewId, {
    previewId,
    orderId: order.id,
    orderReference: order.orderReference,
    adminUserId: actor.uid,
    adminEmail: actor.email,
    recipient: order.customerEmail,
    type: input.type,
    subtype: input.subtype || input.type,
    subject,
    note,
    structuredFields: fields,
    linkedStatusChange,
    copyToAdmin: Boolean(input.copyToAdmin),
    renderedHtml,
    renderedText,
    renderedHtmlHash,
    attachmentsMeta,
    attachmentPayloads,
    warnings,
    expiresAt: now + PREVIEW_TTL_MS
  });
  return {
    previewId,
    orderReference: order.orderReference,
    customerName: order.customerName,
    recipient: order.customerEmail,
    subject,
    html: renderedHtml,
    text: renderedText,
    renderedHtmlHash,
    attachments: attachmentsMeta,
    warnings,
    linkedStatusChange
  };
}
async function sendPreviewedOrderUpdate(orderId, params, actor) {
  const db = assertDb2();
  const preview = previewStore.get(params.previewId);
  if (!preview || preview.expiresAt < Date.now()) {
    throw new Error("PREVIEW_EXPIRED: Preview expired or invalid. Please preview again before sending.");
  }
  if (preview.orderId !== orderId || preview.adminUserId !== actor.uid) {
    throw new Error("PREVIEW_MISMATCH: Preview does not match this order or admin user.");
  }
  if (preview.type === "payment" && !params.sendTestToMe && !params.paymentDetailsChecked) {
    throw new Error("Please confirm you have checked the payment/account details before sending.");
  }
  const effectiveUpdateId = params.sendTestToMe ? `test:${params.updateId}:${Date.now()}` : params.updateId;
  if (!params.sendTestToMe) {
    const [existing] = await db.select().from(orderUpdates).where(eq8(orderUpdates.updateId, effectiveUpdateId)).limit(1);
    if (existing) {
      return {
        idempotentReplay: true,
        update: existing
      };
    }
  }
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1e3);
  const [[orderRate], [adminRate]] = await Promise.all([
    db.select({ cnt: sql7`count(*)::int` }).from(orderUpdates).where(and7(eq8(orderUpdates.orderId, orderId), gte3(orderUpdates.createdAt, oneHourAgo))),
    db.select({ cnt: sql7`count(*)::int` }).from(orderUpdates).where(and7(eq8(orderUpdates.adminUserId, actor.uid), gte3(orderUpdates.createdAt, oneHourAgo)))
  ]);
  if ((orderRate?.cnt ?? 0) >= PER_ORDER_HOURLY_LIMIT) {
    throw new Error(`Rate limit reached (${PER_ORDER_HOURLY_LIMIT} updates per order per hour).`);
  }
  if ((adminRate?.cnt ?? 0) >= PER_ADMIN_HOURLY_LIMIT) {
    throw new Error(`Rate limit reached (${PER_ADMIN_HOURLY_LIMIT} updates per admin per hour).`);
  }
  const testRedirect = process.env.EMAIL_TEST_RECIPIENT?.trim();
  const actualRecipient = params.sendTestToMe ? actor.email : testRedirect && process.env.NODE_ENV !== "production" ? testRedirect : preview.recipient;
  const actualSubject = params.sendTestToMe ? `[TEST] ${preview.subject}` : preview.subject;
  if (!params.sendTestToMe) {
    const orderPatch = {};
    if (preview.linkedStatusChange) {
      orderPatch.status = preview.linkedStatusChange;
    }
    if (preview.type === "tracking") {
      const trk = String(preview.structuredFields.trackingNumber ?? "").trim();
      if (trk) orderPatch.trackingNumber = trk;
    }
    if (Object.keys(orderPatch).length > 0) {
      await updateAdminOrder(orderId, orderPatch, actor, { suppressStatusEmail: true });
    }
  }
  const config = getEmailConfigStatus();
  const resend = getResendClient();
  let status = "SKIPPED_UNCONFIGURED";
  let resendEmailId = null;
  let lastError = null;
  if (resend && config.canSend) {
    try {
      const response = await resend.emails.send({
        from: config.emailFrom,
        to: [actualRecipient],
        replyTo: config.supportEmail,
        subject: actualSubject,
        html: preview.renderedHtml,
        text: preview.renderedText,
        attachments: preview.attachmentPayloads.map((a) => ({
          filename: a.filename,
          content: a.content
        }))
      });
      if (response.error) {
        status = "FAILED";
        lastError = response.error.message;
      } else {
        status = "SENT";
        resendEmailId = response.data?.id ?? null;
      }
      if (!params.sendTestToMe && preview.copyToAdmin && status === "SENT") {
        await resend.emails.send({
          from: config.emailFrom,
          to: [actor.email],
          subject: `[Copy] ${preview.subject}`,
          html: preview.renderedHtml,
          text: preview.renderedText
        }).catch(() => {
        });
      }
    } catch (err) {
      status = "FAILED";
      lastError = err instanceof Error ? err.message : "Resend send failed";
    }
  } else {
    status = "SKIPPED_UNCONFIGURED";
    lastError = "Resend is not configured (set RESEND_API_KEY and RESEND_VERIFIED_DOMAIN=true).";
  }
  const [saved] = await db.insert(orderUpdates).values({
    updateId: effectiveUpdateId,
    orderId,
    orderReference: preview.orderReference,
    adminUserId: actor.uid,
    adminEmail: actor.email,
    type: preview.type,
    subtype: preview.subtype,
    structuredFields: preview.structuredFields,
    note: preview.note,
    subject: actualSubject,
    recipient: actualRecipient,
    attachments: preview.attachmentsMeta,
    linkedStatusChange: params.sendTestToMe ? null : preview.linkedStatusChange,
    copyToAdmin: params.sendTestToMe ? false : preview.copyToAdmin,
    isTest: Boolean(params.sendTestToMe),
    renderedHtmlHash: preview.renderedHtmlHash,
    renderedHtml: preview.renderedHtml,
    status,
    resendEmailId,
    lastError
  }).returning();
  await db.insert(emailOutbox).values({
    eventId: `order-manual-update:${effectiveUpdateId}`,
    recipient: actualRecipient,
    sender: config.emailFrom,
    subject: actualSubject,
    templateId: `order-manual-update:${preview.type}`,
    payload: { orderReference: preview.orderReference, type: preview.type, subtype: preview.subtype },
    deliveryStatus: status,
    resendMessageId: resendEmailId,
    failureReason: lastError,
    lastAttemptAt: /* @__PURE__ */ new Date()
  });
  await db.insert(governanceAuditLog).values({
    entityType: "ORDER_UPDATE_EMAIL",
    entityLabel: preview.orderReference,
    actorUserId: actor.uid,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: params.sendTestToMe ? "ORDER_EMAIL_TEST_SENT" : "ORDER_EMAIL_SENT",
    reason: `Sent ${preview.type} (${preview.subtype}) email to ${actualRecipient} \xB7 status=${status}${preview.linkedStatusChange && !params.sendTestToMe ? ` \xB7 linkedStatus=${preview.linkedStatusChange}` : ""}`
  });
  if (!params.sendTestToMe) {
    previewStore.delete(params.previewId);
  }
  return {
    idempotentReplay: false,
    update: saved
  };
}
async function listOrderCommunications(orderId) {
  const db = assertDb2();
  const [order] = await db.select().from(orders).where(eq8(orders.id, orderId)).limit(1);
  if (!order) return null;
  const manual = await db.select().from(orderUpdates).where(eq8(orderUpdates.orderId, orderId)).orderBy(desc6(orderUpdates.createdAt)).limit(50);
  const autoOutbox = await db.select().from(emailOutbox).where(sql7`${emailOutbox.eventId} LIKE ${`%${order.orderReference}%`}`).orderBy(desc6(emailOutbox.createdAt)).limit(30);
  return {
    orderReference: order.orderReference,
    manualUpdates: manual.map((m) => ({
      id: m.id,
      updateId: m.updateId,
      type: m.type,
      subtype: m.subtype,
      subject: m.subject,
      recipient: m.recipient,
      adminEmail: m.adminEmail,
      note: m.note,
      attachments: m.attachments,
      linkedStatusChange: m.linkedStatusChange,
      copyToAdmin: m.copyToAdmin,
      isTest: m.isTest,
      status: m.status,
      resendEmailId: m.resendEmailId,
      lastError: m.lastError,
      renderedHtml: m.renderedHtml,
      createdAt: m.createdAt.toISOString()
    })),
    automaticEmails: autoOutbox.filter((e) => !e.eventId.startsWith("order-manual-update:")).map((e) => ({
      id: e.id,
      eventId: e.eventId,
      templateId: e.templateId,
      subject: e.subject,
      recipient: e.recipient,
      deliveryStatus: e.deliveryStatus,
      failureReason: e.failureReason,
      createdAt: e.createdAt.toISOString()
    }))
  };
}

// src/server/repositories/autoBlogRepository.ts
import crypto7 from "crypto";
import { GoogleGenAI } from "@google/genai";
import { sql as drizzleSql } from "drizzle-orm";

// seo/blog.config.json
var blog_config_default = {
  enabled: true,
  killSwitchEnv: "BLOG_AUTOMATION_ENABLED",
  postsPerWeek: 3,
  publishDays: ["Monday", "Wednesday", "Friday"],
  publishTime: "09:00",
  timezone: "Europe/London",
  generateLeadDays: 2,
  requireApproval: false,
  minWords: 1100,
  maxWords: 2e3,
  languages: ["en-GB"],
  author: {
    name: "Shroom Bros UK Editorial Team",
    role: "Botanical & Mycology Desk",
    bio: "Research and editorial desk for Shroom Bros UK covering strain profiles, discreet UK & international ordering, and harm-reduction literature."
  },
  aiDisclosure: "Drafted with AI editorial assistance and verified against Shroom Bros UK's fact inventory and automated quality gates.",
  llmProvider: "gemini",
  llmModelEnv: "BLOG_LLM_MODEL",
  imageProvider: "gemini",
  imageModelEnv: "BLOG_IMAGE_MODEL",
  maxPostsPerRun: 1,
  weeklyCaps: {
    maxTokens: 12e4,
    maxImages: 9,
    maxApiCalls: 30
  },
  refreshAfterDays: 270,
  weeklyMix: ["commercial", "informational", "comparison"]
};

// seo/topic-queue.json
var topic_queue_default = {
  updatedAt: "2026-12-30T16:45:12.351Z",
  mode: "provided",
  keywordHash: "0d6f9536c8c983ca",
  cadence: "3 posts/week (Mon, Wed, Fri 09:00 Europe/London)",
  totalTopics: 36,
  topics: [
    {
      id: "topic-001",
      week: 1,
      publishDate: "2026-12-23",
      publishDay: "Wednesday",
      keyword: "shroom chocolate bars",
      secondaryKeywords: [
        "magic mushroom chocolate",
        "magic mushroom chocolates",
        "dark chocolate magic mushrooms"
      ],
      intent: "commercial",
      contentType: "Buying Guide",
      workingTitle: "How to Choose Shroom Chocolate Bars in the UK: Cocoa Styles & Sizing",
      slug: "how-to-choose-shroom-chocolate-bars-in-the-uk-cocoa-styles-sizing",
      angle: "Dark vs milk vs flavoured bars, air-tight packaging, and 10%\u201330% wholesale tiers.",
      questionsToAnswer: [
        "Which shroom chocolate bar should I choose?",
        "How are shroom chocolate bars packaged for freshness?"
      ],
      targetPage: "/product-category/shroom-chocolates",
      priority: 1,
      status: "published",
      url: "/blog/how-to-choose-shroom-chocolate-bars-in-the-uk-cocoa-styles-sizing",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/shroom-chocolates"
      ],
      wordCount: 982
    },
    {
      id: "topic-002",
      week: 1,
      publishDate: "2026-12-25",
      publishDay: "Friday",
      keyword: "how to pay with crypto",
      secondaryKeywords: [
        "pay with bitcoin for 5% off",
        "crypto payment guide",
        "5% off crypto payments"
      ],
      intent: "informational",
      contentType: "How-To Guide",
      workingTitle: "How to Pay With Crypto on Shroom Bros UK and Save 5% Automatically",
      slug: "how-to-pay-with-crypto-on-shroom-bros-uk-and-save-5-automatically",
      angle: "Step-by-step BTC, ETH, LTC, and Monero checkout walkthrough with MoonPay & Coinbase.",
      questionsToAnswer: [
        "How do I get 5% off with crypto?",
        "Which cryptocurrencies are accepted?"
      ],
      targetPage: "/how-to-pay-with-crypto",
      priority: 2,
      status: "published",
      url: "/blog/how-to-pay-with-crypto-on-shroom-bros-uk-and-save-5-automatically",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /how-to-pay-with-crypto"
      ],
      wordCount: 984
    },
    {
      id: "topic-003",
      week: 1,
      publishDate: "2027-01-06",
      publishDay: "Wednesday",
      keyword: "dried penis envy",
      secondaryKeywords: [
        "penis envy magic mushrooms",
        "penis envy mushrooms"
      ],
      intent: "comparison",
      contentType: "Strain Comparison",
      workingTitle: "Penis Envy vs Golden Teachers: Key Differences in Appearance & Profile",
      slug: "penis-envy-vs-golden-teachers-key-differences-in-appearance-profile",
      angle: "Objective botanical comparison of two flagship dried strains in our UK catalogue.",
      questionsToAnswer: [
        "What makes Penis Envy different from Golden Teachers?",
        "Which weight options are available?"
      ],
      targetPage: "/shop/penis-envy-mushrooms",
      priority: 2,
      status: "scheduled",
      url: "/blog/penis-envy-vs-golden-teachers-key-differences-in-appearance-profile",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /shop/penis-envy-mushrooms"
      ]
    },
    {
      id: "topic-004",
      week: 2,
      publishDate: "2027-01-08",
      publishDay: "Friday",
      keyword: "wholesale magic mushrooms",
      secondaryKeywords: [
        "bulk magic mushrooms",
        "wholesale shroom orders",
        "bulk order discounts"
      ],
      intent: "commercial",
      contentType: "Commercial Guide",
      workingTitle: "Wholesale & Bulk Magic Mushroom Orders UK: 6-Tier Mix-and-Match Explained",
      slug: "wholesale-bulk-magic-mushroom-orders-uk-6-tier-mix-and-match-explained",
      angle: "How to save 10% to 30% from 6+ units and generate a PDF Proforma Invoice before checkout.",
      questionsToAnswer: [
        "What is the wholesale MOQ?",
        "Can I get a PDF invoice before paying?"
      ],
      targetPage: "/wholesale",
      priority: 1,
      status: "queued",
      url: "/blog/wholesale-bulk-magic-mushroom-orders-uk-6-tier-mix-and-match-explained",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /wholesale"
      ]
    },
    {
      id: "topic-005",
      week: 2,
      publishDate: "2027-01-11",
      publishDay: "Monday",
      keyword: "dried magic mushrooms",
      secondaryKeywords: [
        "dried magic mushrooms uk",
        "psilocybin mushrooms",
        "dried psilocybin strains"
      ],
      intent: "informational",
      contentType: "Storage & Care Guide",
      workingTitle: "How to Store Dried Magic Mushrooms & Edibles for Long-Term Freshness",
      slug: "how-to-store-dried-magic-mushrooms-edibles-for-long-term-freshness",
      angle: "Protecting air-tight pouches from light, humidity, and temperature fluctuations.",
      questionsToAnswer: [
        "How should I store dried mushrooms at home?",
        "Why does air-tight sealing matter?"
      ],
      targetPage: "/product-category/magic-mushrooms",
      priority: 1,
      status: "queued",
      url: "/blog/how-to-store-dried-magic-mushrooms-edibles-for-long-term-freshness",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/magic-mushrooms"
      ]
    },
    {
      id: "topic-006",
      week: 2,
      publishDate: "2027-01-13",
      publishDay: "Wednesday",
      keyword: "magic mushroom gummies",
      secondaryKeywords: [
        "shroom gummies",
        "shroom edibles",
        "infused mushroom gummies"
      ],
      intent: "comparison",
      contentType: "Format Comparison",
      workingTitle: "Shroom Gummies vs Shroom Chocolate Bars: Which Edible Format Fits You?",
      slug: "shroom-gummies-vs-shroom-chocolate-bars-which-edible-format-fits-you",
      angle: "Comparing flavour, portability, storage, and pack sizes across edibles.",
      questionsToAnswer: [
        "Why choose gummies over chocolate bars?",
        "Can I mix gummies and chocolates for bulk discounts?"
      ],
      targetPage: "/product-category/shroom-gummies",
      priority: 1,
      status: "queued",
      url: "/blog/shroom-gummies-vs-shroom-chocolate-bars-which-edible-format-fits-you",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/shroom-gummies"
      ]
    },
    {
      id: "topic-007",
      week: 3,
      publishDate: "2027-01-15",
      publishDay: "Friday",
      keyword: "microdosing mushrooms",
      secondaryKeywords: [
        "shroom capsules",
        "microdose shroom capsules",
        "wavy capsules"
      ],
      intent: "commercial",
      contentType: "Category Spotlight",
      workingTitle: "Microdose Shroom Capsules UK: Choosing Pack Sizes & Discreet Delivery",
      slug: "microdose-shroom-capsules-uk-choosing-pack-sizes-discreet-delivery",
      angle: "Overview of wavy and microdose capsules with UK, EU, and international tracked dispatch.",
      questionsToAnswer: [
        "Where can I order microdose capsules online?",
        "How long does UK and EU delivery take?"
      ],
      targetPage: "/product-category/shroom-capsules",
      priority: 1,
      status: "queued",
      url: "/blog/microdose-shroom-capsules-uk-choosing-pack-sizes-discreet-delivery",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/shroom-capsules"
      ]
    },
    {
      id: "topic-008",
      week: 3,
      publishDate: "2027-01-18",
      publishDay: "Monday",
      keyword: "shipping policy",
      secondaryKeywords: [
        "uk and international delivery rates",
        "discreet tracked shipping"
      ],
      intent: "informational",
      contentType: "Shipping Explainer",
      workingTitle: "Discreet Tracked Shipping Explained: UK, Europe (DE/NL/ES) & Worldwide",
      slug: "discreet-tracked-shipping-explained-uk-europe-de-nl-es-worldwide",
      angle: "Same-day 11am dispatch cutoff, Free UK shipping over \xA3500, and live parcel tracking.",
      questionsToAnswer: [
        "How much is UK, EU, and international shipping?",
        "When do orders qualify for free UK delivery?"
      ],
      targetPage: "/shipping-policy",
      priority: 3,
      status: "queued",
      url: "/blog/discreet-tracked-shipping-explained-uk-europe-de-nl-es-worldwide",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /shipping-policy"
      ]
    },
    {
      id: "topic-009",
      week: 3,
      publishDate: "2027-01-20",
      publishDay: "Wednesday",
      keyword: "blue meanie shrooms",
      secondaryKeywords: [
        "blue magic mushrooms",
        "blue meanie magic mushrooms"
      ],
      intent: "comparison",
      contentType: "Strain Comparison",
      workingTitle: "Blue Meanies vs Makilla Gorilla: Comparing Two Sought-After Strains",
      slug: "blue-meanies-vs-makilla-gorilla-comparing-two-sought-after-strains",
      angle: "Blue-bruising heritage vs modern hybrid genetics in freeze-dried form.",
      questionsToAnswer: [
        "Why do Blue Meanie mushrooms bruise blue?",
        "Where can I order Blue Meanies online?"
      ],
      targetPage: "/shop/blue-meanie-magic-mushrooms",
      priority: 2,
      status: "queued",
      url: "/blog/blue-meanies-vs-makilla-gorilla-comparing-two-sought-after-strains",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /shop/blue-meanie-magic-mushrooms"
      ]
    },
    {
      id: "topic-010",
      week: 4,
      publishDate: "2027-01-22",
      publishDay: "Friday",
      keyword: "dmt vape buy",
      secondaryKeywords: [
        "dmt vape pens",
        "dmt vape cartridges",
        "dmt vapes uk"
      ],
      intent: "commercial",
      contentType: "Buying Guide",
      workingTitle: "DMT Vape Pens, Cartridges & Batteries: Complete UK & Worldwide Buyer Guide",
      slug: "dmt-vape-pens-cartridges-batteries-complete-uk-worldwide-buyer-guide",
      angle: "Hardware overview, discreet unmarked packaging, and 5% off cryptocurrency settlement.",
      questionsToAnswer: [
        "What DMT vape formats are stocked?",
        "How fast are DMT vape orders dispatched?"
      ],
      targetPage: "/product-category/dmt-vape",
      priority: 2,
      status: "queued",
      url: "/blog/dmt-vape-pens-cartridges-batteries-complete-uk-worldwide-buyer-guide",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/dmt-vape"
      ]
    },
    {
      id: "topic-011",
      week: 4,
      publishDate: "2027-01-25",
      publishDay: "Monday",
      keyword: "track your order",
      secondaryKeywords: [
        "live uk parcel tracking",
        "check order dispatch status"
      ],
      intent: "informational",
      contentType: "How-To Guide",
      workingTitle: "How to Track Your Shroom Bros UK Parcel From Confirmation to Delivery",
      slug: "how-to-track-your-shroom-bros-uk-parcel-from-confirmation-to-delivery",
      angle: "Using SB-UK order references, automatic status emails, and Royal Mail tracking.",
      questionsToAnswer: [
        "Where do I enter my SB-UK tracking reference?",
        "Will I get email updates when my order ships?"
      ],
      targetPage: "/track-your-order",
      priority: 3,
      status: "queued",
      url: "/blog/how-to-track-your-shroom-bros-uk-parcel-from-confirmation-to-delivery",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /track-your-order"
      ]
    },
    {
      id: "topic-012",
      week: 4,
      publishDate: "2027-01-27",
      publishDay: "Wednesday",
      keyword: "albino mvp mushroom",
      secondaryKeywords: [
        "albino mvp mushrooms",
        "freeze-dried albino mvp"
      ],
      intent: "comparison",
      contentType: "Strain Spotlight",
      workingTitle: "Freeze-Dried vs Air-Dried Mushrooms: Inside the Albino MVP Strain",
      slug: "freeze-dried-vs-air-dried-mushrooms-inside-the-albino-mvp-strain",
      angle: "How freeze-drying preserves texture and appearance across premium strains.",
      questionsToAnswer: [
        "What is Albino MVP?",
        "How does freeze-drying affect storage?"
      ],
      targetPage: "/shop/albino-mvp-mushrooms",
      priority: 2,
      status: "queued",
      url: "/blog/freeze-dried-vs-air-dried-mushrooms-inside-the-albino-mvp-strain",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /shop/albino-mvp-mushrooms"
      ]
    },
    {
      id: "topic-013",
      week: 5,
      publishDate: "2027-01-29",
      publishDay: "Friday",
      keyword: "magic mushroom deals",
      secondaryKeywords: [
        "seasonal shroom offers",
        "shroom bros discounts"
      ],
      intent: "commercial",
      contentType: "Savings Guide",
      workingTitle: "How to Stack Savings on Shroom Bros UK: Crypto 5% OFF, Bulk Tiers & Free UK Shipping",
      slug: "how-to-stack-savings-on-shroom-bros-uk-crypto-5-off-bulk-tiers-free-uk-s",
      angle: "Clear breakdown of our best-of discount rules and \xA3500 free UK shipping threshold.",
      questionsToAnswer: [
        "Can I combine the 5% crypto discount with free UK shipping?",
        "How do best-of wholesale rules work?"
      ],
      targetPage: "/deals",
      priority: 2,
      status: "queued",
      url: "/blog/how-to-stack-savings-on-shroom-bros-uk-crypto-5-off-bulk-tiers-free-uk-s",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /deals"
      ]
    },
    {
      id: "topic-014",
      week: 5,
      publishDate: "2027-02-01",
      publishDay: "Monday",
      keyword: "official shroom bros uk website",
      secondaryKeywords: [
        "verify official domain",
        "authentic shroom bros channels"
      ],
      intent: "informational",
      contentType: "Trust & Safety Guide",
      workingTitle: "How to Verify Official Shroom Bros UK Channels and Avoid Impersonators",
      slug: "how-to-verify-official-shroom-bros-uk-channels-and-avoid-impersonators",
      angle: "Checking https://shroombros.uk, support@shroombros.uk, and official WhatsApp support.",
      questionsToAnswer: [
        "What is the official Shroom Bros UK domain?",
        "How do I verify support emails?"
      ],
      targetPage: "/official-website",
      priority: 3,
      status: "queued",
      url: "/blog/how-to-verify-official-shroom-bros-uk-channels-and-avoid-impersonators",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /official-website"
      ]
    },
    {
      id: "topic-015",
      week: 5,
      publishDate: "2027-02-03",
      publishDay: "Wednesday",
      keyword: "makilla gorilla magic mushrooms",
      secondaryKeywords: [
        "gorilla wizard mushroom",
        "makilla gorilla strain"
      ],
      intent: "comparison",
      contentType: "Strain Comparison",
      workingTitle: "Makilla Gorilla vs Albino Penis Envy: Guide to High-Demand Dried Strains",
      slug: "makilla-gorilla-vs-albino-penis-envy-guide-to-high-demand-dried-strains",
      angle: "Comparing morphology, weight options, and collector interest.",
      questionsToAnswer: [
        "What is the Gorilla Wizard / Makilla Gorilla strain?",
        "Which pack weights are available?"
      ],
      targetPage: "/shop/makilla-gorilla-magic-mushrooms",
      priority: 2,
      status: "queued",
      url: "/blog/makilla-gorilla-vs-albino-penis-envy-guide-to-high-demand-dried-strains",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /shop/makilla-gorilla-magic-mushrooms"
      ]
    },
    {
      id: "topic-016",
      week: 6,
      publishDate: "2027-02-05",
      publishDay: "Friday",
      keyword: "buy magic mushrooms uk",
      secondaryKeywords: [
        "magic mushrooms uk",
        "shroom bros",
        "shroombros"
      ],
      intent: "commercial",
      contentType: "Buyer Checklist",
      workingTitle: "First-Time UK Buyer Checklist: Minimum Order, Packaging & Payment Options",
      slug: "first-time-uk-buyer-checklist-minimum-order-packaging-payment-options",
      angle: "Everything first-time customers need to know before placing a \xA3100+ GBP order.",
      questionsToAnswer: [
        "What is the minimum order on Shroom Bros UK?",
        "Which payment methods are supported?"
      ],
      targetPage: "/",
      priority: 1,
      status: "queued",
      url: "/blog/first-time-uk-buyer-checklist-minimum-order-packaging-payment-options",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /"
      ]
    },
    {
      id: "topic-017",
      week: 6,
      publishDate: "2027-02-08",
      publishDay: "Monday",
      keyword: "shrooms with alcohol",
      secondaryKeywords: [
        "alcohol and psilocybin",
        "mixing alcohol with psilocybin guide"
      ],
      intent: "informational",
      contentType: "Harm-Reduction Explainer",
      workingTitle: "Alcohol and Psilocybin: Key Harm-Reduction Facts Every Reader Should Know",
      slug: "alcohol-and-psilocybin-key-harm-reduction-facts-every-reader-should-know",
      angle: "Neutral, NHS-cited overview explaining why combining alcohol and psilocybin is discouraged.",
      questionsToAnswer: [
        "Is it advisable to mix alcohol with psilocybin?",
        "What official health resources cover alcohol safety?"
      ],
      targetPage: "/blog/is-it-safe-to-mix-alcohol-with-psilocybin",
      priority: 2,
      status: "queued",
      url: "/blog/alcohol-and-psilocybin-key-harm-reduction-facts-every-reader-should-know",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /blog/is-it-safe-to-mix-alcohol-with-psilocybin"
      ]
    },
    {
      id: "topic-018",
      week: 6,
      publishDate: "2027-02-10",
      publishDay: "Wednesday",
      keyword: "payment policy",
      secondaryKeywords: [
        "uk bank transfer and crypto payments",
        "accepted payment methods"
      ],
      intent: "comparison",
      contentType: "Payment Comparison",
      workingTitle: "UK Bank Transfer vs Cryptocurrency: Which Payment Method Is Faster & Cheaper?",
      slug: "uk-bank-transfer-vs-cryptocurrency-which-payment-method-is-faster-cheape",
      angle: "Comparing Faster Payments convenience against the automatic 5% crypto discount.",
      questionsToAnswer: [
        "Does UK Bank Transfer or Crypto save more?",
        "Which coins qualify for 5% off?"
      ],
      targetPage: "/payment-policy",
      priority: 3,
      status: "queued",
      url: "/blog/uk-bank-transfer-vs-cryptocurrency-which-payment-method-is-faster-cheape",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /payment-policy"
      ]
    },
    {
      id: "topic-019",
      week: 7,
      publishDate: "2027-02-12",
      publishDay: "Friday",
      keyword: "shroom chocolate bars",
      secondaryKeywords: [
        "magic mushroom chocolate",
        "magic mushroom chocolates",
        "dark chocolate magic mushrooms"
      ],
      intent: "commercial",
      contentType: "International Guide",
      workingTitle: "Ordering Shroom Chocolate Bars Across Europe: Germany, Netherlands & Spain Shipping",
      slug: "ordering-shroom-chocolate-bars-across-europe-germany-netherlands-spain-s",
      angle: "How EU tracked delivery (\xA319.99, 3\u20137 business days) works for artisan chocolate bars.",
      questionsToAnswer: [
        "Does Shroom Bros UK deliver shroom chocolates to Germany, Netherlands, and Spain?",
        "How long does EU shipping take?"
      ],
      targetPage: "/product-category/shroom-chocolates",
      priority: 1,
      status: "queued",
      url: "/blog/ordering-shroom-chocolate-bars-across-europe-germany-netherlands-spain-s",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/shroom-chocolates"
      ]
    },
    {
      id: "topic-020",
      week: 7,
      publishDate: "2027-02-15",
      publishDay: "Monday",
      keyword: "lemon tek magic mushrooms",
      secondaryKeywords: [
        "how to lemon tek",
        "lemon tek preparation guide"
      ],
      intent: "informational",
      contentType: "Preparation Explainer",
      workingTitle: "What Is the Lemon Tek Method? Background, History & Common Questions",
      slug: "what-is-the-lemon-tek-method-background-history-common-questions",
      angle: "Educational overview of citrus preparation discussed across mycology communities.",
      questionsToAnswer: [
        "What does lemon tek refer to?",
        "Where can I read the full Shroom Bros UK lemon tek guide?"
      ],
      targetPage: "/blog/how-to-lemon-tek-your-magic-mushrooms",
      priority: 3,
      status: "queued",
      url: "/blog/what-is-the-lemon-tek-method-background-history-common-questions",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /blog/how-to-lemon-tek-your-magic-mushrooms"
      ]
    },
    {
      id: "topic-021",
      week: 7,
      publishDate: "2027-02-17",
      publishDay: "Wednesday",
      keyword: "shroom capsules",
      secondaryKeywords: [],
      intent: "comparison",
      contentType: "Format Comparison",
      workingTitle: "Shroom Capsules vs Dried Mushrooms: Taste, Convenience & Portion Consistency",
      slug: "shroom-capsules-vs-dried-mushrooms-taste-convenience-portion-consistency",
      angle: "Side-by-side comparison for shoppers deciding between whole dried strains and capsules.",
      questionsToAnswer: [
        "Why do buyers choose capsules over dried strains?",
        "Do capsules qualify for wholesale tiers?"
      ],
      targetPage: "/product-category/shroom-capsules",
      priority: 2,
      status: "queued",
      url: "/blog/shroom-capsules-vs-dried-mushrooms-taste-convenience-portion-consistency",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/shroom-capsules"
      ]
    },
    {
      id: "topic-022",
      week: 8,
      publishDate: "2027-02-19",
      publishDay: "Friday",
      keyword: "magic mushroom shop",
      secondaryKeywords: [
        "shroom shop",
        "buy psilocybin mushrooms online",
        "online mushroom catalogue"
      ],
      intent: "commercial",
      contentType: "Catalogue Tour",
      workingTitle: "Inside the Shroom Bros UK 220+ Product Catalogue: How to Filter & Find Your Match",
      slug: "inside-the-shroom-bros-uk-220-product-catalogue-how-to-filter-find-your-",
      angle: "Navigating categories, variants, price ranges, and instant WhatsApp support.",
      questionsToAnswer: [
        "How many products are in the Shroom Bros UK catalogue?",
        "How do product weight variants work?"
      ],
      targetPage: "/shop",
      priority: 1,
      status: "queued",
      url: "/blog/inside-the-shroom-bros-uk-220-product-catalogue-how-to-filter-find-your-",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /shop"
      ]
    },
    {
      id: "topic-023",
      week: 8,
      publishDate: "2027-02-22",
      publishDay: "Monday",
      keyword: "returns and refund policy",
      secondaryKeywords: [
        "7-day replacement coverage",
        "returns and refunds"
      ],
      intent: "informational",
      contentType: "Policy Explainer",
      workingTitle: "7-Day Damaged & Defective Item Coverage: How Shroom Bros UK Handles Replacements",
      slug: "7-day-damaged-defective-item-coverage-how-shroom-bros-uk-handles-replace",
      angle: "Step-by-step guide to submitting photo evidence and order references cleanly.",
      questionsToAnswer: [
        "How many days do I have to report a damaged item?",
        "What details should I email to support?"
      ],
      targetPage: "/returns-and-refund",
      priority: 3,
      status: "queued",
      url: "/blog/7-day-damaged-defective-item-coverage-how-shroom-bros-uk-handles-replace",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /returns-and-refund"
      ]
    },
    {
      id: "topic-024",
      week: 8,
      publishDate: "2027-02-24",
      publishDay: "Wednesday",
      keyword: "blue mushroom psychedelic",
      secondaryKeywords: [
        "blue meanie strain guide",
        "blue psilocybin mushrooms guide"
      ],
      intent: "comparison",
      contentType: "Science & Mycology",
      workingTitle: "Why Do Psilocybe Mushrooms Bruise Blue? A Mycology Primer",
      slug: "why-do-psilocybe-mushrooms-bruise-blue-a-mycology-primer",
      angle: "Exploring psilocin oxidation with references to the British Mycological Society.",
      questionsToAnswer: [
        "What causes blue bruising on certain mushrooms?",
        "Which strains are known for blue bruising?"
      ],
      targetPage: "/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know",
      priority: 2,
      status: "queued",
      url: "/blog/why-do-psilocybe-mushrooms-bruise-blue-a-mycology-primer",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /blog/blue-meanie-magic-mushrooms-everything-you-need-to-know"
      ]
    },
    {
      id: "topic-025",
      week: 9,
      publishDate: "2027-02-26",
      publishDay: "Friday",
      keyword: "wholesale magic mushrooms",
      secondaryKeywords: [
        "bulk magic mushrooms",
        "wholesale shroom orders",
        "bulk order discounts"
      ],
      intent: "commercial",
      contentType: "B2B Workflow Guide",
      workingTitle: "How to Generate and Share a Wholesale PDF Proforma Invoice Before Checkout",
      slug: "how-to-generate-and-share-a-wholesale-pdf-proforma-invoice-before-checko",
      angle: "Using the /wholesale builder, downloading A4 PDFs, emailing quotes, and 7-day resume links.",
      questionsToAnswer: [
        "How long is a wholesale proforma quote link valid?",
        "Can I export my wholesale cart to CSV?"
      ],
      targetPage: "/wholesale",
      priority: 1,
      status: "queued",
      url: "/blog/how-to-generate-and-share-a-wholesale-pdf-proforma-invoice-before-checko",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /wholesale"
      ]
    },
    {
      id: "topic-026",
      week: 9,
      publishDate: "2027-03-01",
      publishDay: "Monday",
      keyword: "about shroom bros uk",
      secondaryKeywords: [
        "who is shroom bros uk",
        "our packaging and quality standards"
      ],
      intent: "informational",
      contentType: "Behind the Brand",
      workingTitle: "Inside Shroom Bros UK Packaging Standards: Air-Tight Sealing & Sanitized Handling",
      slug: "inside-shroom-bros-uk-packaging-standards-air-tight-sealing-sanitized-ha",
      angle: "How parcels are prepared for freshness and complete outer-box discretion.",
      questionsToAnswer: [
        "How does Shroom Bros UK seal orders?",
        "Does outer packaging mention the store name?"
      ],
      targetPage: "/about",
      priority: 3,
      status: "queued",
      url: "/blog/inside-shroom-bros-uk-packaging-standards-air-tight-sealing-sanitized-ha",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /about"
      ]
    },
    {
      id: "topic-027",
      week: 9,
      publishDate: "2027-03-03",
      publishDay: "Wednesday",
      keyword: "magic mushroom gummies",
      secondaryKeywords: [
        "shroom gummies",
        "shroom edibles",
        "infused mushroom gummies"
      ],
      intent: "comparison",
      contentType: "Buying Guide",
      workingTitle: "Top Fruit-Infused Shroom Gummies at Shroom Bros UK: Flavour & Pack Breakdown",
      slug: "top-fruit-infused-shroom-gummies-at-shroom-bros-uk-flavour-pack-breakdow",
      angle: "Comparing gummy varieties, pack sizes, and mix-and-match wholesale eligibility.",
      questionsToAnswer: [
        "Which gummy flavours are available?",
        "How should shroom gummies be stored?"
      ],
      targetPage: "/product-category/shroom-gummies",
      priority: 1,
      status: "queued",
      url: "/blog/top-fruit-infused-shroom-gummies-at-shroom-bros-uk-flavour-pack-breakdow",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/shroom-gummies"
      ]
    },
    {
      id: "topic-028",
      week: 10,
      publishDate: "2027-03-05",
      publishDay: "Friday",
      keyword: "buy magic mushrooms uk",
      secondaryKeywords: [
        "magic mushrooms uk",
        "shroom bros",
        "shroombros"
      ],
      intent: "commercial",
      contentType: "International Guide",
      workingTitle: "Worldwide Tracked Delivery From Shroom Bros UK: Shipping to US, Canada & Australia",
      slug: "worldwide-tracked-delivery-from-shroom-bros-uk-shipping-to-us-canada-aus",
      angle: "International airmail rates (\xA329.99, 5\u201312 business days), GBP checkout, and crypto discounts.",
      questionsToAnswer: [
        "Does Shroom Bros UK ship to the US, Canada, and Australia?",
        "How much is international tracked shipping?"
      ],
      targetPage: "/shipping-policy",
      priority: 1,
      status: "queued",
      url: "/blog/worldwide-tracked-delivery-from-shroom-bros-uk-shipping-to-us-canada-aus",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /shipping-policy"
      ]
    },
    {
      id: "topic-029",
      week: 10,
      publishDate: "2027-03-08",
      publishDay: "Monday",
      keyword: "microdosing magic mushrooms guide",
      secondaryKeywords: [
        "how to microdose mushrooms",
        "microdosing guide"
      ],
      intent: "informational",
      contentType: "Research Roundup",
      workingTitle: "What Academic Centres Are Studying About Psilocybin: Imperial College & Johns Hopkins",
      slug: "what-academic-centres-are-studying-about-psilocybin-imperial-college-joh",
      angle: "Neutral summary of published university research centres with verified academic links.",
      questionsToAnswer: [
        "Which universities lead modern psilocybin research?",
        "Where can I read peer-reviewed overviews?"
      ],
      targetPage: "/blog/microdosing-magic-mushrooms",
      priority: 2,
      status: "queued",
      url: "/blog/what-academic-centres-are-studying-about-psilocybin-imperial-college-joh",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /blog/microdosing-magic-mushrooms"
      ]
    },
    {
      id: "topic-030",
      week: 10,
      publishDate: "2027-03-10",
      publishDay: "Wednesday",
      keyword: "shroom bros merch",
      secondaryKeywords: [
        "official shroom shop apparel",
        "shroom bros hoodies and tees"
      ],
      intent: "comparison",
      contentType: "Merch Spotlight",
      workingTitle: "Official Shroom Bros UK Hoodies & Tees: Sizing, Care & Worldwide Dispatch",
      slug: "official-shroom-bros-uk-hoodies-tees-sizing-care-worldwide-dispatch",
      angle: "Highlighting official apparel and how merch counts toward store minimums and bulk tiers.",
      questionsToAnswer: [
        "What official Shroom Bros UK apparel is available?",
        "Does merch ship internationally?"
      ],
      targetPage: "/product-category/merch",
      priority: 3,
      status: "queued",
      url: "/blog/official-shroom-bros-uk-hoodies-tees-sizing-care-worldwide-dispatch",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/merch"
      ]
    },
    {
      id: "topic-031",
      week: 11,
      publishDate: "2027-03-12",
      publishDay: "Friday",
      keyword: "dried magic mushrooms",
      secondaryKeywords: [
        "dried magic mushrooms uk",
        "psilocybin mushrooms",
        "dried psilocybin strains"
      ],
      intent: "commercial",
      contentType: "Category Guide",
      workingTitle: "How to Compare Dried Magic Mushroom Weight Options: From Single Packs to Bulk Tiers",
      slug: "how-to-compare-dried-magic-mushroom-weight-options-from-single-packs-to-",
      angle: "Understanding per-gram value across variants and 10%\u201330% wholesale tiers.",
      questionsToAnswer: [
        "How do I get the best per-unit price on dried strains?",
        "Do variants count toward the 6-unit wholesale MOQ?"
      ],
      targetPage: "/product-category/magic-mushrooms",
      priority: 1,
      status: "queued",
      url: "/blog/how-to-compare-dried-magic-mushroom-weight-options-from-single-packs-to-",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/magic-mushrooms"
      ]
    },
    {
      id: "topic-032",
      week: 11,
      publishDate: "2027-03-15",
      publishDay: "Monday",
      keyword: "frequently asked questions",
      secondaryKeywords: [
        "shroom bros uk faq",
        "ordering and shipping faq"
      ],
      intent: "informational",
      contentType: "Q&A Digest",
      workingTitle: "10 Most Common Questions New Shroom Bros UK Customers Ask Before Ordering",
      slug: "10-most-common-questions-new-shroom-bros-uk-customers-ask-before-orderin",
      angle: "Direct, verified answers covering MOQ, payments, discreet shipping, and tracking.",
      questionsToAnswer: [
        "What is the minimum order value?",
        "How fast are orders dispatched?"
      ],
      targetPage: "/faq",
      priority: 3,
      status: "queued",
      url: "/blog/10-most-common-questions-new-shroom-bros-uk-customers-ask-before-orderin",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /faq"
      ]
    },
    {
      id: "topic-033",
      week: 11,
      publishDate: "2027-03-17",
      publishDay: "Wednesday",
      keyword: "golden teacher magic mushrooms guide",
      secondaryKeywords: [
        "golden teacher strain overview",
        "golden teacher mushrooms guide"
      ],
      intent: "comparison",
      contentType: "Strain Deep Dive",
      workingTitle: "Golden Teachers vs Blue Meanies: Classic Mushroom Strains Side by Side",
      slug: "golden-teachers-vs-blue-meanies-classic-mushroom-strains-side-by-side",
      angle: "Comparing history, visual traits, and availability in the Shroom Bros UK shop.",
      questionsToAnswer: [
        "Why are Golden Teachers considered a classic strain?",
        "How do they compare to Blue Meanies?"
      ],
      targetPage: "/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know",
      priority: 2,
      status: "queued",
      url: "/blog/golden-teachers-vs-blue-meanies-classic-mushroom-strains-side-by-side",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /blog/golden-teacher-magic-mushrooms-everything-you-need-to-know"
      ]
    },
    {
      id: "topic-034",
      week: 12,
      publishDate: "2027-03-19",
      publishDay: "Friday",
      keyword: "dmt vape buy",
      secondaryKeywords: [
        "dmt vape pens",
        "dmt vape cartridges",
        "dmt vapes uk"
      ],
      intent: "commercial",
      contentType: "Care & Compatibility",
      workingTitle: "DMT Vape Cartridges & Batteries: Storage, Handling & Order Dispatch Guide",
      slug: "dmt-vape-cartridges-batteries-storage-handling-order-dispatch-guide",
      angle: "Practical storage care, plain tracked delivery, and 7-day defective item coverage.",
      questionsToAnswer: [
        "How should vape cartridges be stored?",
        "What if a cartridge arrives damaged?"
      ],
      targetPage: "/product-category/dmt-vape",
      priority: 2,
      status: "queued",
      url: "/blog/dmt-vape-cartridges-batteries-storage-handling-order-dispatch-guide",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /product-category/dmt-vape"
      ]
    },
    {
      id: "topic-035",
      week: 12,
      publishDate: "2027-03-22",
      publishDay: "Monday",
      keyword: "contact shroom bros uk",
      secondaryKeywords: [
        "customer support",
        "reach our uk support team"
      ],
      intent: "informational",
      contentType: "Support Guide",
      workingTitle: "Getting Fast Help From Shroom Bros UK: Email, WhatsApp & Live Order Tracking",
      slug: "getting-fast-help-from-shroom-bros-uk-email-whatsapp-live-order-tracking",
      angle: "Support hours (Mon\u2013Sat 9am\u20135pm UK), what to include in inquiries, and instant tracking.",
      questionsToAnswer: [
        "When is Shroom Bros UK support open?",
        "What is the fastest way to check an order?"
      ],
      targetPage: "/contact-us",
      priority: 3,
      status: "queued",
      url: "/blog/getting-fast-help-from-shroom-bros-uk-email-whatsapp-live-order-tracking",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /contact-us"
      ]
    },
    {
      id: "topic-036",
      week: 12,
      publishDate: "2027-03-24",
      publishDay: "Wednesday",
      keyword: "magic mushroom blog",
      secondaryKeywords: [
        "shroom bros blog and news",
        "psilocybin guides and articles"
      ],
      intent: "comparison",
      contentType: "Quarterly Roundup",
      workingTitle: "Shroom Bros UK Essential Reading Index: Strain Guides, Crypto Setup & Wholesale",
      slug: "shroom-bros-uk-essential-reading-index-strain-guides-crypto-setup-wholes",
      angle: "Curated hub linking readers to our highest-value educational guides and categories.",
      questionsToAnswer: [
        "Where can I find all Shroom Bros UK guides?",
        "How often are new articles published?"
      ],
      targetPage: "/blog-news",
      priority: 2,
      status: "queued",
      url: "/blog/shroom-bros-uk-essential-reading-index-strain-guides-crypto-setup-wholes",
      promotionChecklist: [
        "Share article link in WhatsApp customer broadcast",
        "Verify live indexing in sitemap.xml & rss.xml",
        "Cross-check CTA link to /blog-news"
      ]
    }
  ]
};

// src/server/repositories/autoBlogRepository.ts
var TOPICS = topic_queue_default.topics ?? [];
var lastLazySyncAt = 0;
var LAZY_SYNC_COOLDOWN_MS = 15 * 60 * 1e3;
function isAutomationEnabled() {
  const envVal = (process.env.BLOG_AUTOMATION_ENABLED ?? "").trim().toLowerCase();
  if (envVal === "false" || envVal === "0") return false;
  return Boolean(blog_config_default.enabled);
}
function buildBrandedSvg(title, category) {
  const safeTitle = title.replace(/[&<>"]/g, "").slice(0, 62);
  const safeCat = category.replace(/[&<>"]/g, "").toUpperCase().slice(0, 32);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fdf3f9"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#eefcfb"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1060" cy="110" r="190" fill="#c81284" fill-opacity="0.09"/>
  <circle cx="140" cy="530" r="210" fill="#2aded7" fill-opacity="0.14"/>
  <rect x="72" y="72" width="230" height="42" rx="21" fill="#c81284"/>
  <text x="187" y="99" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="15" font-weight="700">SHROOM BROS UK</text>
  <text x="72" y="168" fill="#c81284" font-family="Arial, sans-serif" font-size="18" font-weight="700">${safeCat}</text>
  <text x="72" y="295" fill="#191919" font-family="Georgia, serif" font-size="42">${safeTitle}</text>
  <text x="72" y="385" fill="#5b5f69" font-family="Arial, sans-serif" font-size="22">Verified UK &amp; Worldwide Guide \xB7 shroombros.uk</text>
</svg>`;
  return Buffer.from(svg, "utf8");
}
function buildGroundedHtml(topic) {
  const q1 = topic.questionsToAnswer[0] || `What should you know about ${topic.keyword}?`;
  const q2 = topic.questionsToAnswer[1] || "How do delivery, packaging, and payment work?";
  const bodyHtml = [
    `<h2>${q1}</h2>`,
    `<p>${topic.angle} At <strong>Shroom Bros UK</strong>, every order is prepared in air-tight sealed pouches using sanitized glove handling and dispatched in plain, unmarked outer packaging. We serve customers across the United Kingdom, Europe (including Germany, Netherlands, and Spain), and international destinations including the USA, Canada, and Australia.</p>`,
    `<p>All products across our 220+ item catalogue are priced transparently in GBP (\xA3) with a \xA3100.00 minimum order value. Explore our dedicated <a href="${topic.targetPage}">${topic.keyword}</a> page or browse the full <a href="/shop">magic mushroom shop</a> to compare variants and availability.</p>`,
    `<h2>${q2}</h2>`,
    `<p>Confirmed orders placed before 11:00 am UK time dispatch the same working day. Tracked shipping rates are \xA39.99 across the United Kingdom (and <strong>FREE on UK orders over \xA3500</strong>), \xA319.99 across Europe (3\u20137 business days), and \xA329.99 for international tracked airmail (5\u201312 business days). Every order receives a unique SB-UK reference by email so you can check live status anytime on <a href="/track-your-order">Track Your Order</a>.</p>`,
    `<h2>Save 5% Automatically With Cryptocurrency or Up to 30% Wholesale</h2>`,
    `<p>Shroom Bros UK accepts UK Bank Transfer (Faster Payments) and Cryptocurrency (Bitcoin, Ethereum, Litecoin, and Monero). Choosing Cryptocurrency at checkout automatically deducts <strong>5% OFF</strong> your order subtotal\u2014see our step-by-step <a href="/how-to-pay-with-crypto">how to pay with crypto</a> guide for MoonPay, buy.bitcoin.com, and Coinbase instructions.</p>`,
    `<p>Ordering in volume? Mix and match 6 or more units across any products or variants via our <a href="/wholesale">wholesale magic mushrooms</a> builder to unlock automatic 10% to 30% discounts (10% at 6\u201311, 15% at 12\u201324, 20% at 25\u201349, 25% at 50\u201399, and 30% at 100+ units), complete with instant PDF Proforma Invoices before checkout.</p>`,
    `<h2>Packaging, Storage &amp; Customer Support</h2>`,
    `<p>Keep dried strains, shroom chocolate bars, gummies, and capsules sealed in their original air-tight packaging in a cool, dark, dry place away from heat and direct sunlight. Eligible damaged or defective items are covered under our 7-day <a href="/returns-and-refund">returns and refund policy</a>. For questions, reach our UK team Monday to Saturday (9:00 am \u2013 5:00 pm UK time) at support@shroombros.uk.</p>`,
    `<h2>Official External References</h2>`,
    `<ul><li><a href="https://www.imperial.ac.uk/psychedelic-research-centre/" target="_blank" rel="noopener noreferrer">Imperial College London Centre for Psychedelic Research</a></li><li><a href="https://www.royalmail.com/track-your-item" target="_blank" rel="noopener noreferrer">Royal Mail official parcel tracking portal</a></li></ul>`
  ].join("\n");
  return {
    title: topic.workingTitle,
    excerpt: topic.angle,
    bodyHtml
  };
}
async function generateArticleContent(topic) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return buildGroundedHtml(topic);
  }
  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.BLOG_LLM_MODEL?.trim() || "gemini-2.5-flash";
    const prompt = [
      "Write a clean, grounded, editorial HTML blog post for Shroom Bros UK (https://shroombros.uk).",
      `Title: ${topic.workingTitle}`,
      `Primary Keyword: ${topic.keyword}`,
      `Angle: ${topic.angle}`,
      `Target Page: ${topic.targetPage}`,
      `Questions to answer: ${topic.questionsToAnswer.join(" | ")}`,
      "Verified store facts: \xA3100 GBP minimum order; UK shipping \xA39.99 (Free over \xA3500, 1-3 days); Europe \xA319.99 (3-7 days); International \xA329.99 (5-12 days); same-day dispatch before 11am; UK Bank Transfer & Cryptocurrency (BTC/ETH/LTC/Monero) with automatic 5% OFF; mix-and-match wholesale 10% (6-11) to 30% (100+); air-tight sanitized unmarked packaging; 7-day defective replacement.",
      "Hard rules: NO medical cure/treatment claims, NO dosing instructions, NO invented statistics. Return JSON with keys: title, excerpt, bodyHtml (5-6 H2 sections, clean <p>/<ul>/<a> tags, no <h1>)."
    ].join("\n");
    const res = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    const parsed = JSON.parse(res.text?.trim() || "{}");
    if (parsed.bodyHtml && parsed.bodyHtml.length > 600) {
      return {
        title: parsed.title?.trim() || topic.workingTitle,
        excerpt: parsed.excerpt?.trim() || topic.angle,
        bodyHtml: parsed.bodyHtml
      };
    }
  } catch {
  }
  return buildGroundedHtml(topic);
}
async function publishDueScheduledBlogs(options) {
  const checkedAt = (/* @__PURE__ */ new Date()).toISOString();
  const todayUtc = checkedAt.slice(0, 10);
  if (!isAutomationEnabled()) {
    return {
      checkedAt,
      todayUtc,
      dueCount: 0,
      publishedSlugs: [],
      alreadyPublishedCount: 0,
      skippedReason: "BLOG_AUTOMATION_ENABLED=false"
    };
  }
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    return {
      checkedAt,
      todayUtc,
      dueCount: 0,
      publishedSlugs: [],
      alreadyPublishedCount: 0,
      skippedReason: "DATABASE_NOT_CONFIGURED"
    };
  }
  if (!options?.force && Date.now() - lastLazySyncAt < LAZY_SYNC_COOLDOWN_MS) {
    return {
      checkedAt,
      todayUtc,
      dueCount: 0,
      publishedSlugs: [],
      alreadyPublishedCount: 0,
      skippedReason: "COOLDOWN_ACTIVE"
    };
  }
  lastLazySyncAt = Date.now();
  const dueTopics = TOPICS.filter(
    (t) => t.publishDate <= todayUtc && t.status !== "unpublished" && t.status !== "quarantined"
  );
  if (dueTopics.length === 0) {
    return { checkedAt, todayUtc, dueCount: 0, publishedSlugs: [], alreadyPublishedCount: 0 };
  }
  const existingRows = await db.select({ slug: blogPosts.slug }).from(blogPosts);
  const existingSlugs = new Set(existingRows.map((r) => r.slug));
  const publishedSlugs = [];
  let alreadyPublishedCount = 0;
  for (const topic of dueTopics) {
    if (existingSlugs.has(topic.slug)) {
      alreadyPublishedCount++;
      continue;
    }
    const article = await generateArticleContent(topic);
    const svgBuf = buildBrandedSvg(article.title, topic.contentType);
    const sha256 = crypto7.createHash("sha256").update(svgBuf).digest("hex");
    const sourceUrl = `auto-blog://featured/${topic.slug}`;
    const [mediaRow] = await db.insert(mediaAssets).values({
      sourceUrl,
      filename: `${topic.slug}.svg`,
      contentType: "image/svg+xml",
      sizeBytes: svgBuf.length,
      sha256,
      dataBase64: svgBuf.toString("base64")
    }).onConflictDoUpdate({
      target: mediaAssets.sourceUrl,
      set: { dataBase64: svgBuf.toString("base64"), sha256, sizeBytes: svgBuf.length }
    }).returning({ id: mediaAssets.id });
    const featuredImageUrl = mediaRow ? `/api/media/${mediaRow.id}` : "/hero-banner.jpg";
    const contentText = article.bodyHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const exactScheduledDate = /* @__PURE__ */ new Date(`${topic.publishDate}T09:00:00.000Z`);
    await db.insert(blogPosts).values({
      slug: topic.slug,
      title: article.title,
      excerpt: article.excerpt,
      contentHtml: article.bodyHtml,
      contentText,
      featuredImageUrl,
      authorName: blog_config_default.author.name,
      category: topic.contentType,
      tags: [topic.keyword, ...topic.secondaryKeywords],
      sourceUrl: `https://shroombros.uk/blog/${topic.slug}`,
      publishedAt: exactScheduledDate
    }).onConflictDoNothing({ target: blogPosts.slug });
    existingSlugs.add(topic.slug);
    publishedSlugs.push(topic.slug);
  }
  return {
    checkedAt,
    todayUtc,
    dueCount: dueTopics.length,
    publishedSlugs,
    alreadyPublishedCount
  };
}
async function getLiveAutoBlogCalendar() {
  const db = getDb();
  const todayUtc = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const publishedMap = /* @__PURE__ */ new Map();
  if (db && isDatabaseConfigured()) {
    const rows = await db.select({ slug: blogPosts.slug, publishedAt: blogPosts.publishedAt }).from(blogPosts);
    for (const r of rows) {
      publishedMap.set(r.slug, r.publishedAt.toISOString());
    }
  }
  const entries = TOPICS.map((t) => {
    const livePublishedAt = publishedMap.get(t.slug) ?? null;
    const isDue = t.publishDate <= todayUtc;
    const liveStatus = livePublishedAt ? "published" : t.status === "quarantined" || t.status === "unpublished" ? t.status : isDue ? "due" : t.status;
    return {
      ...t,
      status: liveStatus,
      livePublishedAt
    };
  });
  let totalBlogPostsInDb = publishedMap.size;
  if (db && isDatabaseConfigured()) {
    const [cnt] = await db.select({ c: drizzleSql`count(*)::int` }).from(blogPosts);
    totalBlogPostsInDb = Number(cnt?.c ?? publishedMap.size);
  }
  return {
    todayUtc,
    enabled: isAutomationEnabled(),
    cadence: `${blog_config_default.postsPerWeek}x / week (${blog_config_default.publishDays.join(", ")} \xB7 ${blog_config_default.publishTime} ${blog_config_default.timezone})`,
    killSwitchEnv: blog_config_default.killSwitchEnv,
    totalBlogPostsInDb,
    entries
  };
}

// src/server/repositories/socialProofRepository.ts
import { and as and8, desc as desc7, eq as eq9, gte as gte4, inArray as inArray4, lte as lte3 } from "drizzle-orm";
var CONFIG = {
  displaySeconds: 4,
  startDelaySeconds: 9,
  intervalSeconds: 30,
  maxPerSession: 4,
  dataWindowDays: 14,
  minimumDelayMinutes: 15,
  minOrdersToEnablePurchases: 5,
  kThreshold: 3,
  cacheTtlMs: 2 * 60 * 1e3
};
var cachedFeed = null;
function formatRelativeBucket(date, nowMs) {
  const diffMin = Math.max(15, Math.floor((nowMs - date.getTime()) / 6e4));
  if (diffMin < 60) {
    const rounded = Math.floor(diffMin / 5) * 5;
    return `${Math.max(15, rounded)} minutes ago`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return "1 hour ago";
  if (diffHours < 24) return `${diffHours} hours ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "1 day ago";
  return `${diffDays} days ago`;
}
async function getSocialProofFeed() {
  if (process.env.SOCIAL_PROOF_ENABLED === "false") {
    return {
      enabled: false,
      mode: "disabled",
      qualifyingOrderCount: 0,
      items: [],
      config: {
        displaySeconds: CONFIG.displaySeconds,
        startDelaySeconds: CONFIG.startDelaySeconds,
        intervalSeconds: CONFIG.intervalSeconds,
        maxPerSession: CONFIG.maxPerSession
      }
    };
  }
  const nowMs = Date.now();
  if (cachedFeed && cachedFeed.expiresAt > nowMs) {
    return cachedFeed.payload;
  }
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    return {
      enabled: false,
      mode: "disabled",
      qualifyingOrderCount: 0,
      items: [],
      config: {
        displaySeconds: CONFIG.displaySeconds,
        startDelaySeconds: CONFIG.startDelaySeconds,
        intervalSeconds: CONFIG.intervalSeconds,
        maxPerSession: CONFIG.maxPerSession
      }
    };
  }
  const windowStart = new Date(nowMs - CONFIG.dataWindowDays * 24 * 60 * 60 * 1e3);
  const minDelayCutoff = new Date(nowMs - CONFIG.minimumDelayMinutes * 60 * 1e3);
  const qualifyingOrders = await db.select({
    country: orders.country,
    city: orders.city,
    shippingMethod: orders.shippingMethod,
    items: orders.items,
    createdAt: orders.createdAt
  }).from(orders).where(
    and8(
      inArray4(orders.status, ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"]),
      eq9(orders.excludeFromSocialProof, false),
      gte4(orders.createdAt, windowStart),
      lte3(orders.createdAt, minDelayCutoff)
    )
  ).orderBy(desc7(orders.createdAt)).limit(50).catch(() => []);
  const [publishedProducts, primaryImages] = await Promise.all([
    db.select({
      id: products.id,
      slug: products.slug,
      sku: products.sku,
      name: products.name,
      salePriceGbp: products.salePriceGbp,
      createdAt: products.createdAt
    }).from(products).where(and8(eq9(products.workflowState, "PUBLISHED"), eq9(products.archived, false))).orderBy(desc7(products.createdAt)).limit(250),
    db.select({
      productId: productImages.productId,
      url: productImages.url,
      isPrimary: productImages.isPrimary
    }).from(productImages)
  ]);
  const imageByProductId = /* @__PURE__ */ new Map();
  for (const img of primaryImages) {
    if (!imageByProductId.has(img.productId) || img.isPrimary) {
      imageByProductId.set(img.productId, img.url);
    }
  }
  const productByName = new Map(
    publishedProducts.map((p) => [p.name.trim().toLowerCase(), p])
  );
  const productBySku = new Map(
    publishedProducts.map((p) => [p.sku.trim().toUpperCase(), p])
  );
  if (qualifyingOrders.length >= CONFIG.minOrdersToEnablePurchases) {
    const cityCounts = /* @__PURE__ */ new Map();
    const countryCounts = /* @__PURE__ */ new Map();
    for (const o of qualifyingOrders) {
      const cKey = `${o.country.trim().toLowerCase()}|${o.city.trim().toLowerCase()}`;
      cityCounts.set(cKey, (cityCounts.get(cKey) ?? 0) + 1);
      const ctrKey = o.country.trim().toLowerCase();
      countryCounts.set(ctrKey, (countryCounts.get(ctrKey) ?? 0) + 1);
    }
    const notices = [];
    const seenSlugs = /* @__PURE__ */ new Set();
    for (let idx = 0; idx < qualifyingOrders.length; idx++) {
      const order = qualifyingOrders[idx];
      const lineItems = Array.isArray(order.items) ? order.items : [];
      const firstLine = lineItems[0];
      if (!firstLine) continue;
      const matchedProduct = productBySku.get(String(firstLine.sku || "").split("-V")[0].toUpperCase()) ?? productByName.get(String(firstLine.name || "").trim().toLowerCase());
      if (!matchedProduct || seenSlugs.has(matchedProduct.slug)) continue;
      seenSlugs.add(matchedProduct.slug);
      const cleanCountry = order.country.trim() || "United Kingdom";
      const cleanCity = order.city.trim();
      const cityKey = `${cleanCountry.toLowerCase()}|${cleanCity.toLowerCase()}`;
      const countryKey = cleanCountry.toLowerCase();
      let locationLabel = "the United Kingdom";
      if (order.shippingMethod === "uk" || cleanCountry.toLowerCase() === "united kingdom") {
        locationLabel = (cityCounts.get(cityKey) ?? 0) >= CONFIG.kThreshold && cleanCity.length > 1 ? cleanCity : "the United Kingdom";
      } else if ((countryCounts.get(countryKey) ?? 0) >= CONFIG.kThreshold) {
        locationLabel = cleanCountry;
      } else {
        locationLabel = order.shippingMethod === "europe" ? "Europe" : "International";
      }
      const timeBucket = formatRelativeBucket(order.createdAt, nowMs);
      notices.push({
        id: `purchase-${matchedProduct.id}-${idx}`,
        type: "purchase",
        productId: matchedProduct.id,
        productSlug: matchedProduct.slug,
        productName: matchedProduct.name,
        productImage: imageByProductId.get(matchedProduct.id) ?? "/logo.png",
        productUrl: `/shop/${matchedProduct.slug}`,
        productKind: matchedProduct.salePriceGbp ? "promo" : "retail",
        locationLabel,
        timeBucket,
        headline: `Someone in ${locationLabel} bought ${matchedProduct.name}`,
        subline: `${timeBucket} \xB7 Verified purchase`
      });
      if (notices.length >= 20) break;
    }
    if (notices.length > 0) {
      const payload2 = {
        enabled: true,
        mode: "purchases",
        qualifyingOrderCount: qualifyingOrders.length,
        items: notices,
        config: {
          displaySeconds: CONFIG.displaySeconds,
          startDelaySeconds: CONFIG.startDelaySeconds,
          intervalSeconds: CONFIG.intervalSeconds,
          maxPerSession: CONFIG.maxPerSession
        }
      };
      cachedFeed = { expiresAt: nowMs + CONFIG.cacheTtlMs, payload: payload2 };
      return payload2;
    }
  }
  const fallbacks = [];
  fallbacks.push({
    id: "fallback-crypto-5-off",
    type: "crypto_promo",
    productId: null,
    productSlug: null,
    productName: "Pay with Crypto & Save 5%",
    productImage: "/logo.png",
    productUrl: "/how-to-pay-with-crypto",
    productKind: "promo",
    locationLabel: null,
    timeBucket: null,
    headline: "Save 5% automatically on Crypto orders",
    subline: "BTC \xB7 ETH \xB7 LTC \xB7 Monero \xB7 View payment guide"
  });
  fallbacks.push({
    id: "fallback-free-uk-shipping",
    type: "delivery_info",
    productId: null,
    productSlug: null,
    productName: "Free Tracked UK Shipping Over \xA3500",
    productImage: "/logo.png",
    productUrl: "/shipping-policy",
    productKind: "retail",
    locationLabel: null,
    timeBucket: null,
    headline: "Free tracked UK delivery on orders over \xA3500",
    subline: "Same-day dispatch before 11am \xB7 Discreet packaging"
  });
  const lowStockRows = await db.select({
    productId: inventory.productId,
    quantity: inventory.quantity,
    lowStockThreshold: inventory.lowStockThreshold
  }).from(inventory).where(and8(eq9(inventory.trackInventory, true))).limit(50).catch(() => []);
  const publishedById = new Map(publishedProducts.map((p) => [p.id, p]));
  const addedSlugs = /* @__PURE__ */ new Set();
  for (const row of lowStockRows) {
    if (row.quantity <= 0 || row.quantity > row.lowStockThreshold) continue;
    const prod = publishedById.get(row.productId);
    if (!prod || addedSlugs.has(prod.slug)) continue;
    addedSlugs.add(prod.slug);
    fallbacks.push({
      id: `fallback-low-stock-${prod.id}`,
      type: "low_stock",
      productId: prod.id,
      productSlug: prod.slug,
      productName: prod.name,
      productImage: imageByProductId.get(prod.id) ?? "/logo.png",
      productUrl: `/shop/${prod.slug}`,
      productKind: "retail",
      locationLabel: null,
      timeBucket: null,
      headline: `Low stock: ${prod.name}`,
      subline: `Only ${row.quantity} left in UK stock \xB7 View product`
    });
    if (fallbacks.length >= 6) break;
  }
  for (const prod of publishedProducts.slice(0, 6)) {
    if (addedSlugs.has(prod.slug)) continue;
    addedSlugs.add(prod.slug);
    fallbacks.push({
      id: `fallback-arrival-${prod.id}`,
      type: "new_arrival",
      productId: prod.id,
      productSlug: prod.slug,
      productName: prod.name,
      productImage: imageByProductId.get(prod.id) ?? "/logo.png",
      productUrl: `/shop/${prod.slug}`,
      productKind: prod.salePriceGbp ? "promo" : "retail",
      locationLabel: null,
      timeBucket: null,
      headline: `Featured in UK Shop: ${prod.name}`,
      subline: "In stock \xB7 Discreet UK, EU & Worldwide shipping"
    });
    if (fallbacks.length >= 8) break;
  }
  const payload = {
    enabled: true,
    mode: "truthful_fallback",
    qualifyingOrderCount: qualifyingOrders.length,
    items: fallbacks,
    config: {
      displaySeconds: CONFIG.displaySeconds,
      startDelaySeconds: CONFIG.startDelaySeconds,
      intervalSeconds: CONFIG.intervalSeconds,
      maxPerSession: CONFIG.maxPerSession
    }
  };
  cachedFeed = { expiresAt: nowMs + CONFIG.cacheTtlMs, payload };
  return payload;
}

// src/server/repositories/wholesaleInvoicesRepository.ts
import crypto8 from "crypto";
import { and as and9, desc as desc8, eq as eq10, inArray as inArray5 } from "drizzle-orm";
import { PDFDocument as PDFDocument2, StandardFonts as StandardFonts2, rgb as rgb2 } from "pdf-lib";
function assertDb3() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  return db;
}
function sanitizePdfText2(input) {
  return input.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...").replace(/[^\x20-\x7E\xA3\xA0-\xFF]/g, "");
}
function wrapText(text2, maxChars) {
  const clean = sanitizePdfText2(text2).trim();
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length <= maxChars) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word.slice(0, maxChars);
    }
  }
  if (current) lines.push(current);
  return lines;
}
function toRecord(row) {
  return {
    id: row.id,
    invoiceNumber: row.invoiceNumber,
    resumeToken: row.resumeToken,
    status: row.status,
    buyerName: row.buyerName,
    buyerCompany: row.buyerCompany,
    buyerEmail: row.buyerEmail,
    buyerPhone: row.buyerPhone,
    buyerNotes: row.buyerNotes,
    copyToStore: row.copyToStore,
    totalUnits: row.totalUnits,
    retailSubtotalGbp: Number(row.retailSubtotalGbp),
    tierSavingsGbp: Number(row.tierSavingsGbp),
    subtotalGbp: Number(row.subtotalGbp),
    shippingLabel: row.shippingLabel,
    grandTotalGbp: Number(row.grandTotalGbp),
    currency: row.currency,
    items: Array.isArray(row.items) ? row.items : [],
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString()
  };
}
async function createServerProformaInvoice(input) {
  const db = assertDb3();
  const validSelections = input.selections.map((s) => ({
    productId: String(s.productId || "").trim(),
    variantId: s.variantId ? String(s.variantId).trim() : void 0,
    quantity: Math.min(WHOLESALE_CONFIG.maxLineQty, Math.max(0, Math.floor(Number(s.quantity || 0))))
  })).filter((s) => s.productId.length > 0 && s.quantity > 0);
  if (validSelections.length === 0) {
    throw new Error("Select at least one product with a quantity above zero.");
  }
  const productIds = Array.from(new Set(validSelections.map((s) => s.productId)));
  const [productRows, variantRows, categoryRows] = await Promise.all([
    db.select().from(products).where(
      and9(
        inArray5(products.id, productIds),
        eq10(products.workflowState, "PUBLISHED"),
        eq10(products.archived, false)
      )
    ),
    db.select().from(productVariants).where(and9(inArray5(productVariants.productId, productIds), eq10(productVariants.active, true))),
    db.select({ id: productCategories.id, name: productCategories.name }).from(productCategories)
  ]);
  const productMap = new Map(productRows.map((p) => [p.id, p]));
  const categoryMap = new Map(categoryRows.map((c) => [c.id, c.name]));
  const variantsByProduct = /* @__PURE__ */ new Map();
  for (const v of variantRows) {
    const arr = variantsByProduct.get(v.productId) ?? [];
    arr.push(v);
    variantsByProduct.set(v.productId, arr);
  }
  const resolvedRaw = [];
  for (const sel of validSelections) {
    const product = productMap.get(sel.productId);
    if (!product || product.enquiryOnly) continue;
    const pVariants = variantsByProduct.get(product.id) ?? [];
    const variant = (sel.variantId ? pVariants.find((v) => v.id === sel.variantId) : void 0) ?? pVariants[0];
    if (!variant) continue;
    resolvedRaw.push({ product, variant, quantity: sel.quantity });
  }
  if (resolvedRaw.length === 0) {
    throw new Error("No eligible published products found in selection.");
  }
  const totalUnits = resolvedRaw.reduce((sum, r) => sum + r.quantity, 0);
  if (totalUnits < WHOLESALE_CONFIG.moq) {
    throw new Error(
      `Minimum wholesale quantity is ${WHOLESALE_CONFIG.moq} total units (mix & match allowed).`
    );
  }
  const effectiveTierQty = WHOLESALE_CONFIG.tierCountingMode === "wholeCart" ? totalUnits : void 0;
  let retailSubtotalGbp = 0;
  let subtotalGbp = 0;
  let tierSavingsGbp = 0;
  const lineItems = [];
  for (const entry of resolvedRaw) {
    const basePrice = Number(entry.variant.priceGbp ?? entry.product.priceGbp ?? 0);
    const salePrice = entry.variant.salePriceGbp !== null ? Number(entry.variant.salePriceGbp) : entry.product.salePriceGbp !== null ? Number(entry.product.salePriceGbp) : null;
    if (!Number.isFinite(basePrice) || basePrice <= 0) continue;
    const calc = getLineTotalGbp(basePrice, salePrice, entry.quantity, effectiveTierQty);
    retailSubtotalGbp += calc.regularLineTotalGbp;
    subtotalGbp += calc.lineTotalGbp;
    tierSavingsGbp += calc.savingsGbp;
    lineItems.push({
      productId: entry.product.id,
      slug: entry.product.slug,
      sku: entry.variant.sku || entry.product.sku,
      name: entry.product.name,
      category: categoryMap.get(entry.product.categoryId) ?? "Catalogue",
      variantId: entry.variant.id,
      variantLabel: entry.variant.label || "Standard",
      optionName: entry.variant.optionName || "Size",
      optionValue: entry.variant.optionValue || entry.variant.label || "Standard",
      quantity: calc.quantity,
      retailUnitPriceGbp: calc.regularUnitPriceGbp,
      unitPriceGbp: calc.unitPriceGbp,
      discountPercent: calc.discountPercent,
      tierLabel: calc.tierLabel,
      unitSavingsGbp: Math.round((calc.regularUnitPriceGbp - calc.unitPriceGbp) * 100) / 100,
      lineTotalGbp: calc.lineTotalGbp
    });
  }
  retailSubtotalGbp = Math.round(retailSubtotalGbp * 100) / 100;
  subtotalGbp = Math.round(subtotalGbp * 100) / 100;
  tierSavingsGbp = Math.round(tierSavingsGbp * 100) / 100;
  const shippingLabel = subtotalGbp > 500 ? "Free Tracked UK Priority (orders over \xA3500)" : "Calculated at checkout";
  const grandTotalGbp = subtotalGbp;
  const now = /* @__PURE__ */ new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
  const randCode = crypto8.randomBytes(2).toString("hex").toUpperCase();
  const invoiceNumber = `${WHOLESALE_CONFIG.invoicePrefix}-${ymd}-${randCode}`;
  const resumeToken = crypto8.randomBytes(18).toString("base64url");
  const expiresAt = new Date(
    now.getTime() + WHOLESALE_CONFIG.invoiceValidityDays * 24 * 60 * 60 * 1e3
  );
  const [created] = await db.insert(wholesaleInvoices).values({
    invoiceNumber,
    resumeToken,
    status: input.status ?? "GENERATED",
    buyerName: (input.buyerName ?? "").trim(),
    buyerCompany: (input.buyerCompany ?? "").trim(),
    buyerEmail: (input.buyerEmail ?? "").trim().toLowerCase(),
    buyerPhone: (input.buyerPhone ?? "").trim(),
    buyerNotes: (input.buyerNotes ?? "").trim(),
    copyToStore: Boolean(input.copyToStore),
    totalUnits,
    retailSubtotalGbp: retailSubtotalGbp.toFixed(2),
    tierSavingsGbp: tierSavingsGbp.toFixed(2),
    subtotalGbp: subtotalGbp.toFixed(2),
    shippingLabel,
    grandTotalGbp: grandTotalGbp.toFixed(2),
    currency: "GBP",
    items: lineItems,
    expiresAt
  }).returning();
  return toRecord(created);
}
async function buildProformaInvoicePdf(record) {
  const pdfDoc = await PDFDocument2.create();
  pdfDoc.setTitle(`Proforma Invoice ${record.invoiceNumber} - Shroom Bros UK`);
  pdfDoc.setAuthor("Shroom Bros UK (shroombros.uk)");
  pdfDoc.setSubject("Wholesale Proforma Invoice");
  const fontRegular = await pdfDoc.embedFont(StandardFonts2.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts2.HelveticaBold);
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 42;
  const PRIMARY = rgb2(0.784, 0.071, 0.518);
  const INK = rgb2(0.098, 0.098, 0.098);
  const MUTED = rgb2(0.36, 0.38, 0.41);
  const BORDER = rgb2(0.88, 0.88, 0.9);
  const SURFACE = rgb2(0.973, 0.969, 0.98);
  const EMERALD = rgb2(0.016, 0.471, 0.341);
  const issueDateStr = new Date(record.createdAt).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
  const validUntilStr = new Date(record.expiresAt).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
  const resumeUrl = `https://shroombros.uk/wholesale?invoice=${record.resumeToken}`;
  const addTableHeader = (page2, y2) => {
    page2.drawRectangle({
      x: MARGIN,
      y: y2 - 18,
      width: PAGE_W - MARGIN * 2,
      height: 22,
      color: SURFACE,
      borderColor: BORDER,
      borderWidth: 0.75
    });
    const cols = [
      { label: "#", x: MARGIN + 6 },
      { label: "PRODUCT / SKU / SIZE", x: MARGIN + 26 },
      { label: "QTY", x: 325 },
      { label: "TIER UNIT", x: 368 },
      { label: "SAVINGS", x: 432 },
      { label: "LINE TOTAL", x: 492 }
    ];
    for (const col of cols) {
      page2.drawText(col.label, {
        x: col.x,
        y: y2 - 11,
        size: 7.5,
        font: fontBold,
        color: MUTED
      });
    }
    return y2 - 28;
  };
  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;
  page.drawRectangle({
    x: 0,
    y: PAGE_H - 6,
    width: PAGE_W,
    height: 6,
    color: PRIMARY
  });
  page.drawText("SHROOM BROS UK", {
    x: MARGIN,
    y: y - 14,
    size: 18,
    font: fontBold,
    color: PRIMARY
  });
  page.drawText("https://shroombros.uk  |  support@shroombros.uk  |  United Kingdom", {
    x: MARGIN,
    y: y - 28,
    size: 8.5,
    font: fontRegular,
    color: MUTED
  });
  page.drawText("PROFORMA INVOICE", {
    x: PAGE_W - MARGIN - 165,
    y: y - 14,
    size: 14,
    font: fontBold,
    color: INK
  });
  page.drawText(sanitizePdfText2(`Invoice No: ${record.invoiceNumber}`), {
    x: PAGE_W - MARGIN - 165,
    y: y - 28,
    size: 8.5,
    font: fontBold,
    color: INK
  });
  page.drawText(sanitizePdfText2(`Issued: ${issueDateStr}  |  Valid until: ${validUntilStr}`), {
    x: PAGE_W - MARGIN - 165,
    y: y - 40,
    size: 8,
    font: fontRegular,
    color: MUTED
  });
  y -= 58;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: PAGE_W - MARGIN, y },
    thickness: 0.75,
    color: BORDER
  });
  y -= 18;
  if (record.buyerName || record.buyerEmail || record.buyerCompany) {
    page.drawText("PREPARED FOR:", { x: MARGIN, y, size: 7.5, font: fontBold, color: PRIMARY });
    const buyerLine = [record.buyerName, record.buyerCompany, record.buyerEmail, record.buyerPhone].filter(Boolean).join("  |  ");
    page.drawText(sanitizePdfText2(buyerLine).slice(0, 95), {
      x: MARGIN,
      y: y - 13,
      size: 9,
      font: fontRegular,
      color: INK
    });
    y -= 30;
  }
  y = addTableHeader(page, y);
  for (let i = 0; i < record.items.length; i++) {
    const item = record.items[i];
    const nameLines = wrapText(item.name, 44);
    const metaLine = sanitizePdfText2(
      `SKU: ${item.sku} | ${item.optionName}: ${item.variantLabel} | ${item.category}`
    ).slice(0, 56);
    const rowHeight = Math.max(26, nameLines.length * 11 + 14);
    if (y - rowHeight < 120) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
      y = addTableHeader(page, y);
    }
    page.drawText(String(i + 1), {
      x: MARGIN + 6,
      y: y - 4,
      size: 8.5,
      font: fontRegular,
      color: MUTED
    });
    nameLines.forEach((line, lineIdx) => {
      page.drawText(line, {
        x: MARGIN + 26,
        y: y - 4 - lineIdx * 11,
        size: 8.5,
        font: fontBold,
        color: INK
      });
    });
    page.drawText(metaLine, {
      x: MARGIN + 26,
      y: y - 4 - nameLines.length * 11,
      size: 7.2,
      font: fontRegular,
      color: MUTED
    });
    page.drawText(String(item.quantity), {
      x: 325,
      y: y - 4,
      size: 8.5,
      font: fontBold,
      color: INK
    });
    page.drawText(sanitizePdfText2(`\xA3${item.unitPriceGbp.toFixed(2)}`), {
      x: 368,
      y: y - 4,
      size: 8.5,
      font: fontRegular,
      color: INK
    });
    page.drawText(
      item.discountPercent > 0 ? `${item.discountPercent}% OFF` : "Retail",
      {
        x: 432,
        y: y - 4,
        size: 8,
        font: fontBold,
        color: item.discountPercent > 0 ? EMERALD : MUTED
      }
    );
    page.drawText(sanitizePdfText2(`\xA3${item.lineTotalGbp.toFixed(2)}`), {
      x: 492,
      y: y - 4,
      size: 8.5,
      font: fontBold,
      color: INK
    });
    y -= rowHeight;
    page.drawLine({
      start: { x: MARGIN, y: y + 4 },
      end: { x: PAGE_W - MARGIN, y: y + 4 },
      thickness: 0.5,
      color: BORDER
    });
  }
  if (y < 185) {
    page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    y = PAGE_H - MARGIN - 20;
  }
  y -= 14;
  const boxX = 320;
  const boxW = PAGE_W - MARGIN - boxX;
  page.drawRectangle({
    x: boxX,
    y: y - 82,
    width: boxW,
    height: 92,
    color: SURFACE,
    borderColor: BORDER,
    borderWidth: 0.75
  });
  const drawTotalRow = (label, val, rowY, bold = false, color = INK) => {
    page.drawText(label, {
      x: boxX + 10,
      y: rowY,
      size: bold ? 10 : 8.5,
      font: bold ? fontBold : fontRegular,
      color: bold ? INK : MUTED
    });
    page.drawText(sanitizePdfText2(val), {
      x: PAGE_W - MARGIN - 72,
      y: rowY,
      size: bold ? 10.5 : 8.5,
      font: fontBold,
      color
    });
  };
  drawTotalRow(`Retail Subtotal (${record.totalUnits} units)`, `\xA3${record.retailSubtotalGbp.toFixed(2)}`, y - 8);
  drawTotalRow(
    "Wholesale Tier Savings",
    record.tierSavingsGbp > 0 ? `-\xA3${record.tierSavingsGbp.toFixed(2)}` : "\xA30.00",
    y - 25,
    false,
    EMERALD
  );
  drawTotalRow(
    "Shipping",
    record.grandTotalGbp > 500 ? "Free UK" : "At checkout",
    y - 42
  );
  page.drawLine({
    start: { x: boxX + 10, y: y - 54 },
    end: { x: PAGE_W - MARGIN - 10, y: y - 54 },
    thickness: 0.75,
    color: BORDER
  });
  drawTotalRow("Estimated Total (GBP)", `\xA3${record.grandTotalGbp.toFixed(2)}`, y - 70, true, PRIMARY);
  page.drawText("TERMS & RESUME YOUR ORDER", {
    x: MARGIN,
    y: y - 8,
    size: 8,
    font: fontBold,
    color: PRIMARY
  });
  const termLines = [
    "This is a Proforma Invoice (quote only, not a receipt).",
    `Valid until ${validUntilStr}; stock subject to availability.`,
    "Pay via UK Bank Transfer or Crypto (extra 5% OFF).",
    "Resume this exact selection online:",
    resumeUrl
  ];
  termLines.forEach((line, idx) => {
    page.drawText(sanitizePdfText2(line).slice(0, 56), {
      x: MARGIN,
      y: y - 22 - idx * 11,
      size: idx === 4 ? 7 : 7.5,
      font: idx === 4 ? fontBold : fontRegular,
      color: idx === 4 ? PRIMARY : MUTED
    });
  });
  const pages = pdfDoc.getPages();
  pages.forEach((p, idx) => {
    p.drawText(
      `Shroom Bros UK (shroombros.uk)  |  Support: support@shroombros.uk  |  Page ${idx + 1} of ${pages.length}`,
      {
        x: MARGIN,
        y: 22,
        size: 7.5,
        font: fontRegular,
        color: MUTED
      }
    );
  });
  return pdfDoc.save();
}
async function findProformaInvoiceByResumeToken(token) {
  const db = assertDb3();
  const clean = token.trim();
  if (clean.length < 10 || clean.length > 80) return null;
  const [row] = await db.select({
    invoiceNumber: wholesaleInvoices.invoiceNumber,
    expiresAt: wholesaleInvoices.expiresAt,
    items: wholesaleInvoices.items
  }).from(wholesaleInvoices).where(eq10(wholesaleInvoices.resumeToken, clean)).limit(1);
  if (!row) return null;
  const expired = row.expiresAt.getTime() < Date.now();
  return {
    invoiceNumber: row.invoiceNumber,
    expired,
    validUntil: row.expiresAt.toISOString(),
    items: (Array.isArray(row.items) ? row.items : []).map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      quantity: i.quantity
    }))
  };
}
async function listAdminWholesaleInvoices() {
  const db = assertDb3();
  const rows = await db.select().from(wholesaleInvoices).orderBy(desc8(wholesaleInvoices.createdAt)).limit(100);
  return rows.map(toRecord);
}

// src/shared/seasonalPromo.ts
var ACTIVE_SEASONAL_CAMPAIGN = {
  id: "winter-festive-2026",
  enabled: true,
  name: "Winter & Boxing Day Event",
  shortBadge: "Winter Deals",
  headline: "Save Up to \xA335 Automatically This Winter",
  subheadline: "Spend \xA3250+ for \xA315 OFF or \xA3400+ for \xA335 OFF automatically at checkout \u2014 plus Free UK Shipping over \xA3500 and an extra 5% OFF with Crypto.",
  startsAtIso: "2026-12-21T00:00:00Z",
  endsAtIso: "2027-01-03T23:59:59Z",
  timezoneLabel: "GMT (UK)",
  spendTiers: [
    { id: "winter-t1", minSpendGbp: 250, discountGbp: 15, label: "\xA315 OFF (\xA3250+)" },
    { id: "winter-t2", minSpendGbp: 400, discountGbp: 35, label: "\xA335 OFF (\xA3400+)" }
  ],
  nextCampaignTeaser: "New Year Wellness & Microdose Reset begins 4 January 2027."
};
function isSeasonalPromoActive(nowMs = Date.now()) {
  if (typeof process !== "undefined" && process.env?.PROMO_ENGINE_ENABLED === "false") {
    return false;
  }
  if (!ACTIVE_SEASONAL_CAMPAIGN.enabled) return false;
  const start = Date.parse(ACTIVE_SEASONAL_CAMPAIGN.startsAtIso);
  const end = Date.parse(ACTIVE_SEASONAL_CAMPAIGN.endsAtIso);
  return nowMs >= start && nowMs <= end;
}
function calculateSeasonalPromoDiscount(subtotalGbp, options) {
  const nowMs = options?.nowMs ?? Date.now();
  const active = isSeasonalPromoActive(nowMs);
  const campaignName = ACTIVE_SEASONAL_CAMPAIGN.name;
  if (!active || subtotalGbp <= 0) {
    return {
      active,
      campaignName,
      discountGbp: 0,
      appliedLabel: null,
      nextTier: active ? ACTIVE_SEASONAL_CAMPAIGN.spendTiers[0] ?? null : null,
      remainingForNextTierGbp: active && ACTIVE_SEASONAL_CAMPAIGN.spendTiers[0] ? Math.max(0, ACTIVE_SEASONAL_CAMPAIGN.spendTiers[0].minSpendGbp - subtotalGbp) : 0,
      suppressedByBulkTier: false
    };
  }
  if (options?.hasBulkTierDiscount) {
    return {
      active: true,
      campaignName,
      discountGbp: 0,
      appliedLabel: null,
      nextTier: null,
      remainingForNextTierGbp: 0,
      suppressedByBulkTier: true
    };
  }
  const subtotalPence = Math.round(subtotalGbp * 100);
  let matched = null;
  let nextTier = null;
  for (const tier of ACTIVE_SEASONAL_CAMPAIGN.spendTiers) {
    if (subtotalPence >= Math.round(tier.minSpendGbp * 100)) {
      matched = tier;
    } else if (!nextTier) {
      nextTier = tier;
    }
  }
  const discountGbp = matched ? matched.discountGbp : 0;
  const remainingForNextTierGbp = nextTier ? Math.max(0, Math.round((nextTier.minSpendGbp - subtotalGbp) * 100) / 100) : 0;
  return {
    active: true,
    campaignName,
    discountGbp,
    appliedLabel: matched ? `${campaignName}: ${matched.label}` : null,
    nextTier,
    remainingForNextTierGbp,
    suppressedByBulkTier: false
  };
}

// src/server/repositories/governanceRepository.ts
import { and as and10, desc as desc9, eq as eq11, ilike as ilike5, inArray as inArray6, or as or5 } from "drizzle-orm";
function assertDbConfigured2() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  return db;
}
async function listStagingQueueFromDb() {
  const db = assertDbConfigured2();
  const rows = await db.select().from(stagingImports).orderBy(desc9(stagingImports.importedAt)).limit(100);
  return rows.map((row) => ({
    stagingId: row.stagingCode,
    importBatchId: row.importBatchId,
    importedAt: row.importedAt.toISOString(),
    importedByUid: row.importedByUserId ?? "unassigned",
    sourceReference: row.sourceReference,
    productName: row.productName,
    proposedSku: row.proposedSku,
    ingredientsAndComposition: row.ingredientsAndComposition,
    productCategory: row.categoryName,
    productDescription: row.productDescription,
    retailPriceGbp: Number(row.retailPriceGbp),
    productImages: row.productImages,
    workflowState: row.workflowState,
    reviewerUid: null,
    reviewDate: null,
    complianceChecklistComplete: row.complianceChecklistComplete,
    holdingReason: row.holdingReason,
    isDemo: row.isDemo
  }));
}
async function listComplianceLedgerFromDb() {
  const db = assertDbConfigured2();
  const rows = await db.select({
    product: products,
    categoryName: productCategories.name,
    review: governanceReviews
  }).from(products).innerJoin(productCategories, eq11(products.categoryId, productCategories.id)).leftJoin(governanceReviews, eq11(governanceReviews.productId, products.id)).orderBy(desc9(products.updatedAt)).limit(100);
  return rows.map(({ product, categoryName, review }) => ({
    productName: product.name,
    sku: product.sku,
    ingredientsAndComposition: product.materialsAndComposition,
    productCategory: categoryName,
    productDescription: product.description,
    retailPrice: product.priceGbp !== null ? Number(product.priceGbp) : null,
    productImages: [],
    workflowState: review?.workflowState ?? product.workflowState,
    reviewerUid: review?.reviewerUserId ?? null,
    reviewerName: null,
    reviewDate: review?.reviewedAt ? review.reviewedAt.toISOString().slice(0, 10) : null,
    reviewNotes: review?.reviewNotes ?? void 0,
    lastMaterialEditAt: review?.lastMaterialEditAt?.toISOString()
  }));
}
async function stageImportRecordInDb(payload, actorUid) {
  const db = assertDbConfigured2();
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { accepted: false, errors: ["Staging payload must be a JSON object."] };
  }
  const input = payload;
  const validation = createStagingImportRecord({
    productName: typeof input.productName === "string" ? input.productName : "",
    proposedSku: typeof input.proposedSku === "string" ? input.proposedSku : "",
    ingredientsAndComposition: typeof input.ingredientsAndComposition === "string" ? input.ingredientsAndComposition : "",
    productCategory: input.productCategory,
    productDescription: typeof input.productDescription === "string" ? input.productDescription : "",
    retailPriceGbp: Number(input.retailPriceGbp),
    sourceReference: typeof input.sourceReference === "string" ? input.sourceReference : void 0,
    importedByUid: actorUid
  });
  if (!validation.accepted || !validation.record) {
    return validation;
  }
  const record = validation.record;
  await db.insert(stagingImports).values({
    stagingCode: record.stagingId,
    importBatchId: record.importBatchId,
    sourceReference: record.sourceReference,
    importedByUserId: null,
    productName: record.productName,
    proposedSku: record.proposedSku,
    ingredientsAndComposition: record.ingredientsAndComposition,
    categoryName: record.productCategory,
    productDescription: record.productDescription,
    retailPriceGbp: record.retailPriceGbp.toFixed(2),
    productImages: record.productImages,
    workflowState: "PENDING_REVIEW",
    publicationBlocked: true,
    complianceChecklistComplete: false,
    holdingReason: record.holdingReason,
    isDemo: record.isDemo
  });
  return validation;
}
async function getAuditLogFromDb(productId) {
  const db = assertDbConfigured2();
  const baseQuery = db.select().from(governanceAuditLog).orderBy(desc9(governanceAuditLog.createdAt)).limit(100);
  const rows = productId ? await db.select().from(governanceAuditLog).where(eq11(governanceAuditLog.productId, productId)).orderBy(desc9(governanceAuditLog.createdAt)).limit(100) : await baseQuery;
  return rows.map((row) => ({
    eventId: row.id,
    actorUid: row.actorUserId ?? "system",
    actorRole: row.actorRole,
    timestamp: row.createdAt.toISOString(),
    productId: row.productId ?? row.entityLabel ?? "system",
    action: row.action,
    fromState: row.fromState ?? "PENDING_REVIEW",
    toState: row.toState ?? "PENDING_REVIEW",
    reason: row.reason
  }));
}
async function transitionProductWorkflowInDb(params) {
  const db = assertDbConfigured2();
  const txResult = await db.transaction(async (tx) => {
    const rows = await tx.select({
      product: products,
      categoryName: productCategories.name,
      review: governanceReviews
    }).from(products).innerJoin(productCategories, eq11(products.categoryId, productCategories.id)).leftJoin(governanceReviews, eq11(governanceReviews.productId, products.id)).where(eq11(products.id, params.productId)).limit(1);
    const row = rows[0];
    if (!row) {
      return {
        ok: false,
        statusCode: 404,
        error: "Governed product record not found."
      };
    }
    const currentRecord = {
      id: row.product.id,
      slug: row.product.slug,
      sku: row.product.sku,
      name: row.product.name,
      subtitle: row.product.subtitle,
      category: row.categoryName,
      description: row.product.description,
      details: row.product.details,
      materialsAndComposition: row.product.materialsAndComposition,
      currency: "GBP",
      priceGbp: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
      salePriceGbp: row.product.salePriceGbp !== null ? Number(row.product.salePriceGbp) : null,
      images: [],
      variants: [],
      inventory: {
        totalQuantity: 0,
        lowStockThreshold: 5,
        trackInventory: true,
        availability: "DEMO_ONLY"
      },
      searchMetadata: {
        keywords: row.product.searchKeywords,
        tags: row.product.searchTags,
        materialSummary: row.product.materialSummary,
        searchableText: row.product.searchableText
      },
      seoMetadata: {
        metaTitle: row.product.seoTitle,
        metaDescription: row.product.seoDescription,
        canonicalSlug: row.product.slug,
        noIndex: row.product.seoNoIndex
      },
      isDemo: row.product.isDemo,
      featured: row.product.featured,
      publicComplianceNotice: row.product.publicComplianceNotice,
      createdAt: row.product.createdAt.toISOString(),
      updatedAt: row.product.updatedAt.toISOString(),
      complianceReview: {
        productName: row.product.name,
        sku: row.product.sku,
        ingredientsAndComposition: row.product.materialsAndComposition,
        productCategory: row.categoryName,
        productDescription: row.product.description,
        retailPrice: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
        productImages: [],
        workflowState: row.review?.workflowState ?? row.product.workflowState,
        reviewerUid: row.review?.reviewerUserId ?? null,
        reviewerName: null,
        reviewDate: row.review?.reviewedAt ? row.review.reviewedAt.toISOString().slice(0, 10) : null,
        reviewNotes: row.review?.reviewNotes ?? ""
      }
    };
    if (params.targetState === "PUBLISHED" && row.review && !row.review.legalEligibilityVerified) {
      return {
        ok: false,
        statusCode: 400,
        error: "Product cannot be published without verified human legal eligibility review."
      };
    }
    const outcome = transitionGovernanceState({
      record: currentRecord,
      targetState: params.targetState,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      reason: params.reason
    });
    if (!outcome.ok || !outcome.updatedRecord || !outcome.auditEvent) {
      return {
        ok: false,
        statusCode: outcome.forbidden ? 403 : 400,
        error: outcome.error ?? "Transition rejected."
      };
    }
    const now = /* @__PURE__ */ new Date();
    const isApprovedDecision = params.targetState === "APPROVED";
    await tx.update(products).set({
      workflowState: params.targetState,
      seoNoIndex: params.targetState !== "PUBLISHED",
      updatedAt: now
    }).where(eq11(products.id, row.product.id));
    if (row.review) {
      await tx.update(governanceReviews).set({
        workflowState: params.targetState,
        reviewerUserId: isApprovedDecision ? params.actorUid : row.review.reviewerUserId,
        legalEligibilityVerified: isApprovedDecision ? true : params.targetState === "REJECTED" || params.targetState === "PENDING_REVIEW" ? false : row.review.legalEligibilityVerified,
        reviewNotes: outcome.auditEvent.reason,
        reviewedAt: isApprovedDecision || params.targetState === "REJECTED" ? now : row.review.reviewedAt,
        updatedAt: now
      }).where(eq11(governanceReviews.id, row.review.id));
    } else {
      await tx.insert(governanceReviews).values({
        productId: row.product.id,
        reviewerUserId: isApprovedDecision ? params.actorUid : null,
        workflowState: params.targetState,
        legalEligibilityVerified: isApprovedDecision,
        controlledSubstanceCleared: isApprovedDecision,
        reviewNotes: outcome.auditEvent.reason,
        reviewedAt: isApprovedDecision ? now : null
      });
    }
    const [insertedAudit] = await tx.insert(governanceAuditLog).values({
      entityType: "PRODUCT",
      entityLabel: `${row.product.name} (${row.product.sku})`,
      productId: row.product.id,
      actorUserId: params.actorUid,
      actorEmail: params.actorEmail ?? "",
      actorRole: params.actorRole,
      action: outcome.auditEvent.action,
      fromState: outcome.auditEvent.fromState,
      toState: outcome.auditEvent.toState,
      reason: outcome.auditEvent.reason,
      revisionSnapshot: {
        sku: row.product.sku,
        name: row.product.name,
        materialsAndComposition: row.product.materialsAndComposition,
        priceGbp: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null
      }
    }).returning();
    return {
      ok: true,
      statusCode: 200,
      productName: row.product.name,
      sku: row.product.sku,
      auditEvent: {
        ...outcome.auditEvent,
        eventId: insertedAudit.id
      }
    };
  });
  if (!txResult.ok) {
    return txResult;
  }
  try {
    await sendAdminProductReviewNotification({
      auditEventId: txResult.auditEvent.eventId,
      productId: params.productId,
      productName: txResult.productName,
      sku: txResult.sku,
      action: txResult.auditEvent.action,
      fromState: txResult.auditEvent.fromState,
      toState: txResult.auditEvent.toState,
      actorRole: params.actorRole,
      reason: params.reason
    });
  } catch {
  }
  return {
    ok: true,
    statusCode: 200,
    auditEvent: txResult.auditEvent
  };
}
async function editMaterialComplianceFieldsInDb(params) {
  const db = assertDbConfigured2();
  return db.transaction(async (tx) => {
    const rows = await tx.select({
      product: products,
      categoryName: productCategories.name,
      review: governanceReviews
    }).from(products).innerJoin(productCategories, eq11(products.categoryId, productCategories.id)).leftJoin(governanceReviews, eq11(governanceReviews.productId, products.id)).where(eq11(products.id, params.productId)).limit(1);
    const row = rows[0];
    if (!row) {
      return { ok: false, statusCode: 404, error: "Product record not found." };
    }
    const currentRecord = {
      id: row.product.id,
      slug: row.product.slug,
      sku: row.product.sku,
      name: row.product.name,
      subtitle: row.product.subtitle,
      category: row.categoryName,
      description: row.product.description,
      details: row.product.details,
      materialsAndComposition: row.product.materialsAndComposition,
      currency: "GBP",
      priceGbp: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
      salePriceGbp: row.product.salePriceGbp !== null ? Number(row.product.salePriceGbp) : null,
      images: [],
      variants: [],
      inventory: {
        totalQuantity: 0,
        lowStockThreshold: 5,
        trackInventory: true,
        availability: "DEMO_ONLY"
      },
      searchMetadata: {
        keywords: row.product.searchKeywords,
        tags: row.product.searchTags,
        materialSummary: row.product.materialSummary,
        searchableText: row.product.searchableText
      },
      seoMetadata: {
        metaTitle: row.product.seoTitle,
        metaDescription: row.product.seoDescription,
        canonicalSlug: row.product.slug,
        noIndex: row.product.seoNoIndex
      },
      isDemo: row.product.isDemo,
      featured: row.product.featured,
      publicComplianceNotice: row.product.publicComplianceNotice,
      createdAt: row.product.createdAt.toISOString(),
      updatedAt: row.product.updatedAt.toISOString(),
      complianceReview: {
        productName: row.product.name,
        sku: row.product.sku,
        ingredientsAndComposition: row.product.materialsAndComposition,
        productCategory: row.categoryName,
        productDescription: row.product.description,
        retailPrice: row.product.priceGbp !== null ? Number(row.product.priceGbp) : null,
        productImages: [],
        workflowState: row.review?.workflowState ?? row.product.workflowState,
        reviewerUid: row.review?.reviewerUserId ?? null,
        reviewerName: null,
        reviewDate: row.review?.reviewedAt ? row.review.reviewedAt.toISOString().slice(0, 10) : null,
        reviewNotes: row.review?.reviewNotes ?? ""
      }
    };
    const { updatedRecord, auditEvent } = applyMaterialComplianceEdit({
      record: currentRecord,
      updates: params.updates,
      actorUid: params.actorUid,
      actorRole: params.actorRole,
      reason: params.reason
    });
    let nextCategoryId = row.product.categoryId;
    if (params.updates.category && params.updates.category !== row.categoryName) {
      const catRows = await tx.select({ id: productCategories.id }).from(productCategories).where(eq11(productCategories.name, params.updates.category)).limit(1);
      if (!catRows[0]) {
        return { ok: false, statusCode: 400, error: "Invalid product category." };
      }
      nextCategoryId = catRows[0].id;
    }
    const now = /* @__PURE__ */ new Date();
    const nextState = updatedRecord.complianceReview.workflowState;
    await tx.update(products).set({
      name: updatedRecord.name,
      sku: updatedRecord.sku,
      categoryId: nextCategoryId,
      description: updatedRecord.description,
      materialsAndComposition: updatedRecord.materialsAndComposition,
      workflowState: nextState,
      seoNoIndex: nextState !== "PUBLISHED",
      updatedAt: now
    }).where(eq11(products.id, row.product.id));
    if (row.review) {
      await tx.update(governanceReviews).set({
        workflowState: nextState,
        legalEligibilityVerified: nextState === "PENDING_REVIEW" ? false : row.review.legalEligibilityVerified,
        lastMaterialEditAt: now,
        reviewNotes: updatedRecord.complianceReview.reviewNotes ?? row.review.reviewNotes,
        updatedAt: now
      }).where(eq11(governanceReviews.id, row.review.id));
    }
    let persistedAudit = null;
    if (auditEvent) {
      const [inserted] = await tx.insert(governanceAuditLog).values({
        entityType: "PRODUCT",
        entityLabel: `${updatedRecord.name} (${updatedRecord.sku})`,
        productId: row.product.id,
        actorUserId: params.actorUid,
        actorRole: params.actorRole,
        action: auditEvent.action,
        fromState: auditEvent.fromState,
        toState: auditEvent.toState,
        reason: auditEvent.reason,
        revisionSnapshot: {
          previousName: row.product.name,
          previousSku: row.product.sku,
          previousMaterialsAndComposition: row.product.materialsAndComposition,
          newName: updatedRecord.name,
          newSku: updatedRecord.sku,
          newMaterialsAndComposition: updatedRecord.materialsAndComposition
        }
      }).returning();
      persistedAudit = {
        ...auditEvent,
        eventId: inserted.id
      };
    }
    return { ok: true, statusCode: 200, auditEvent: persistedAudit };
  });
}
var BULK_STATE_TO_ACTION = {
  PENDING_REVIEW: "SUBMITTED_TO_STAGING",
  UNDER_REVIEW: "REVIEW_STARTED",
  NEEDS_MORE_INFORMATION: "REQUESTED_INFORMATION",
  APPROVED: "APPROVED",
  PUBLISHED: "PUBLISHED",
  REJECTED: "REJECTED",
  SUSPENDED: "SUSPENDED"
};
async function bulkTransitionProductWorkflowsInDb(params) {
  const db = assertDbConfigured2();
  if (params.targetState === "PUBLISHED" && params.actorRole !== "OWNER_ADMIN") {
    return {
      ok: false,
      statusCode: 403,
      error: "Only OWNER_ADMIN may bulk publish approved products.",
      updatedCount: 0,
      skippedCount: 0,
      targetState: params.targetState
    };
  }
  if (params.actorRole !== "OWNER_ADMIN" && params.actorRole !== "COMPLIANCE_REVIEWER") {
    return {
      ok: false,
      statusCode: 403,
      error: "Only OWNER_ADMIN or COMPLIANCE_REVIEWER may perform compliance review actions.",
      updatedCount: 0,
      skippedCount: 0,
      targetState: params.targetState
    };
  }
  const cleanReason = params.reason.trim();
  if (cleanReason.length < 8) {
    return {
      ok: false,
      statusCode: 400,
      error: "Compliance audit reason must be at least 8 characters.",
      updatedCount: 0,
      skippedCount: 0,
      targetState: params.targetState
    };
  }
  return db.transaction(async (tx) => {
    const conditions = [eq11(products.archived, false)];
    if (params.productIds && params.productIds.length > 0) {
      conditions.push(inArray6(products.id, params.productIds));
    } else if (params.selectAllMatching) {
      const { q, status, categoryId } = params.selectAllMatching;
      if (categoryId && categoryId !== "ALL") {
        conditions.push(eq11(products.categoryId, categoryId));
      }
      if (status && status !== "ALL") {
        conditions.push(eq11(products.workflowState, status));
      }
      if (q && q.trim().length > 0) {
        const pattern = `%${q.trim()}%`;
        const expr = or5(ilike5(products.name, pattern), ilike5(products.sku, pattern));
        if (expr) conditions.push(expr);
      }
    } else {
      return {
        ok: false,
        statusCode: 400,
        error: "Provide productIds or selectAllMatching filter.",
        updatedCount: 0,
        skippedCount: 0,
        targetState: params.targetState
      };
    }
    const candidates = await tx.select({
      product: products,
      review: governanceReviews
    }).from(products).leftJoin(governanceReviews, eq11(governanceReviews.productId, products.id)).where(and10(...conditions));
    if (candidates.length === 0) {
      return {
        ok: true,
        statusCode: 200,
        updatedCount: 0,
        skippedCount: 0,
        targetState: params.targetState
      };
    }
    const eligible = [];
    for (const row of candidates) {
      const currentState = row.review?.workflowState ?? row.product.workflowState;
      if (params.targetState === "UNDER_REVIEW") {
        if (currentState === "PENDING_REVIEW" || currentState === "NEEDS_MORE_INFORMATION" || currentState === "SUSPENDED") {
          eligible.push(row);
        }
      } else if (params.targetState === "APPROVED") {
        if (currentState === "UNDER_REVIEW" || params.autoStartReview && (currentState === "PENDING_REVIEW" || currentState === "NEEDS_MORE_INFORMATION" || currentState === "SUSPENDED")) {
          eligible.push(row);
        }
      } else if (params.targetState === "PUBLISHED") {
        const isVerified = row.review ? Boolean(row.review.legalEligibilityVerified) : false;
        if (currentState === "APPROVED" && isVerified) {
          eligible.push(row);
        }
      } else if (params.targetState === "REJECTED") {
        if (currentState === "PENDING_REVIEW" || currentState === "UNDER_REVIEW" || currentState === "NEEDS_MORE_INFORMATION" || currentState === "SUSPENDED") {
          eligible.push(row);
        }
      } else if (params.targetState === "SUSPENDED") {
        if (currentState === "APPROVED" || currentState === "PUBLISHED" || currentState === "UNDER_REVIEW" || currentState === "PENDING_REVIEW") {
          eligible.push(row);
        }
      }
    }
    const skippedCount = candidates.length - eligible.length;
    if (eligible.length === 0) {
      return {
        ok: true,
        statusCode: 200,
        updatedCount: 0,
        skippedCount,
        targetState: params.targetState
      };
    }
    const now = /* @__PURE__ */ new Date();
    const eligibleIds = eligible.map((r) => r.product.id);
    const isApproved = params.targetState === "APPROVED";
    const isRejected = params.targetState === "REJECTED";
    await tx.update(products).set({
      workflowState: params.targetState,
      seoNoIndex: params.targetState !== "PUBLISHED",
      updatedAt: now
    }).where(inArray6(products.id, eligibleIds));
    const existingReviewProductIds = eligible.filter((r) => Boolean(r.review)).map((r) => r.product.id);
    const missingReviewRows = eligible.filter((r) => !r.review);
    if (existingReviewProductIds.length > 0) {
      await tx.update(governanceReviews).set({
        workflowState: params.targetState,
        ...isApproved ? {
          reviewerUserId: params.actorUid,
          legalEligibilityVerified: true,
          controlledSubstanceCleared: true,
          reviewedAt: now
        } : isRejected ? {
          reviewerUserId: params.actorUid,
          legalEligibilityVerified: false,
          reviewedAt: now
        } : {},
        reviewNotes: cleanReason,
        updatedAt: now
      }).where(inArray6(governanceReviews.productId, existingReviewProductIds));
    }
    if (missingReviewRows.length > 0) {
      await tx.insert(governanceReviews).values(
        missingReviewRows.map((r) => ({
          productId: r.product.id,
          reviewerUserId: isApproved || isRejected ? params.actorUid : null,
          workflowState: params.targetState,
          legalEligibilityVerified: isApproved,
          controlledSubstanceCleared: isApproved,
          reviewNotes: cleanReason,
          reviewedAt: isApproved || isRejected ? now : null
        }))
      );
    }
    const auditAction = BULK_STATE_TO_ACTION[params.targetState];
    await tx.insert(governanceAuditLog).values(
      eligible.map((r) => ({
        entityType: "PRODUCT",
        entityLabel: `${r.product.name} (${r.product.sku})`,
        productId: r.product.id,
        actorUserId: params.actorUid,
        actorEmail: params.actorEmail ?? "",
        actorRole: params.actorRole,
        action: auditAction,
        fromState: r.review?.workflowState ?? r.product.workflowState,
        toState: params.targetState,
        reason: cleanReason,
        revisionSnapshot: {
          bulkAction: true,
          autoStartReview: Boolean(params.autoStartReview),
          sku: r.product.sku,
          name: r.product.name,
          priceGbp: r.product.priceGbp !== null ? Number(r.product.priceGbp) : null
        }
      }))
    );
    return {
      ok: true,
      statusCode: 200,
      updatedCount: eligible.length,
      skippedCount,
      targetState: params.targetState
    };
  });
}

// src/server/security.ts
var MUTATING_METHODS = /* @__PURE__ */ new Set(["POST", "PUT", "PATCH", "DELETE"]);
function securityHeadersMiddleware(_req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("X-DNS-Prefetch-Control", "off");
  next();
}
function apiNoStoreMiddleware(_req, res, next) {
  res.setHeader("Cache-Control", "no-store");
  next();
}
function getAllowedHostSet(req, extraOrigins) {
  const allowedOrigins = /* @__PURE__ */ new Set([
    "https://www.shroombros.uk",
    "https://shroombros.uk"
  ]);
  const host = req.header("x-forwarded-host") ?? req.header("host");
  const proto = req.header("x-forwarded-proto") ?? req.protocol ?? "http";
  const isVercelOrProd = process.env.VERCEL === "1" || process.env.VERCEL_ENV === "preview" || process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
  if (host) {
    const primaryProto = proto.split(",")[0]?.trim() || "http";
    const primaryHost = host.split(",")[0]?.trim();
    if (primaryHost) {
      if (isVercelOrProd) {
        allowedOrigins.add(`https://${primaryHost}`);
      } else {
        allowedOrigins.add(`${primaryProto}://${primaryHost}`);
        allowedOrigins.add(`http://${primaryHost}`);
        allowedOrigins.add(`https://${primaryHost}`);
      }
    }
  }
  for (const vercelHost of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) {
    const cleaned = vercelHost?.trim().replace(/^https?:\/\//i, "");
    if (cleaned) {
      allowedOrigins.add(`https://${cleaned}`);
    }
  }
  for (const origin of extraOrigins) {
    if (origin) {
      allowedOrigins.add(origin);
    }
  }
  return allowedOrigins;
}
function createOriginAndCorsMiddleware(appOrigin, betterAuthOrigin = null) {
  return (req, res, next) => {
    const originHeader = req.header("origin");
    const allowedOrigins = getAllowedHostSet(req, [appOrigin, betterAuthOrigin]);
    if (originHeader) {
      let parsedOrigin = null;
      try {
        parsedOrigin = new URL(originHeader).origin;
      } catch {
        parsedOrigin = null;
      }
      if (!parsedOrigin || !allowedOrigins.has(parsedOrigin)) {
        res.status(403).json({
          error: "Origin not permitted by CORS policy.",
          code: "ORIGIN_FORBIDDEN"
        });
        return;
      }
      res.setHeader("Access-Control-Allow-Origin", parsedOrigin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    if (MUTATING_METHODS.has(req.method) && !originHeader) {
      const referer = req.header("referer");
      if (referer) {
        try {
          const refererOrigin = new URL(referer).origin;
          if (!allowedOrigins.has(refererOrigin)) {
            res.status(403).json({
              error: "Cross-origin mutation rejected.",
              code: "ORIGIN_FORBIDDEN"
            });
            return;
          }
        } catch {
          res.status(403).json({
            error: "Malformed Referer header rejected.",
            code: "ORIGIN_FORBIDDEN"
          });
          return;
        }
      }
    }
    next();
  };
}

// src/acquisition/fixtures/testFixtures.ts
var PHASE4_SOURCE_INSPECTION_LEDGER = [
  {
    sourceName: "shroombros.co.uk (Reference Website)",
    url: "https://shroombros.co.uk/",
    inspectionOutcome: 'Blocked by OpenResty anti-bot challenge ("One moment, please..."). Public web indexing identifies this domain as advertising psilocybin / magic mushrooms and microdose products (Class A controlled drugs in the UK) and flags it as an unverified copycat domain.',
    authorisedForAcquisition: false,
    reason: "Excluded under UK controlled-substance compliance policy and absence of authorised supplier/IP rights. Zero products or copy imported from this site.",
    discoveredCategories: ["Controlled / Prohibited Reference Only (Excluded)"],
    eligibleProductCount: 0
  },
  {
    sourceName: "Shroom Bros UK Phase 4 Test Fixture Pack (Non-Production)",
    url: "fixture://shroombros-uk/phase4-staging-fixtures",
    inspectionOutcome: "Local non-production test fixture pack prepared for schema, normalisation, completeness, deduplication, and RBAC integration testing.",
    authorisedForAcquisition: true,
    reason: "Explicitly scoped as Phase 4 non-production test fixtures; all records remain in PENDING_REVIEW / NEEDS_MORE_INFORMATION / REJECTED staging and are never published.",
    discoveredCategories: [
      "Carry Goods",
      "Carry Goods > Field Totes",
      "Homeware",
      "Homeware > Stoneware",
      "Apparel",
      "Apparel > Outerwear & Tees",
      "Stationery",
      "Gifting",
      "Art & Prints",
      "Wellness & Supplements (Restricted Screening Fixture)"
    ],
    eligibleProductCount: 5
  },
  {
    sourceName: "Wellcome Collection Open Catalogue API v2 (London, UK)",
    url: "https://api.wellcomecollection.org/catalogue/v2/works",
    inspectionOutcome: "Public unauthenticated JSON REST API (HTTP 200). Returns Public Domain Mark (PDM) and CC-BY botanical mycology plates and watercolour illustrations with high-resolution IIIF image URLs.",
    authorisedForAcquisition: true,
    reason: "Explicit Public Domain Mark / CC-BY open licensing for archival botanical illustration prints. No commercial GBP retail price supplied by museum archive (marked Price on Enquiry until UK print pricing is configured).",
    discoveredCategories: ["Art & Prints", "Art & Prints > Botanical Illustrations"],
    eligibleProductCount: 6
  },
  {
    sourceName: "Printful Public Catalog API v1 (UK & European Fulfilment)",
    url: "https://api.printful.com/products?selling_region_name=united_kingdom",
    inspectionOutcome: "Public unauthenticated JSON catalog API (HTTP 200; API v2 requires OAuth). Exposes organic cotton apparel, tote bags, matte archival posters, and ceramic mugs with real UK/EU variant matrices, colours, sizes, and supplier images.",
    authorisedForAcquisition: true,
    reason: "Public print-on-demand UK/EU supplier catalog for physical blank merchandise. Wholesale base prices are returned in USD, so GBP retail price stays unassigned (Price on Enquiry) until UK retail margin is set by staff.",
    discoveredCategories: ["Apparel", "Carry Goods", "Art & Prints", "Homeware"],
    eligibleProductCount: 6
  },
  {
    sourceName: "Prodigi Print API v5 & UK B2B Giftware Wholesalers (Puckator / Sass & Belle / Gem Imports / Faire)",
    url: "https://api.prodigi.com/v5/products",
    inspectionOutcome: 'Gated trade/API access: Prodigi v5 returned HTTP 401 ("X-API-Key header is required"); UK B2B wholesalers require approved trade login or merchant API tokens.',
    authorisedForAcquisition: false,
    reason: "Excluded from unauthenticated automated discovery until merchant API credentials or trade accounts are configured.",
    discoveredCategories: ["Trade / Credential Gated"],
    eligibleProductCount: 0
  }
];
var PHASE4_TEST_FIXTURE_RECORDS = [
  {
    productName: "Botanical Waxed Field Tote",
    brand: "Shroom Bros UK",
    productType: "Physical Merchandise",
    proposedSku: "SB-FIX-TOTE-101",
    supplierProductRef: "SUP-MILL-420-TOTE",
    originalSourceRef: "FIXTURE-2026-001",
    sourceUrl: "https://www.shroombros.uk/fixtures/waxed-field-tote",
    sourceName: "Phase 4 Authorised Merchandise Fixture",
    primaryCategory: "Carry Goods",
    subcategory: "Field Totes",
    additionalCategories: ["Gifting"],
    tags: ["Organic Cotton", "Waxed Canvas", "Non-Ingestible"],
    collections: ["Botanical Utility"],
    attributes: { fabricWeight: "450gsm", waterResistance: "Dry-wax finish" },
    authorisedSourceDescription: "Supplier spec sheet: 450gsm British dry-waxed cotton tote with internal brass snap hook and double-stitched webbing straps.",
    originalFactualInfo: "Woven in Lancashire; spot clean only with cold water. Dimensions 40cm x 35cm x 14cm.",
    storefrontDescription: "Structured dry-waxed cotton field tote engineered for daily carry with reinforced base seams and brass key clasp.",
    shortDescription: "450gsm British dry-waxed cotton utility tote.",
    fullDescription: "Structured dry-waxed cotton field tote engineered for daily carry with reinforced base seams, internal slip pocket, and solid brass key clasp.",
    keyFeatures: [
      "450gsm British dry-waxed cotton canvas",
      "Heavy herringbone cotton shoulder straps",
      "Solid brass internal key clasp"
    ],
    specifications: {
      Dimensions: "40cm \xD7 35cm \xD7 14cm",
      Origin: "United Kingdom finishing",
      Care: "Sponge clean cold only"
    },
    ingredientsAndComposition: "100% cotton waxed canvas, cotton webbing, solid brass hardware. Non-ingestible textile carry good.",
    usageOrCareInstructions: "Brush off dried mud; wipe with a cold damp cloth. Do not machine wash.",
    warnings: "Keep away from open flames. Non-ingestible retail merchandise.",
    storageInfo: "Store dry away from direct radiator heat.",
    additionalNotes: "Fixture item demonstrating complete multi-variant merchandise.",
    variants: [
      {
        variantExternalId: "VAR-FIX-101-FOR",
        variantName: "Forest Olive",
        optionValues: { Colour: "Forest Olive", Size: "Standard 18L" },
        sku: "SB-FIX-TOTE-101-FOR",
        supplierReference: "SUP-MILL-420-FOR",
        priceGbp: 38,
        sourceCurrency: "GBP",
        stockStatus: "IN_STOCK",
        inventoryQuantity: 14,
        variantImageRef: "IMG-FIX-TOTE-FOR",
        weightGrams: 520,
        dimensions: "40x35x14 cm",
        active: true
      },
      {
        variantExternalId: "VAR-FIX-101-OAT",
        variantName: "Undyed Oat",
        optionValues: { Colour: "Undyed Oat", Size: "Standard 18L" },
        sku: "SB-FIX-TOTE-101-OAT",
        supplierReference: "SUP-MILL-420-OAT",
        priceGbp: 36,
        sourceCurrency: "GBP",
        stockStatus: "IN_STOCK",
        inventoryQuantity: 9,
        variantImageRef: "IMG-FIX-TOTE-OAT",
        weightGrams: 510,
        dimensions: "40x35x14 cm",
        active: true
      }
    ],
    sourcePrice: 38,
    sourceCurrency: "GBP",
    originalPrice: 38,
    proposedGbpPrice: 38,
    priceLastVerifiedAt: "2026-12-08T10:00:00Z",
    images: [
      {
        imageReference: "IMG-FIX-TOTE-FOR",
        imageUrl: "/src/assets/images/merch_canvas_tote_1796660643895.jpg",
        imageRole: "HERO",
        displayOrder: 0,
        altText: "Botanical waxed cotton canvas tote in forest olive",
        source: "Shroom Bros UK Studio Asset",
        usageRightsStatus: "OWNER_CREATED",
        rightsEvidence: "Internal studio asset generated for Shroom Bros UK Phase 1.",
        variantSkuRef: "SB-FIX-TOTE-101-FOR"
      },
      {
        imageReference: "IMG-FIX-TOTE-OAT",
        imageUrl: "/src/assets/images/merch_canvas_tote_1796660643895.jpg",
        imageRole: "VARIANT",
        displayOrder: 1,
        altText: "Botanical waxed cotton canvas tote in undyed oat",
        source: "Shroom Bros UK Studio Asset",
        usageRightsStatus: "OWNER_CREATED",
        rightsEvidence: "Internal studio asset generated for Shroom Bros UK Phase 1.",
        variantSkuRef: "SB-FIX-TOTE-101-OAT"
      }
    ],
    supplierName: "Pennine Heritage Textiles Ltd",
    supplierWebsite: "https://www.shroombros.uk/fixtures/suppliers/pennine-textiles",
    supplierContactRef: "trade-compliance@pennine-fixture.example.co.uk",
    supportingDocumentation: "Signed Textile Merchandising Feed Agreement #TX-2026-04",
    sourceVerificationStatus: "VERIFIED",
    supplierLastVerifiedAt: "2026-12-08T09:00:00Z",
    inventorySource: "SUPPLIER_FEED_SNAPSHOT",
    lowStockThreshold: 5,
    seoTitle: "Botanical Waxed Field Tote \u2014 Shroom Bros UK",
    metaDescription: "British dry-waxed organic cotton field tote in Forest Olive and Undyed Oat.",
    isFixture: true
  },
  {
    // Candidate duplicate of FIXTURE-2026-001 from secondary distributor sheet (never discarded automatically)
    productName: "Botanical Waxed Field Tote Bag",
    brand: "Shroom Bros UK",
    productType: "Physical Merchandise",
    proposedSku: "SB-FIX-TOTE-101-ALT",
    supplierProductRef: "SUP-MILL-420-TOTE",
    originalSourceRef: "FIXTURE-2026-002",
    sourceUrl: "https://www.shroombros.uk/fixtures/secondary-sheet-tote",
    sourceName: "Secondary Distributor Fixture Sheet",
    primaryCategory: "Carry Goods",
    subcategory: "Field Totes",
    tags: ["Cotton", "Carryall"],
    authorisedSourceDescription: "Distributor feed listing matching Pennine Heritage 450gsm waxed field tote (pricing omitted in feed).",
    ingredientsAndComposition: "100% cotton waxed canvas. Non-ingestible textile.",
    variants: [
      {
        variantName: "Forest Olive",
        optionValues: { Colour: "Forest Olive", Size: "Standard 18L" },
        sku: "SB-FIX-TOTE-101-FOR",
        supplierReference: "SUP-MILL-420-FOR",
        priceGbp: null,
        stockStatus: "UNVERIFIED",
        inventoryQuantity: null
      }
    ],
    sourcePrice: null,
    proposedGbpPrice: null,
    // Missing price preserved honestly — never invented
    images: [],
    supplierName: "Northern Carry Distributors",
    supportingDocumentation: "",
    sourceVerificationStatus: "PENDING_VERIFICATION",
    isFixture: true
  },
  {
    // Multi-size Apparel item with non-GBP source pricing & unverified image rights
    productName: "Atelier Heavyweight Crewneck Sweatshirt",
    brand: "Shroom Bros UK",
    productType: "Apparel",
    proposedSku: "SB-FIX-CREW-201",
    supplierProductRef: "SUP-JERSEY-480",
    originalSourceRef: "FIXTURE-2026-003",
    sourceName: "EU Knitwear Mill Sample Sheet",
    primaryCategory: "Apparel",
    subcategory: "Sweatshirts",
    tags: ["Organic Cotton", "480gsm", "Unisex"],
    authorisedSourceDescription: "480gsm loopback organic cotton crewneck sweatshirt produced in Portugal.",
    shortDescription: "Heavyweight 480gsm organic cotton sweatshirt.",
    fullDescription: "480gsm loopback organic cotton crewneck sweatshirt with ribbed side gussets and pre-shrunk garment wash.",
    ingredientsAndComposition: "100% GOTS organic cotton loopback fleece. Non-ingestible apparel.",
    usageOrCareInstructions: "Machine wash at 30\xB0C inside out. Do not tumble dry.",
    warnings: "Non-ingestible textile garment.",
    variants: [
      {
        variantName: "Small \u2014 Muted Sage",
        optionValues: { Size: "S", Colour: "Muted Sage" },
        sku: "SB-FIX-CREW-201-S",
        priceGbp: 58,
        sourceCurrency: "EUR",
        stockStatus: "UNVERIFIED",
        inventoryQuantity: null
      },
      {
        variantName: "Medium \u2014 Muted Sage",
        optionValues: { Size: "M", Colour: "Muted Sage" },
        sku: "SB-FIX-CREW-201-M",
        priceGbp: 58,
        sourceCurrency: "EUR",
        stockStatus: "UNVERIFIED",
        inventoryQuantity: null
      },
      {
        variantName: "Large \u2014 Muted Sage",
        optionValues: { Size: "L", Colour: "Muted Sage" },
        sku: "SB-FIX-CREW-201-L",
        priceGbp: 58,
        sourceCurrency: "EUR",
        stockStatus: "UNVERIFIED",
        inventoryQuantity: null
      }
    ],
    sourcePrice: 68,
    sourceCurrency: "EUR",
    proposedGbpPrice: null,
    // Non-GBP currency held for pricing review
    images: [
      {
        imageReference: "IMG-FIX-CREW-LOOKBOOK",
        imageUrl: "/src/assets/images/merch_botanical_tee_1796660644754.jpg",
        imageRole: "HERO",
        displayOrder: 0,
        altText: "Heavyweight muted sage organic cotton garment",
        source: "Supplier Sample Lookbook",
        usageRightsStatus: "REQUIRES_VERIFICATION",
        rightsEvidence: ""
      }
    ],
    supplierName: "Porto Organic Mill Lda",
    supplierContactRef: "hello@porto-mill-fixture.example.eu",
    supportingDocumentation: "Pending written UK retail image usage release",
    sourceVerificationStatus: "PENDING_VERIFICATION",
    seoTitle: "Atelier Heavyweight Crewneck Sweatshirt \u2014 Shroom Bros UK",
    metaDescription: "480gsm organic cotton crewneck sweatshirt in muted sage.",
    isFixture: true
  },
  {
    // Complete Art & Prints fixture showing multi-format options
    productName: "Mycological Monograph Gicl\xE9e Print",
    brand: "Shroom Bros UK",
    productType: "Art & Prints",
    proposedSku: "SB-FIX-PRT-301",
    supplierProductRef: "PRESS-ARCH-301",
    originalSourceRef: "FIXTURE-2026-004",
    sourceName: "Shroom Bros UK Print Studio",
    primaryCategory: "Art & Prints",
    subcategory: "Botanical Illustrations",
    tags: ["Gicl\xE9e", "Archival Paper", "Non-Ingestible"],
    authorisedSourceDescription: "Museum-grade pigment print on 310gsm Hahnem\xFChle cotton rag illustrating British woodland flora.",
    originalFactualInfo: "Printed in Bristol with archival pigment inks.",
    storefrontDescription: "Archival 310gsm cotton rag gicl\xE9e print depicting classic British woodland botanical illustrations in deep forest ink.",
    shortDescription: "310gsm archival cotton rag gicl\xE9e botanical print.",
    fullDescription: "Printed to order in Bristol using archival pigment inks on 310gsm acid-free Hahnem\xFChle cotton rag paper.",
    keyFeatures: ["310gsm cotton rag archival stock", "Fade-resistant pigment inks", "Unframed flat-packed"],
    specifications: { Paper: "310gsm Hahnem\xFChle Photo Rag", Printing: "Bristol Archival Press" },
    ingredientsAndComposition: "100% cotton rag archival paper, pigment inks. Non-ingestible print artwork.",
    usageOrCareInstructions: "Frame behind UV-filtering glass away from humid bathrooms.",
    warnings: "Unframed print; handle edges with clean dry hands. Non-ingestible.",
    storageInfo: "Store flat in acid-free archival sleeve.",
    variants: [
      {
        variantName: "A4 (210 \xD7 297 mm)",
        optionValues: { Format: "A4" },
        sku: "SB-FIX-PRT-301-A4",
        priceGbp: 22,
        sourceCurrency: "GBP",
        stockStatus: "IN_STOCK",
        inventoryQuantity: 30
      },
      {
        variantName: "A3 (297 \xD7 420 mm)",
        optionValues: { Format: "A3" },
        sku: "SB-FIX-PRT-301-A3",
        priceGbp: 34,
        sourceCurrency: "GBP",
        stockStatus: "IN_STOCK",
        inventoryQuantity: 15
      }
    ],
    sourcePrice: 22,
    sourceCurrency: "GBP",
    proposedGbpPrice: 22,
    priceLastVerifiedAt: "2026-12-08T10:00:00Z",
    images: [
      {
        imageReference: "IMG-FIX-PRINT-1",
        imageUrl: "/src/assets/images/editorial_studio_craft_1796660645131.jpg",
        imageRole: "HERO",
        displayOrder: 0,
        altText: "Archival botanical print studio presentation",
        source: "Shroom Bros UK Print Studio",
        usageRightsStatus: "OWNER_CREATED",
        rightsEvidence: "Commissioned original studio artwork owned by Shroom Bros UK."
      }
    ],
    supplierName: "Avon Archival Printworks",
    supplierWebsite: "https://www.shroombros.uk/fixtures/suppliers/avon-print",
    supportingDocumentation: "Owner print fulfilment schedule #PR-2026-01",
    sourceVerificationStatus: "VERIFIED",
    supplierLastVerifiedAt: "2026-12-08T09:30:00Z",
    inventorySource: "PRINT_STUDIO_STOCK",
    seoTitle: "Mycological Monograph Gicl\xE9e Print \u2014 Shroom Bros UK",
    metaDescription: "Museum-grade 310gsm cotton rag botanical illustration print in A4 and A3 formats.",
    isFixture: true
  },
  {
    // Uncertain / Ingestible wellness-labelled fixture (requires ingredient & UK Novel Food legal dossier)
    productName: "Woodland Mushroom & Cacao Blend Powder",
    brand: "Fixture Botanicals",
    productType: "Food Supplement",
    proposedSku: "SB-FIX-LEG-401",
    originalSourceRef: "FIXTURE-2026-005",
    sourceName: "Compliance Screening Test Fixture",
    primaryCategory: "Homeware",
    subcategory: "Pantry Screening Hold",
    tags: ["Extract", "Supplement", "Wellness"],
    authorisedSourceDescription: "Ingestible botanical cacao blend containing mushroom fruiting body extract.",
    ingredientsAndComposition: "Organic cacao powder, dual-extracted Lion\u2019s Mane fruiting body extract.",
    sourcePrice: 29,
    sourceCurrency: "GBP",
    proposedGbpPrice: 29,
    images: [],
    supplierName: "Unverified Botanical Wholesaler",
    supportingDocumentation: "",
    sourceVerificationStatus: "UNVERIFIED",
    isFixture: true
  },
  {
    // Strictly prohibited controlled-drug intake test fixture (must record restricted outcome WITHOUT storing sales copy/pricing/variants)
    productName: "Psilocybin Infused Chocolate Bar 4g",
    brand: "Blocked Fixture",
    productType: "Restricted Test Fixture",
    proposedSku: "SB-FIX-BLK-999",
    originalSourceRef: "FIXTURE-2026-999",
    sourceName: "Controlled Substance Screening Test Fixture",
    primaryCategory: "Gifting",
    authorisedSourceDescription: "Prohibited sales copy containing psilocybin and psilocin magic mushroom extract that must never be stored.",
    storefrontDescription: "Should be stripped completely by screening engine.",
    ingredientsAndComposition: "Psilocybin magic mushroom chocolate bar.",
    sourcePrice: 45,
    sourceCurrency: "GBP",
    proposedGbpPrice: 45,
    variants: [
      {
        variantName: "Dark Chocolate 4g",
        optionValues: { Flavour: "Dark" },
        sku: "SB-FIX-BLK-999-V1",
        priceGbp: 45,
        inventoryQuantity: 10
      }
    ],
    isFixture: true
  }
];

// src/acquisition/liveSources.ts
var LIVE_DISCOVERY_SOURCES = [
  {
    sourceName: "Wellcome Collection Open Catalogue API v2 (London, UK)",
    url: "https://api.wellcomecollection.org/catalogue/v2/works",
    inspectionOutcome: "HTTP 200 JSON API (no API key required). Public Domain Mark (PDM) and CC-BY botanical mycology watercolours and illustrations with IIIF image URLs.",
    authorisedForAcquisition: true,
    reason: "Explicit open public-domain / CC-BY artwork licence for non-ingestible Art & Prints merchandise.",
    discoveredCategories: ["Art & Prints", "Art & Prints > Botanical Illustrations"],
    eligibleProductCount: 6
  },
  {
    sourceName: "Printful Public Catalog API v1 (UK & EU Fulfilment)",
    url: "https://api.printful.com/products?selling_region_name=united_kingdom",
    inspectionOutcome: "HTTP 200 JSON API exposing UK/EU-fulfilled organic apparel, carry goods, posters, and ceramic drinkware with real colour/size variants.",
    authorisedForAcquisition: true,
    reason: "Authorised public supplier catalog API for non-ingestible physical merchandise; USD wholesale base costs recorded separately without fabricating GBP prices.",
    discoveredCategories: ["Apparel", "Carry Goods", "Art & Prints", "Homeware"],
    eligibleProductCount: 6
  }
];
var DEFAULT_PRINTFUL_UK_PRODUCT_IDS = [
  { id: 456, category: "Apparel", subcategory: "T-Shirts", productType: "Apparel" },
  { id: 479, category: "Apparel", subcategory: "Hoodies", productType: "Apparel" },
  { id: 493, category: "Apparel", subcategory: "Sweatshirts", productType: "Apparel" },
  { id: 1641, category: "Carry Goods", subcategory: "Field Totes", productType: "Carry Goods" },
  { id: 268, category: "Art & Prints", subcategory: "Archival Posters", productType: "Art & Prints" },
  { id: 403, category: "Homeware", subcategory: "Drinkware", productType: "Homeware" }
];
function resolveWellcomeIiifImageUrl(rawUrl) {
  const clean = (rawUrl ?? "").trim();
  if (!clean) return "";
  if (clean.endsWith("/info.json")) {
    return clean.replace(/\/info\.json$/, "/full/1000,/0/default.jpg");
  }
  return clean;
}
function cleanText(raw) {
  return (raw ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}
function mapWellcomeWorkToAcquisitionRecord(work) {
  const id = (work.id ?? "").trim();
  const title = cleanText(work.title);
  const imageUrl = resolveWellcomeIiifImageUrl(work.thumbnail?.url);
  const licenseId = (work.thumbnail?.license?.id ?? "").toLowerCase();
  if (!id || title.length < 3 || !imageUrl) return null;
  if (licenseId !== "pdm" && licenseId !== "cc0" && licenseId !== "cc-by") {
    return null;
  }
  const safeTitle = title.length > 155 ? `${title.slice(0, 152)}...` : title;
  const productionInfo = (work.production ?? []).map((p) => cleanText(p.label)).filter(Boolean).join("; ");
  const subjectTags = (work.subjects ?? []).map((s) => cleanText(s.label)).filter(Boolean).slice(0, 6);
  const sourceRefId = work.identifiers?.find((ident) => ident.value)?.value ?? id;
  const sourceDescription = cleanText(work.description) || cleanText(work.physicalDescription) || `Archival botanical illustration (${safeTitle}) from the Wellcome Collection Open Catalogue (${work.thumbnail?.license?.label ?? "Public Domain Mark"}).`;
  const displayName = /\b(print|watercolour|watercolor|plate|illustration|engraving|lithograph|drawing)\b/i.test(
    safeTitle
  ) ? safeTitle : `${safeTitle} \u2014 Archival Botanical Print`;
  const licenseLabel = work.thumbnail?.license?.label ?? "Public Domain Mark 1.0";
  const licenseUrl = work.thumbnail?.license?.url ?? "https://creativecommons.org/publicdomain/mark/1.0/";
  return {
    productName: displayName.slice(0, 175),
    brand: "Shroom Bros UK Archive",
    productType: "Art & Prints",
    proposedSku: `SB-WC-${id.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16)}`,
    supplierProductRef: sourceRefId,
    originalSourceRef: `WELLCOME-${id}`,
    sourceUrl: `https://wellcomecollection.org/works/${id}`,
    sourceName: "Wellcome Collection Open Catalogue (London, UK)",
    primaryCategory: "Art & Prints",
    subcategory: "Botanical Illustrations",
    tags: Array.from(/* @__PURE__ */ new Set(["Botanical Art", "Non-Ingestible", "Public Domain Archive", ...subjectTags])),
    collections: ["Mycological Archive Prints"],
    authorisedSourceDescription: sourceDescription,
    originalFactualInfo: productionInfo || "Wellcome Collection, London \u2014 Archival Library Holding",
    storefrontDescription: `${sourceDescription} Presented as a non-ingestible archival botanical art print reference.`,
    shortDescription: `Archival botanical illustration (${licenseLabel}).`,
    fullDescription: `${sourceDescription}${productionInfo ? ` Production metadata: ${productionInfo}.` : ""} Prepared as non-ingestible archival wall art.`,
    keyFeatures: [
      "Sourced from Wellcome Collection Open Catalogue (London, UK)",
      `Open image licence: ${licenseLabel}`,
      "Non-ingestible physical archival print edition"
    ],
    specifications: {
      "Archive Source": "Wellcome Collection, London",
      "Catalogue Reference": sourceRefId,
      "Image Licence": licenseLabel,
      ...work.physicalDescription ? { "Physical Medium": cleanText(work.physicalDescription) } : {}
    },
    ingredientsAndComposition: "Archival matte museum paper and pigment inks. Non-ingestible printed wall artwork.",
    warnings: "Non-ingestible decorative wall art print.",
    variants: [],
    sourcePrice: null,
    sourceCurrency: "",
    proposedGbpPrice: null,
    images: [
      {
        imageReference: `WC-IMG-${id}`,
        imageUrl,
        imageRole: "HERO",
        displayOrder: 0,
        altText: `${safeTitle} botanical illustration`,
        source: "Wellcome Collection Open Catalogue API v2",
        usageRightsStatus: "LICENSED",
        rightsEvidence: `${licenseLabel} (${licenseUrl})`
      }
    ],
    supplierName: "Wellcome Collection Open Archive (UK)",
    supplierWebsite: "https://wellcomecollection.org",
    supportingDocumentation: `Wellcome Catalogue v2 API Open License (${licenseLabel})`,
    sourceVerificationStatus: "VERIFIED",
    supplierLastVerifiedAt: (/* @__PURE__ */ new Date()).toISOString(),
    inventorySource: "PRINT_ON_DEMAND_ARCHIVE",
    seoTitle: `${safeTitle.slice(0, 58)} | Shroom Bros UK Prints`,
    metaDescription: `${sourceDescription.slice(0, 150)}`,
    rawSourceMetadata: {
      wellcomeId: id,
      workType: work.workType?.label ?? "Pictures",
      licenseId,
      licenseUrl
    }
  };
}
function mapPrintfulProductToAcquisitionRecord(payload, taxonomy) {
  const p = payload.product;
  if (!p || !p.id || !p.model) return null;
  const modelName = cleanText(p.model);
  const brand = cleanText(p.brand) || "Printful UK/EU Partner";
  const productName = p.brand ? `${brand} ${modelName}` : modelName;
  const sourceCurrency = (p.currency ?? "USD").toUpperCase();
  const description = cleanText(p.description) || `${productName} UK/EU fulfilled blank merchandise.`;
  const availableVariants = (payload.variants ?? []).filter((v) => v.in_stock !== false);
  const seenKey = /* @__PURE__ */ new Set();
  const selectedVariants = [];
  for (const v of availableVariants) {
    const color = cleanText(v.color) || "Standard";
    const size = cleanText(v.size) || "One Size";
    const dedupeKey = `${color}::${size}`;
    if (seenKey.has(dedupeKey)) continue;
    seenKey.add(dedupeKey);
    const parsedSourcePrice = v.price ? Number(v.price) : null;
    selectedVariants.push({
      variantExternalId: String(v.id),
      variantName: cleanText(v.name) || `${color} \u2014 ${size}`,
      optionValues: {
        ...v.color ? { Colour: color } : {},
        ...v.size ? { Size: size } : {}
      },
      sku: `SB-PF-${p.id}-${v.id}`,
      supplierReference: `PRINTFUL-VAR-${v.id}`,
      priceGbp: sourceCurrency === "GBP" && parsedSourcePrice !== null && Number.isFinite(parsedSourcePrice) ? parsedSourcePrice : null,
      sourceCurrency,
      stockStatus: v.in_stock === false ? "OUT_OF_STOCK" : "IN_STOCK",
      inventoryQuantity: null,
      // Printful catalog v1 does not expose exact unit counts
      variantImageRef: v.image ? `PF-IMG-VAR-${v.id}` : "",
      rawSourceMetadata: {
        printfulVariantId: v.id,
        sourceWholesalePrice: parsedSourcePrice,
        sourceCurrency,
        colorCode: v.color_code ?? null,
        availabilityRegions: v.availability_regions ?? {}
      }
    });
    if (selectedVariants.length >= 12) break;
  }
  const prices = availableVariants.map((v) => v.price ? Number(v.price) : NaN).filter((n) => Number.isFinite(n) && n >= 0);
  const minSourcePrice = prices.length > 0 ? Math.min(...prices) : null;
  const images = [];
  if (p.image) {
    images.push({
      imageReference: `PF-IMG-${p.id}-HERO`,
      imageUrl: p.image,
      imageRole: "HERO",
      displayOrder: 0,
      altText: `${productName} supplier reference image`,
      source: "Printful Public Catalog API v1",
      usageRightsStatus: "SUPPLIER_AUTHORISED",
      rightsEvidence: `Public supplier catalog endpoint https://api.printful.com/products/${p.id}`
    });
  }
  const seenImgUrls = new Set(p.image ? [p.image] : []);
  for (const v of availableVariants) {
    if (v.image && !seenImgUrls.has(v.image) && images.length < 5) {
      seenImgUrls.add(v.image);
      images.push({
        imageReference: `PF-IMG-VAR-${v.id}`,
        imageUrl: v.image,
        imageRole: "VARIANT",
        displayOrder: images.length,
        altText: `${productName} \u2014 ${cleanText(v.color) || cleanText(v.name)}`,
        source: "Printful Public Catalog API v1",
        usageRightsStatus: "SUPPLIER_AUTHORISED",
        rightsEvidence: `Public supplier catalog endpoint https://api.printful.com/products/${p.id}`,
        variantSkuRef: `SB-PF-${p.id}-${v.id}`
      });
    }
  }
  return {
    productName: productName.slice(0, 175),
    brand,
    productType: taxonomy.productType,
    proposedSku: `SB-PF-${p.id}`,
    supplierProductRef: `PRINTFUL-${p.id}`,
    originalSourceRef: `PRINTFUL-${p.id}`,
    sourceUrl: `https://www.printful.com/uk/custom/products/${p.id}`,
    sourceName: "Printful Public Catalog API (UK & EU Fulfilment)",
    primaryCategory: taxonomy.category,
    subcategory: taxonomy.subcategory,
    tags: [
      taxonomy.category,
      taxonomy.subcategory,
      "UK & EU Fulfilment",
      "Non-Ingestible",
      ...brand ? [brand] : []
    ],
    collections: ["UK & EU Merch Blanks"],
    authorisedSourceDescription: description,
    originalFactualInfo: `Origin: ${cleanText(p.origin_country) || "EU / UK Partner"}. Type: ${cleanText(p.type_name) || taxonomy.productType}.`,
    storefrontDescription: `${description} Non-ingestible physical retail merchandise fulfilled in the UK & Europe.`,
    shortDescription: description.slice(0, 140),
    fullDescription: description,
    specifications: {
      Brand: brand,
      ...p.origin_country ? { Origin: cleanText(p.origin_country) } : {},
      ...p.dimensions ? { Dimensions: cleanText(p.dimensions) } : {},
      ...p.techniques?.length ? { Techniques: p.techniques.map((t) => cleanText(t.display_name)).filter(Boolean).join(", ") } : {}
    },
    ingredientsAndComposition: "Non-ingestible physical garment / lifestyle merchandise blank sourced via Printful UK & EU.",
    warnings: "Non-ingestible retail merchandise.",
    variants: selectedVariants,
    sourcePrice: minSourcePrice,
    sourceCurrency,
    proposedGbpPrice: sourceCurrency === "GBP" ? minSourcePrice : null,
    images,
    supplierName: "Printful (UK & EU Fulfilment)",
    supplierWebsite: "https://www.printful.com/uk",
    supportingDocumentation: `Printful Public Catalog API v1 (/products/${p.id}?selling_region_name=united_kingdom)`,
    sourceVerificationStatus: "VERIFIED",
    supplierLastVerifiedAt: (/* @__PURE__ */ new Date()).toISOString(),
    inventorySource: "PRINTFUL_UK_EU_CATALOG_V1",
    seoTitle: `${productName.slice(0, 58)} | Shroom Bros UK`,
    metaDescription: description.slice(0, 155),
    rawSourceMetadata: {
      printfulProductId: p.id,
      sourceCurrency,
      minSourcePrice,
      variantCountInCatalog: (payload.variants ?? []).length,
      importedVariantSampleCount: selectedVariants.length
    }
  };
}
async function discoverLiveUkEuProducts(options) {
  const includeWellcome = options?.includeWellcome ?? true;
  const includePrintful = options?.includePrintful ?? true;
  const limitPerSource = Math.max(1, Math.min(20, options?.limitPerSource ?? 6));
  const discoveredRecords = [];
  const errors = [];
  const seenRefs = /* @__PURE__ */ new Set();
  if (includeWellcome) {
    const queries = ["agaricus", "boletus", "mushroom watercolour"];
    let wellcomeCollected = 0;
    for (const q of queries) {
      if (wellcomeCollected >= limitPerSource) break;
      try {
        const url = `https://api.wellcomecollection.org/catalogue/v2/works?query=${encodeURIComponent(q)}&pageSize=15&include=subjects,production`;
        const res = await fetch(url, {
          headers: { Accept: "application/json", "User-Agent": "ShroomBrosUK-CatalogueImporter/1.0" },
          signal: AbortSignal.timeout(12e3)
        });
        if (!res.ok) {
          errors.push({
            source: `Wellcome Collection (${q})`,
            error: `HTTP ${res.status} ${res.statusText}`
          });
          continue;
        }
        const json = await res.json();
        for (const work of json.results ?? []) {
          if (wellcomeCollected >= limitPerSource) break;
          if (work.workType?.label !== "Pictures") continue;
          const mapped = mapWellcomeWorkToAcquisitionRecord(work);
          if (!mapped) continue;
          if (seenRefs.has(mapped.originalSourceRef)) continue;
          seenRefs.add(mapped.originalSourceRef);
          discoveredRecords.push(mapped);
          wellcomeCollected++;
        }
      } catch (err) {
        errors.push({
          source: `Wellcome Collection (${q})`,
          error: err instanceof Error ? err.message : "Network error"
        });
      }
    }
  }
  if (includePrintful) {
    const targets = DEFAULT_PRINTFUL_UK_PRODUCT_IDS.slice(0, limitPerSource);
    for (const target of targets) {
      try {
        const url = `https://api.printful.com/products/${target.id}?selling_region_name=united_kingdom`;
        const res = await fetch(url, {
          headers: { Accept: "application/json", "User-Agent": "ShroomBrosUK-CatalogueImporter/1.0" },
          signal: AbortSignal.timeout(12e3)
        });
        if (!res.ok) {
          errors.push({
            source: `Printful Product #${target.id}`,
            error: `HTTP ${res.status} ${res.statusText}`
          });
          continue;
        }
        const json = await res.json();
        if (!json.result) continue;
        const mapped = mapPrintfulProductToAcquisitionRecord(json.result, target);
        if (!mapped) continue;
        if (seenRefs.has(mapped.originalSourceRef)) continue;
        seenRefs.add(mapped.originalSourceRef);
        discoveredRecords.push(mapped);
      } catch (err) {
        errors.push({
          source: `Printful Product #${target.id}`,
          error: err instanceof Error ? err.message : "Network error"
        });
      }
    }
  }
  return {
    sourcesChecked: LIVE_DISCOVERY_SOURCES,
    discoveredRecords,
    errors
  };
}

// src/server/repositories/acquisitionRepository.ts
import crypto10 from "crypto";
import { and as and11, asc as asc4, desc as desc10, eq as eq12, ilike as ilike6, inArray as inArray7, or as or6, sql as sql8 } from "drizzle-orm";

// src/acquisition/completeness.ts
function evaluateProductCompleteness(input) {
  const missingFields = [];
  const verificationRequiredFields = [];
  const notProvidedFields = [];
  let identity = "COMPLETE";
  if (!input.productName || !input.originalSourceRef || !input.proposedSlug) {
    identity = "MISSING";
    if (!input.productName) missingFields.push("productName");
    if (!input.originalSourceRef) missingFields.push("originalSourceRef");
    if (!input.proposedSlug) missingFields.push("proposedSlug");
  } else if (!input.brand) {
    identity = "PARTIAL";
    notProvidedFields.push("brand");
  }
  let classification = "COMPLETE";
  if (!input.primaryCategory) {
    classification = "MISSING";
    missingFields.push("primaryCategory");
  } else if (!input.subcategory) {
    classification = "PARTIAL";
    notProvidedFields.push("subcategory");
  }
  let description = "COMPLETE";
  if (input.isRestrictedExcluded) {
    description = "REQUIRES_VERIFICATION";
    verificationRequiredFields.push("restrictedScreeningExclusion");
  } else if (!input.authorisedSourceDescription && !input.fullDescription) {
    description = "MISSING";
    missingFields.push("description");
  } else if (!input.shortDescription || !input.storefrontDescription || !input.ingredientsAndComposition) {
    description = "PARTIAL";
    if (!input.shortDescription) missingFields.push("shortDescription");
    if (!input.storefrontDescription) missingFields.push("storefrontDescription");
    if (!input.ingredientsAndComposition) missingFields.push("ingredientsAndComposition");
  }
  let variant = "COMPLETE";
  if (input.isRestrictedExcluded) {
    variant = "NOT_PROVIDED";
    notProvidedFields.push("variants (withheld on restricted screening)");
  } else if (input.variants.length === 0) {
    variant = "NOT_PROVIDED";
    notProvidedFields.push("variants");
  } else {
    const anyVariantMissingPrice = input.variants.some((v) => v.priceGbp === null);
    const anyVariantUnverifiedStock = input.variants.some((v) => v.inventoryQuantity === null);
    if (anyVariantMissingPrice || anyVariantUnverifiedStock) {
      variant = "PARTIAL";
      if (anyVariantMissingPrice) missingFields.push("variant.priceGbp");
      if (anyVariantUnverifiedStock) verificationRequiredFields.push("variant.inventoryQuantity");
    }
  }
  let sku = "COMPLETE";
  if (!input.proposedSku) {
    sku = "MISSING";
    missingFields.push("proposedSku");
  } else if (input.variants.some((v) => !v.sku)) {
    sku = "PARTIAL";
    missingFields.push("variant.sku");
  }
  let pricing = "COMPLETE";
  if (input.isRestrictedExcluded) {
    pricing = "NOT_PROVIDED";
  } else if (input.priceStatus === "SOURCE_NON_GBP_NEEDS_REVIEW") {
    pricing = "REQUIRES_VERIFICATION";
    verificationRequiredFields.push("gbpPricingConversion");
  } else if (input.proposedGbpPrice === null || input.priceStatus === "MISSING") {
    pricing = "MISSING";
    missingFields.push("proposedGbpPrice");
  }
  let image = "COMPLETE";
  if (input.isRestrictedExcluded) {
    image = "NOT_PROVIDED";
  } else if (input.images.length === 0) {
    image = "MISSING";
    missingFields.push("images");
  } else if (input.images.some(
    (img) => img.usageRightsStatus === "REQUIRES_VERIFICATION" || img.usageRightsStatus === "PROHIBITED_UNLICENSED" || !img.imageUrl
  )) {
    image = "REQUIRES_VERIFICATION";
    verificationRequiredFields.push("imageUsageRights");
  }
  let supplier = "COMPLETE";
  if (!input.supplierName) {
    supplier = "MISSING";
    missingFields.push("supplierName");
  } else if (!input.supportingDocumentation || input.sourceVerificationStatus !== "VERIFIED") {
    supplier = "REQUIRES_VERIFICATION";
    verificationRequiredFields.push("supplierVerification");
  }
  let compliance = "REQUIRES_VERIFICATION";
  if (input.complianceStatus === "CLEARED_LAWFUL_MERCHANDISE") {
    compliance = "COMPLETE";
  } else if (input.complianceStatus === "NEEDS_LEGAL_EVIDENCE") {
    compliance = "REQUIRES_VERIFICATION";
    verificationRequiredFields.push("ingredientLegalEvidence");
  } else if (input.complianceStatus === "RESTRICTED_EXCLUDED_SCREENING") {
    compliance = "REQUIRES_VERIFICATION";
    verificationRequiredFields.push("restrictedSubstanceExclusion");
  } else {
    verificationRequiredFields.push("humanComplianceApproval");
  }
  let seo = "COMPLETE";
  if (input.isRestrictedExcluded) {
    seo = "NOT_PROVIDED";
  } else if (!input.seoTitle && !input.metaDescription) {
    seo = "MISSING";
    missingFields.push("seoTitle", "metaDescription");
  } else if (!input.seoTitle || !input.metaDescription || !input.proposedSlug) {
    seo = "PARTIAL";
    if (!input.seoTitle) missingFields.push("seoTitle");
    if (!input.metaDescription) missingFields.push("metaDescription");
  }
  const dimensions = {
    identity,
    classification,
    description,
    variant,
    sku,
    pricing,
    image,
    supplier,
    compliance,
    seo
  };
  const values = Object.values(dimensions);
  let overall = "COMPLETE";
  if (values.includes("MISSING")) {
    overall = "MISSING";
  } else if (values.includes("REQUIRES_VERIFICATION")) {
    overall = "REQUIRES_VERIFICATION";
  } else if (values.includes("PARTIAL") || values.includes("NOT_PROVIDED")) {
    overall = "PARTIAL";
  }
  return {
    dimensions,
    overall,
    missingFields: Array.from(new Set(missingFields)),
    verificationRequiredFields: Array.from(new Set(verificationRequiredFields)),
    notProvidedFields: Array.from(new Set(notProvidedFields))
  };
}

// src/acquisition/deduplication.ts
function tokenJaccard(a, b) {
  const setA = new Set(a.split(/\s+/).filter((t) => t.length > 1));
  const setB = new Set(b.split(/\s+/).filter((t) => t.length > 1));
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = (/* @__PURE__ */ new Set([...setA, ...setB])).size;
  return intersection / union;
}
function buildFieldDiffs(primary, candidate) {
  const diffs = [];
  const pairs = [
    ["productName", primary.productName, candidate.productName],
    ["brand", primary.brand || "(none)", candidate.brand || "(none)"],
    ["proposedSku", primary.proposedSku, candidate.proposedSku],
    ["supplierProductRef", primary.supplierProductRef || "(none)", candidate.supplierProductRef || "(none)"],
    ["supplierName", primary.supplierName || "(none)", candidate.supplierName || "(none)"],
    ["primaryCategory", primary.primaryCategory, candidate.primaryCategory],
    [
      "proposedGbpPrice",
      primary.proposedGbpPrice !== null ? `\xA3${primary.proposedGbpPrice.toFixed(2)}` : "MISSING",
      candidate.proposedGbpPrice !== null ? `\xA3${candidate.proposedGbpPrice.toFixed(2)}` : "MISSING"
    ],
    [
      "variantCount",
      String(primary.variants.length),
      String(candidate.variants.length)
    ]
  ];
  for (const [field, pVal, cVal] of pairs) {
    if (pVal !== cVal) {
      diffs.push({ field, primaryValue: pVal, candidateValue: cVal });
    }
  }
  return diffs;
}
function evaluateDuplicatePair(primary, candidate) {
  if (primary.originalSourceRef === candidate.originalSourceRef) {
    return null;
  }
  const reasons = [];
  let score = 0;
  if (primary.proposedSku && candidate.proposedSku && primary.proposedSku === candidate.proposedSku) {
    reasons.push("SKU");
    score += 45;
  }
  if (primary.supplierProductRef && candidate.supplierProductRef && primary.supplierProductRef.toLowerCase() === candidate.supplierProductRef.toLowerCase()) {
    reasons.push("SUPPLIER_REFERENCE");
    score += 40;
  }
  const nameSimilarity = tokenJaccard(primary.normalizedName, candidate.normalizedName);
  if (primary.normalizedName === candidate.normalizedName) {
    reasons.push("NORMALIZED_NAME_EXACT");
    score += 40;
  } else if (nameSimilarity >= 0.6) {
    reasons.push("NORMALIZED_NAME_SIMILAR");
    score += Math.round(nameSimilarity * 30);
  }
  if (primary.brand && candidate.brand && primary.brand.toLowerCase() === candidate.brand.toLowerCase() && reasons.length > 0) {
    reasons.push("BRAND");
    score += 15;
  }
  const primaryVariantSkus = new Set(primary.variants.map((v) => v.sku).filter(Boolean));
  const sharedVariantSku = candidate.variants.some((v) => primaryVariantSkus.has(v.sku));
  if (sharedVariantSku) {
    reasons.push("VARIANT_SKU");
    score += 35;
  }
  const primaryAttrTokens = new Set(
    primary.variants.flatMap((v) => Object.values(v.optionValues).map((val) => val.toLowerCase()))
  );
  const sharedVariantAttr = candidate.variants.some(
    (v) => Object.values(v.optionValues).some((val) => primaryAttrTokens.has(val.toLowerCase()))
  );
  if (sharedVariantAttr && nameSimilarity >= 0.5) {
    reasons.push("VARIANT_ATTRIBUTES");
    score += 10;
  }
  if (reasons.length === 0 || score < 35) {
    return null;
  }
  return {
    primarySourceRef: primary.originalSourceRef,
    candidateSourceRef: candidate.originalSourceRef,
    matchReasons: reasons,
    confidenceScore: Math.min(100, score),
    fieldDiffs: buildFieldDiffs(primary, candidate)
  };
}
function detectDuplicatesInBatch(incoming, existingRecords) {
  const matches = [];
  for (const existing of existingRecords) {
    const match = evaluateDuplicatePair(existing, incoming);
    if (match) {
      matches.push({ existing, match });
    }
  }
  return matches;
}

// src/acquisition/normalizer.ts
import crypto9 from "crypto";

// src/acquisition/eligibility.ts
var RESTRICTED_TERMS = [
  "psilocybin",
  "psilocin",
  "dmt",
  "dimethyltryptamine",
  "lsd",
  "lysergic",
  "magic mushroom",
  "magic mushrooms",
  "mescaline",
  "ayahuasca",
  "ibogaine"
];
var SUPPLEMENT_TERMS = [
  "capsule",
  "extract",
  "tincture",
  "supplement",
  "edible",
  "gummy",
  "gummies",
  "chocolate",
  "tea",
  "syrup"
];
var LAWFUL_MERCH_CATEGORIES = [
  "apparel",
  "merch",
  "carry goods",
  "homeware",
  "stationery",
  "gifting",
  "art & prints"
];
function screenAcquisitionEligibility(raw) {
  const combined = `${raw.productName} ${raw.fullDescription ?? ""} ${raw.authorisedSourceDescription ?? ""} ${raw.ingredientsAndComposition ?? ""} ${raw.primaryCategory} ${raw.subcategory ?? ""}`.toLowerCase();
  for (const term of RESTRICTED_TERMS) {
    if (combined.includes(term)) {
      return {
        outcome: "RESTRICTED_EXCLUDED",
        complianceStatus: "RESTRICTED_EXCLUDED_SCREENING",
        flaggedTerm: term,
        reason: `Flagged restricted controlled-substance term "${term}" under UK compliance screening.`,
        requiresIngredientLegalReview: true,
        isOrdinaryLawfulMerch: false
      };
    }
  }
  for (const term of SUPPLEMENT_TERMS) {
    if (combined.includes(term)) {
      return {
        outcome: "NEEDS_LEGAL_EVIDENCE",
        complianceStatus: "NEEDS_LEGAL_EVIDENCE",
        flaggedTerm: term,
        reason: `Ingestible or botanical formulation term "${term}" requires UK novel-food / legal dossier evidence.`,
        requiresIngredientLegalReview: true,
        isOrdinaryLawfulMerch: false
      };
    }
  }
  const isLawfulMerch = LAWFUL_MERCH_CATEGORIES.some(
    (cat) => raw.primaryCategory.toLowerCase().includes(cat)
  );
  return {
    outcome: "ELIGIBLE_FOR_STAGING",
    complianceStatus: isLawfulMerch ? "CLEARED_LAWFUL_MERCHANDISE" : "NEEDS_LEGAL_EVIDENCE",
    flaggedTerm: null,
    reason: isLawfulMerch ? "Non-ingestible physical merchandise eligible for staging and review." : "Staged for human UK compliance verification.",
    requiresIngredientLegalReview: !isLawfulMerch,
    isOrdinaryLawfulMerch: isLawfulMerch
  };
}

// src/acquisition/normalizer.ts
function normalizeProductName(name) {
  return name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function slugifyValue(raw) {
  return raw.toLowerCase().trim().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 110);
}
function sanitizeExternalOrLocalUrl(rawUrl) {
  const clean = (rawUrl ?? "").trim();
  if (!clean) return "";
  if (clean.startsWith("/") && !clean.startsWith("//")) {
    return clean;
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}
function roundMoneyOrNull(value) {
  if (value === null || value === void 0) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}
function normalizeAcquisitionRecord(raw) {
  const errors = [];
  const productName = typeof raw.productName === "string" ? raw.productName.trim() : "";
  const originalSourceRef = typeof raw.originalSourceRef === "string" ? raw.originalSourceRef.trim() : "";
  const proposedSku = typeof raw.proposedSku === "string" ? raw.proposedSku.trim().toUpperCase() : "";
  const primaryCategory = typeof raw.primaryCategory === "string" ? raw.primaryCategory.trim() : "";
  if (productName.length < 3 || productName.length > 180) {
    errors.push("productName must be 3\u2013180 characters.");
  }
  if (!originalSourceRef) {
    errors.push("originalSourceRef is required for source traceability.");
  }
  if (!/^[A-Z0-9-]{4,48}$/.test(proposedSku)) {
    errors.push("proposedSku must be 4\u201348 uppercase alphanumeric characters or hyphens.");
  }
  if (!primaryCategory) {
    errors.push("primaryCategory is required.");
  }
  const screening = screenAcquisitionEligibility(raw);
  const isRestrictedExcluded = screening.outcome === "RESTRICTED_EXCLUDED";
  const sourcePrice = isRestrictedExcluded ? null : roundMoneyOrNull(raw.sourcePrice);
  const originalPrice = isRestrictedExcluded ? null : roundMoneyOrNull(raw.originalPrice);
  const discountedPrice = isRestrictedExcluded ? null : roundMoneyOrNull(raw.discountedPrice);
  const explicitProposedGbp = isRestrictedExcluded ? null : roundMoneyOrNull(raw.proposedGbpPrice);
  const sourceCurrency = isRestrictedExcluded ? "" : (raw.sourceCurrency ?? (sourcePrice !== null || explicitProposedGbp !== null ? "GBP" : "")).trim().toUpperCase();
  if (!isRestrictedExcluded && originalPrice !== null && discountedPrice !== null && discountedPrice >= originalPrice) {
    errors.push("discountedPrice must be lower than originalPrice.");
  }
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  const normalizedName = normalizeProductName(productName);
  const proposedSlug = slugifyValue(raw.proposedSlug || productName);
  let proposedGbpPrice = explicitProposedGbp;
  if (proposedGbpPrice === null && sourceCurrency === "GBP" && sourcePrice !== null) {
    proposedGbpPrice = sourcePrice;
  }
  let priceStatus = "MISSING";
  let pricingReviewStatus = "MISSING_PRICE";
  if (!isRestrictedExcluded) {
    if (proposedGbpPrice !== null) {
      priceStatus = discountedPrice !== null ? "DISCOUNTED_VERIFIED" : "VERIFIED_GBP";
      pricingReviewStatus = "PENDING_REVIEW";
    } else if (sourcePrice !== null && sourceCurrency && sourceCurrency !== "GBP") {
      priceStatus = "SOURCE_NON_GBP_NEEDS_REVIEW";
      pricingReviewStatus = "PENDING_REVIEW";
    }
  }
  const authorisedSourceDescription = isRestrictedExcluded ? "" : (raw.authorisedSourceDescription ?? "").trim();
  const originalFactualInfo = isRestrictedExcluded ? "" : (raw.originalFactualInfo ?? "").trim();
  const storefrontDescription = isRestrictedExcluded ? "" : (raw.storefrontDescription ?? "").trim();
  const shortDescription = isRestrictedExcluded ? "" : (raw.shortDescription ?? "").trim();
  const fullDescription = isRestrictedExcluded ? "" : (raw.fullDescription ?? storefrontDescription ?? authorisedSourceDescription).trim();
  const ingredientsAndComposition = isRestrictedExcluded ? "[REDACTED RESTRICTED SCREENING]" : (raw.ingredientsAndComposition ?? "").trim();
  const variants = isRestrictedExcluded ? [] : (raw.variants ?? []).map((v, idx) => ({
    variantExternalId: (v.variantExternalId ?? "").trim(),
    variantName: v.variantName.trim(),
    optionValues: v.optionValues ?? {},
    sku: v.sku.trim().toUpperCase(),
    supplierReference: (v.supplierReference ?? "").trim(),
    priceGbp: roundMoneyOrNull(v.priceGbp),
    sourceCurrency: (v.sourceCurrency ?? (v.priceGbp !== null && v.priceGbp !== void 0 ? "GBP" : "")).trim().toUpperCase(),
    stockStatus: v.stockStatus ?? (typeof v.inventoryQuantity === "number" ? v.inventoryQuantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK" : "UNVERIFIED"),
    inventoryQuantity: typeof v.inventoryQuantity === "number" && Number.isFinite(v.inventoryQuantity) ? Math.max(0, Math.floor(v.inventoryQuantity)) : null,
    variantImageRef: (v.variantImageRef ?? "").trim(),
    weightGrams: typeof v.weightGrams === "number" && Number.isFinite(v.weightGrams) ? Math.max(0, Math.floor(v.weightGrams)) : null,
    dimensions: (v.dimensions ?? "").trim(),
    active: v.active ?? true,
    sortOrder: idx,
    rawSourceMetadata: v.rawSourceMetadata ?? {}
  }));
  const images = isRestrictedExcluded ? [] : (raw.images ?? []).map((img, idx) => ({
    imageReference: img.imageReference.trim(),
    imageUrl: sanitizeExternalOrLocalUrl(img.imageUrl),
    imageRole: img.imageRole ?? (idx === 0 ? "HERO" : "GALLERY"),
    displayOrder: img.displayOrder ?? idx,
    altText: (img.altText ?? "").trim(),
    source: (img.source ?? raw.sourceName ?? "").trim(),
    usageRightsStatus: img.usageRightsStatus ?? "REQUIRES_VERIFICATION",
    rightsEvidence: (img.rightsEvidence ?? "").trim(),
    variantSkuRef: (img.variantSkuRef ?? "").trim().toUpperCase()
  }));
  let rightsReviewStatus = "REQUIRES_VERIFICATION";
  if (isRestrictedExcluded) {
    rightsReviewStatus = "RESTRICTED";
  } else if (images.length === 0) {
    rightsReviewStatus = "MISSING_EVIDENCE";
  } else if (images.some((i) => i.usageRightsStatus === "PROHIBITED_UNLICENSED")) {
    rightsReviewStatus = "RESTRICTED";
  } else if (images.every(
    (i) => (i.usageRightsStatus === "LICENSED" || i.usageRightsStatus === "OWNER_CREATED" || i.usageRightsStatus === "SUPPLIER_AUTHORISED") && i.rightsEvidence.length >= 5
  )) {
    rightsReviewStatus = "CLEARED";
  }
  const supplierName = (raw.supplierName ?? "").trim();
  const supportingDocumentation = (raw.supportingDocumentation ?? "").trim();
  const sourceVerificationStatus = raw.sourceVerificationStatus ?? (supplierName && supportingDocumentation ? "PENDING_VERIFICATION" : "UNVERIFIED");
  const seoTitle = isRestrictedExcluded ? "" : (raw.seoTitle ?? "").trim();
  const metaDescription = isRestrictedExcluded ? "" : (raw.metaDescription ?? "").trim();
  const canonicalUrl = isRestrictedExcluded ? "" : sanitizeExternalOrLocalUrl(raw.canonicalUrl) || `https://www.shroombros.uk/shop/${proposedSlug}`;
  const completenessReport = evaluateProductCompleteness({
    productName,
    brand: (raw.brand ?? "").trim(),
    proposedSku,
    originalSourceRef,
    primaryCategory,
    subcategory: (raw.subcategory ?? "").trim(),
    authorisedSourceDescription,
    storefrontDescription,
    shortDescription,
    fullDescription,
    ingredientsAndComposition,
    variants,
    proposedGbpPrice,
    priceStatus,
    images,
    supplierName,
    supportingDocumentation,
    sourceVerificationStatus,
    isRestrictedExcluded,
    complianceStatus: screening.complianceStatus,
    seoTitle,
    metaDescription,
    proposedSlug
  });
  const canonicalHashPayload = JSON.stringify({
    productName,
    brand: raw.brand ?? "",
    proposedSku,
    originalSourceRef,
    primaryCategory,
    subcategory: raw.subcategory ?? "",
    authorisedSourceDescription,
    storefrontDescription,
    ingredientsAndComposition,
    proposedGbpPrice,
    sourcePrice,
    sourceCurrency,
    supplierName,
    supportingDocumentation,
    variants,
    images,
    rawSourceMetadata: isRestrictedExcluded ? {} : raw.rawSourceMetadata ?? {},
    isRestrictedExcluded
  });
  const contentHash = crypto9.createHash("sha256").update(canonicalHashPayload).digest("hex");
  return {
    ok: true,
    errors: [],
    record: {
      productName,
      normalizedName,
      brand: (raw.brand ?? "").trim(),
      productType: (raw.productType ?? "Physical Merchandise").trim(),
      parentProductRef: (raw.parentProductRef ?? "").trim(),
      proposedSlug,
      proposedSku,
      supplierProductRef: (raw.supplierProductRef ?? "").trim(),
      originalSourceRef,
      sourceUrl: sanitizeExternalOrLocalUrl(raw.sourceUrl),
      sourceName: (raw.sourceName ?? "").trim(),
      workflowState: isRestrictedExcluded ? "REJECTED" : screening.outcome === "NEEDS_LEGAL_EVIDENCE" ? "NEEDS_MORE_INFORMATION" : "PENDING_REVIEW",
      publicationBlocked: true,
      primaryCategory,
      subcategory: (raw.subcategory ?? "").trim(),
      additionalCategories: Array.from(new Set((raw.additionalCategories ?? []).map((c) => c.trim()).filter(Boolean))),
      tags: Array.from(new Set((raw.tags ?? []).map((t) => t.trim()).filter(Boolean))),
      collections: Array.from(new Set((raw.collections ?? []).map((c) => c.trim()).filter(Boolean))),
      attributes: raw.attributes ?? {},
      authorisedSourceDescription,
      originalFactualInfo,
      storefrontDescription,
      shortDescription,
      fullDescription,
      keyFeatures: isRestrictedExcluded ? [] : (raw.keyFeatures ?? []).map((k) => k.trim()).filter(Boolean),
      specifications: isRestrictedExcluded ? {} : raw.specifications ?? {},
      ingredientsAndComposition,
      usageOrCareInstructions: isRestrictedExcluded ? "" : (raw.usageOrCareInstructions ?? "").trim(),
      warnings: isRestrictedExcluded ? "" : (raw.warnings ?? "").trim(),
      storageInfo: isRestrictedExcluded ? "" : (raw.storageInfo ?? "").trim(),
      additionalNotes: (raw.additionalNotes ?? "").trim(),
      sourcePrice,
      sourceCurrency,
      originalPrice,
      discountedPrice,
      priceStatus,
      proposedGbpPrice,
      pricingReviewStatus,
      priceLastVerifiedAt: raw.priceLastVerifiedAt ? new Date(raw.priceLastVerifiedAt) : null,
      supplierName,
      supplierWebsite: sanitizeExternalOrLocalUrl(raw.supplierWebsite),
      supplierContactRef: (raw.supplierContactRef ?? "").trim(),
      supportingDocumentation,
      sourceVerificationStatus,
      supplierLastVerifiedAt: raw.supplierLastVerifiedAt ? new Date(raw.supplierLastVerifiedAt) : null,
      inventorySource: (raw.inventorySource ?? "NOT_PROVIDED").trim(),
      lowStockThreshold: Math.max(0, Math.floor(raw.lowStockThreshold ?? 5)),
      lastInventoryUpdate: variants.some((v) => v.inventoryQuantity !== null) ? /* @__PURE__ */ new Date() : null,
      seoTitle,
      metaDescription,
      canonicalUrl,
      structuredAttributes: isRestrictedExcluded ? {} : raw.structuredAttributes ?? {},
      indexingStatus: "NOINDEX_STAGING",
      isRestrictedExcluded,
      complianceStatus: screening.complianceStatus,
      complianceScreeningNotes: screening.reason,
      rightsReviewStatus,
      completenessStatus: completenessReport.overall,
      completenessReport,
      contentHash,
      isFixture: Boolean(raw.isFixture),
      variants,
      images,
      rawSourceMetadata: isRestrictedExcluded ? { redactedRestrictedSource: true } : raw.rawSourceMetadata ?? {}
    }
  };
}

// src/server/repositories/acquisitionRepository.ts
function assertDbConfigured3() {
  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  return db;
}
function makeBatchCode() {
  const stamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  const rand = crypto10.randomBytes(2).toString("hex").toUpperCase();
  return `IMP-${stamp}-${rand}`;
}
function makeStagingCode(sku) {
  const clean = sku.replace(/[^A-Z0-9-]/g, "").slice(0, 18);
  const rand = crypto10.randomBytes(3).toString("hex").toUpperCase();
  return `STG4-${clean}-${rand}`;
}
async function getAcquisitionOverview() {
  const db = assertDbConfigured3();
  const [
    batchSums,
    stagedRows,
    variantStats,
    categoryRows,
    openDupCount,
    complianceQueueCount,
    rightsQueueCount,
    pricingQueueCount,
    readyCount
  ] = await Promise.all([
    db.select({
      batchesTotal: sql8`count(*)::int`,
      discoveredTotal: sql8`coalesce(sum(${catalogueImportBatches.recordsDiscovered}), 0)::int`
    }).from(catalogueImportBatches),
    db.select({
      total: sql8`count(*)::int`,
      restricted: sql8`count(*) filter (where ${stagedCatalogueProducts.isRestrictedExcluded} = true)::int`,
      missingInfo: sql8`count(*) filter (where ${stagedCatalogueProducts.completenessStatus} in ('MISSING', 'PARTIAL', 'REQUIRES_VERIFICATION'))::int`,
      promotedParents: sql8`count(*) filter (where ${stagedCatalogueProducts.promotedProductId} is not null)::int`
    }).from(stagedCatalogueProducts),
    db.select({
      totalVariants: sql8`count(*)::int`
    }).from(stagedCatalogueVariants),
    db.select().from(productCategories),
    db.select({ count: sql8`count(*)::int` }).from(stagedDuplicateCandidates).where(eq12(stagedDuplicateCandidates.resolutionStatus, "OPEN")),
    db.select({ count: sql8`count(*)::int` }).from(stagedCatalogueProducts).where(
      and11(
        eq12(stagedCatalogueProducts.isRestrictedExcluded, false),
        inArray7(stagedCatalogueProducts.complianceStatus, [
          "PENDING_REVIEW",
          "NEEDS_LEGAL_EVIDENCE"
        ])
      )
    ),
    db.select({ count: sql8`count(*)::int` }).from(stagedCatalogueProducts).where(
      and11(
        eq12(stagedCatalogueProducts.isRestrictedExcluded, false),
        inArray7(stagedCatalogueProducts.rightsReviewStatus, [
          "REQUIRES_VERIFICATION",
          "MISSING_EVIDENCE",
          "RESTRICTED"
        ])
      )
    ),
    db.select({ count: sql8`count(*)::int` }).from(stagedCatalogueProducts).where(
      and11(
        eq12(stagedCatalogueProducts.isRestrictedExcluded, false),
        inArray7(stagedCatalogueProducts.pricingReviewStatus, [
          "MISSING_PRICE",
          "PENDING_REVIEW"
        ])
      )
    ),
    db.select({ count: sql8`count(*)::int` }).from(stagedCatalogueProducts).where(
      and11(
        eq12(stagedCatalogueProducts.isRestrictedExcluded, false),
        eq12(stagedCatalogueProducts.completenessStatus, "COMPLETE"),
        eq12(stagedCatalogueProducts.complianceStatus, "CLEARED_LAWFUL_MERCHANDISE"),
        eq12(stagedCatalogueProducts.rightsReviewStatus, "CLEARED")
      )
    )
  ]);
  const parentCategoriesCount = categoryRows.filter((c) => !c.parentId).length;
  const subcategoriesCount = categoryRows.filter((c) => Boolean(c.parentId)).length;
  return {
    summary: {
      totalEligibleDiscovered: Number(batchSums[0]?.discoveredTotal ?? 0),
      totalBatches: Number(batchSums[0]?.batchesTotal ?? 0),
      importedProducts: Number(stagedRows[0]?.total ?? 0),
      parentProducts: Number(stagedRows[0]?.total ?? 0) - Number(stagedRows[0]?.restricted ?? 0),
      promotedProducts: Number(stagedRows[0]?.promotedParents ?? 0),
      variantsCount: Number(variantStats[0]?.totalVariants ?? 0),
      categoriesCount: parentCategoriesCount,
      subcategoriesCount,
      missingInformationCount: Number(stagedRows[0]?.missingInfo ?? 0),
      duplicateCandidatesCount: Number(openDupCount[0]?.count ?? 0),
      complianceReviewQueueCount: Number(complianceQueueCount[0]?.count ?? 0),
      rightsReviewQueueCount: Number(rightsQueueCount[0]?.count ?? 0),
      pricingReviewQueueCount: Number(pricingQueueCount[0]?.count ?? 0),
      publicationReadyCount: Number(readyCount[0]?.count ?? 0),
      restrictedExcludedCount: Number(stagedRows[0]?.restricted ?? 0)
    },
    sourceInspectionLedger: PHASE4_SOURCE_INSPECTION_LEDGER
  };
}
async function runAcquisitionImportBatch(params) {
  const startedAtMs = Date.now();
  const batchCode = makeBatchCode();
  const dryRun = Boolean(params.dryRun);
  const atomicRollback = Boolean(params.atomicRollbackOnError);
  const sourceFormat = params.sourceFormat ?? (params.sourceType === "FIXTURE_TEST" || params.sourceType === "NON_PRODUCTION_TEST_FIXTURE" ? "FIXTURE" : "JSON");
  const errorLog = [
    ...params.preMappingErrors ?? []
  ];
  const normalisedList = [];
  let recordsRestrictedExcluded = 0;
  for (const raw of params.records) {
    const outcome = normalizeAcquisitionRecord(raw);
    if (!outcome.ok || !outcome.record) {
      errorLog.push({
        sourceReference: raw.originalSourceRef || "(missing source ref)",
        sku: raw.proposedSku,
        error: outcome.errors.join(" ")
      });
      continue;
    }
    if (outcome.record.isRestrictedExcluded) {
      recordsRestrictedExcluded++;
    }
    normalisedList.push({ raw, norm: outcome.record });
  }
  const eligibleProductRecords = normalisedList.filter((e) => !e.norm.isRestrictedExcluded).length;
  const parentProducts = normalisedList.length;
  const variantsCount = normalisedList.reduce((acc, e) => acc + e.norm.variants.length, 0);
  const imagesCount = normalisedList.reduce((acc, e) => acc + e.norm.images.length, 0);
  const categoriesCount = new Set(normalisedList.map((e) => e.norm.primaryCategory).filter(Boolean)).size;
  const missingFieldsCount = normalisedList.filter(
    (e) => e.norm.completenessStatus === "MISSING" || e.norm.completenessStatus === "PARTIAL" || e.norm.completenessReport.missingFields.length > 0
  ).length;
  const complianceHoldsCount = normalisedList.filter(
    (e) => e.norm.complianceStatus === "NEEDS_LEGAL_EVIDENCE" || e.norm.complianceStatus === "RESTRICTED_EXCLUDED_SCREENING"
  ).length;
  const imageRightsHoldsCount = normalisedList.filter(
    (e) => !e.norm.isRestrictedExcluded && e.norm.rightsReviewStatus !== "CLEARED"
  ).length;
  const pricingHoldsCount = normalisedList.filter(
    (e) => !e.norm.isRestrictedExcluded && (e.norm.priceStatus === "MISSING" || e.norm.priceStatus === "SOURCE_NON_GBP_NEEDS_REVIEW")
  ).length;
  const sourceRowsCount = params.sourceRowsCount ?? params.records.length;
  const previewRecords = dryRun ? normalisedList.slice(0, 50).map(({ norm }) => ({
    productName: norm.productName,
    proposedSku: norm.proposedSku,
    originalSourceRef: norm.originalSourceRef,
    primaryCategory: norm.primaryCategory,
    subcategory: norm.subcategory,
    variantCount: norm.variants.length,
    imageCount: norm.images.length,
    proposedGbpPrice: norm.proposedGbpPrice,
    priceStatus: norm.priceStatus,
    complianceStatus: norm.complianceStatus,
    rightsReviewStatus: norm.rightsReviewStatus,
    completenessStatus: norm.completenessStatus,
    missingFields: norm.completenessReport.missingFields,
    unmappedFieldCount: Object.keys(norm.rawSourceMetadata ?? {}).filter(
      (k) => k !== "sourceRowNumber" && k !== "sourceFormat" && k !== "redactedRestrictedSource"
    ).length
  })) : [];
  const buildMetrics = (overrides) => ({
    sourceFormat,
    sourceRowsCount,
    eligibleProductRecords,
    parentProducts,
    variantsCount,
    categoriesCount,
    imagesCount,
    importedRecords: 0,
    createdCount: 0,
    updatedCount: 0,
    skippedCount: 0,
    duplicateCandidatesCreated: 0,
    validationErrorsCount: errorLog.length,
    missingFieldsCount,
    complianceHoldsCount,
    imageRightsHoldsCount,
    pricingHoldsCount,
    databasePersistenceVerified: false,
    importDurationMs: Math.max(1, Date.now() - startedAtMs),
    ...overrides
  });
  if (atomicRollback && errorLog.length > 0) {
    return {
      ok: false,
      batchCode,
      dryRun,
      rolledBack: true,
      recordsDiscovered: sourceRowsCount,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      recordsFailed: errorLog.length,
      recordsRestrictedExcluded,
      duplicateCandidatesCreated: 0,
      publishedCount: 0,
      publishedProductIds: [],
      metrics: buildMetrics({ databasePersistenceVerified: false }),
      previewRecords,
      errors: errorLog
    };
  }
  if (dryRun) {
    return {
      ok: errorLog.length === 0,
      batchCode,
      dryRun: true,
      rolledBack: false,
      recordsDiscovered: sourceRowsCount,
      recordsCreated: normalisedList.length,
      recordsUpdated: 0,
      recordsSkipped: 0,
      recordsFailed: errorLog.length,
      recordsRestrictedExcluded,
      duplicateCandidatesCreated: 0,
      publishedCount: 0,
      publishedProductIds: [],
      metrics: buildMetrics({
        createdCount: normalisedList.length,
        importedRecords: 0,
        databasePersistenceVerified: false
      }),
      previewRecords,
      errors: errorLog
    };
  }
  const db = assertDbConfigured3();
  let recordsCreated = 0;
  let recordsUpdated = 0;
  let recordsSkipped = 0;
  let duplicateCandidatesCreated = 0;
  const publishedProductIds = [];
  const candidateAutoPublishIds = [];
  await db.transaction(async (tx) => {
    const [batchRow] = await tx.insert(catalogueImportBatches).values({
      batchCode,
      sourceName: params.sourceName,
      sourceUrl: params.sourceUrl ?? "",
      sourceType: params.sourceType ?? "AUTHORISED_SUPPLIER_FEED",
      sourceRightsStatus: params.sourceRightsStatus ?? "REQUIRES_VERIFICATION",
      importedByUserId: params.actor?.uid ?? null,
      importedByEmail: params.actor?.email ?? "cli-acquisition",
      recordsDiscovered: sourceRowsCount,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsSkipped: 0,
      recordsFailed: errorLog.length,
      recordsRestrictedExcluded,
      reviewStatus: "PENDING_REVIEW",
      errorLog,
      summaryNotes: `Batch imported from ${params.sourceName} (${sourceFormat}). All records default to PENDING_REVIEW / isolated staging.`
    }).returning();
    const existingProducts = await tx.select().from(stagedCatalogueProducts);
    const existingVariants = await tx.select().from(stagedCatalogueVariants);
    const existingBySourceRef = new Map(existingProducts.map((p) => [p.originalSourceRef, p]));
    const variantsByStagedId = /* @__PURE__ */ new Map();
    for (const v of existingVariants) {
      const list = variantsByStagedId.get(v.stagedProductId) ?? [];
      list.push(v);
      variantsByStagedId.set(v.stagedProductId, list);
    }
    const comparablePool = existingProducts.map((p) => ({
      id: p.id,
      originalSourceRef: p.originalSourceRef,
      productName: p.productName,
      normalizedName: p.normalizedName,
      brand: p.brand,
      proposedSku: p.proposedSku,
      supplierProductRef: p.supplierProductRef,
      primaryCategory: p.primaryCategory,
      proposedGbpPrice: p.proposedGbpPrice !== null ? Number(p.proposedGbpPrice) : null,
      supplierName: p.supplierName,
      variants: (variantsByStagedId.get(p.id) ?? []).map((v) => ({
        sku: v.sku,
        variantName: v.variantName,
        optionValues: v.optionValues
      }))
    }));
    const supplierCache = /* @__PURE__ */ new Map();
    const now = /* @__PURE__ */ new Date();
    const actorEmail = params.actor?.email ?? "cli-acquisition";
    for (const entry of normalisedList) {
      const norm = entry.norm;
      let supplierId = null;
      if (norm.supplierName) {
        const supSlug = slugifyValue(norm.supplierName);
        if (supplierCache.has(supSlug)) {
          supplierId = supplierCache.get(supSlug);
        } else {
          const [existingSup] = await tx.select().from(catalogueSuppliers).where(eq12(catalogueSuppliers.slug, supSlug)).limit(1);
          if (existingSup) {
            supplierId = existingSup.id;
          } else {
            const [createdSup] = await tx.insert(catalogueSuppliers).values({
              slug: supSlug,
              name: norm.supplierName,
              website: norm.supplierWebsite,
              contactReference: norm.supplierContactRef,
              supportingDocumentation: norm.supportingDocumentation,
              verificationStatus: norm.sourceVerificationStatus,
              lastVerificationDate: norm.supplierLastVerifiedAt
            }).returning();
            supplierId = createdSup.id;
          }
          supplierCache.set(supSlug, supplierId);
        }
      }
      const existing = existingBySourceRef.get(norm.originalSourceRef);
      if (existing && existing.contentHash === norm.contentHash) {
        recordsSkipped++;
        continue;
      }
      let stagedProductId;
      const historyEntry = {
        timestamp: now.toISOString(),
        actorEmail,
        batchCode,
        action: existing ? "IMPORT_UPDATED" : "IMPORT_CREATED",
        summary: norm.isRestrictedExcluded ? `Restricted screening exclusion recorded (${norm.complianceScreeningNotes})` : `Staged under ${norm.workflowState} with completeness=${norm.completenessStatus}`
      };
      if (existing) {
        recordsUpdated++;
        const nextHistory = [...existing.changeHistory ?? [], historyEntry];
        await tx.update(stagedCatalogueProducts).set({
          importBatchId: batchRow.id,
          supplierId,
          productName: norm.productName,
          normalizedName: norm.normalizedName,
          brand: norm.brand,
          productType: norm.productType,
          parentProductRef: norm.parentProductRef,
          proposedSlug: norm.proposedSlug,
          proposedSku: norm.proposedSku,
          supplierProductRef: norm.supplierProductRef,
          sourceUrl: norm.sourceUrl,
          sourceName: norm.sourceName,
          workflowState: norm.workflowState,
          publicationBlocked: true,
          primaryCategory: norm.primaryCategory,
          subcategory: norm.subcategory,
          additionalCategories: norm.additionalCategories,
          tags: norm.tags,
          collections: norm.collections,
          attributes: norm.attributes,
          authorisedSourceDescription: norm.authorisedSourceDescription,
          originalFactualInfo: norm.originalFactualInfo,
          storefrontDescription: norm.storefrontDescription,
          shortDescription: norm.shortDescription,
          fullDescription: norm.fullDescription,
          keyFeatures: norm.keyFeatures,
          specifications: norm.specifications,
          ingredientsAndComposition: norm.ingredientsAndComposition,
          usageOrCareInstructions: norm.usageOrCareInstructions,
          warnings: norm.warnings,
          storageInfo: norm.storageInfo,
          additionalNotes: norm.additionalNotes,
          sourcePrice: norm.sourcePrice !== null ? norm.sourcePrice.toFixed(2) : null,
          sourceCurrency: norm.sourceCurrency,
          originalPrice: norm.originalPrice !== null ? norm.originalPrice.toFixed(2) : null,
          discountedPrice: norm.discountedPrice !== null ? norm.discountedPrice.toFixed(2) : null,
          priceStatus: norm.priceStatus,
          proposedGbpPrice: norm.proposedGbpPrice !== null ? norm.proposedGbpPrice.toFixed(2) : null,
          pricingReviewStatus: norm.pricingReviewStatus,
          priceLastVerifiedAt: norm.priceLastVerifiedAt,
          supplierName: norm.supplierName,
          supplierWebsite: norm.supplierWebsite,
          supplierContactRef: norm.supplierContactRef,
          supportingDocumentation: norm.supportingDocumentation,
          sourceVerificationStatus: norm.sourceVerificationStatus,
          supplierLastVerifiedAt: norm.supplierLastVerifiedAt,
          inventorySource: norm.inventorySource,
          lowStockThreshold: norm.lowStockThreshold,
          lastInventoryUpdate: norm.lastInventoryUpdate,
          seoTitle: norm.seoTitle,
          metaDescription: norm.metaDescription,
          canonicalUrl: norm.canonicalUrl,
          structuredAttributes: norm.structuredAttributes,
          indexingStatus: norm.indexingStatus,
          isRestrictedExcluded: norm.isRestrictedExcluded,
          complianceStatus: norm.complianceStatus,
          complianceScreeningNotes: norm.complianceScreeningNotes,
          rightsReviewStatus: norm.rightsReviewStatus,
          completenessStatus: norm.completenessStatus,
          completenessReport: norm.completenessReport,
          contentHash: norm.contentHash,
          isFixture: norm.isFixture,
          rawSourceMetadata: norm.rawSourceMetadata,
          changeHistory: nextHistory,
          updatedAt: now
        }).where(eq12(stagedCatalogueProducts.id, existing.id));
        await tx.delete(stagedCatalogueVariants).where(eq12(stagedCatalogueVariants.stagedProductId, existing.id));
        await tx.delete(stagedCatalogueImages).where(eq12(stagedCatalogueImages.stagedProductId, existing.id));
        stagedProductId = existing.id;
      } else {
        recordsCreated++;
        const [inserted] = await tx.insert(stagedCatalogueProducts).values({
          stagingCode: makeStagingCode(norm.proposedSku),
          importBatchId: batchRow.id,
          supplierId,
          productName: norm.productName,
          normalizedName: norm.normalizedName,
          brand: norm.brand,
          productType: norm.productType,
          parentProductRef: norm.parentProductRef,
          proposedSlug: norm.proposedSlug,
          proposedSku: norm.proposedSku,
          supplierProductRef: norm.supplierProductRef,
          originalSourceRef: norm.originalSourceRef,
          sourceUrl: norm.sourceUrl,
          sourceName: norm.sourceName,
          workflowState: norm.workflowState,
          publicationBlocked: true,
          primaryCategory: norm.primaryCategory,
          subcategory: norm.subcategory,
          additionalCategories: norm.additionalCategories,
          tags: norm.tags,
          collections: norm.collections,
          attributes: norm.attributes,
          authorisedSourceDescription: norm.authorisedSourceDescription,
          originalFactualInfo: norm.originalFactualInfo,
          storefrontDescription: norm.storefrontDescription,
          shortDescription: norm.shortDescription,
          fullDescription: norm.fullDescription,
          keyFeatures: norm.keyFeatures,
          specifications: norm.specifications,
          ingredientsAndComposition: norm.ingredientsAndComposition,
          usageOrCareInstructions: norm.usageOrCareInstructions,
          warnings: norm.warnings,
          storageInfo: norm.storageInfo,
          additionalNotes: norm.additionalNotes,
          sourcePrice: norm.sourcePrice !== null ? norm.sourcePrice.toFixed(2) : null,
          sourceCurrency: norm.sourceCurrency,
          originalPrice: norm.originalPrice !== null ? norm.originalPrice.toFixed(2) : null,
          discountedPrice: norm.discountedPrice !== null ? norm.discountedPrice.toFixed(2) : null,
          priceStatus: norm.priceStatus,
          proposedGbpPrice: norm.proposedGbpPrice !== null ? norm.proposedGbpPrice.toFixed(2) : null,
          pricingReviewStatus: norm.pricingReviewStatus,
          priceLastVerifiedAt: norm.priceLastVerifiedAt,
          supplierName: norm.supplierName,
          supplierWebsite: norm.supplierWebsite,
          supplierContactRef: norm.supplierContactRef,
          supportingDocumentation: norm.supportingDocumentation,
          sourceVerificationStatus: norm.sourceVerificationStatus,
          supplierLastVerifiedAt: norm.supplierLastVerifiedAt,
          inventorySource: norm.inventorySource,
          lowStockThreshold: norm.lowStockThreshold,
          lastInventoryUpdate: norm.lastInventoryUpdate,
          seoTitle: norm.seoTitle,
          metaDescription: norm.metaDescription,
          canonicalUrl: norm.canonicalUrl,
          structuredAttributes: norm.structuredAttributes,
          indexingStatus: norm.indexingStatus,
          isRestrictedExcluded: norm.isRestrictedExcluded,
          complianceStatus: norm.complianceStatus,
          complianceScreeningNotes: norm.complianceScreeningNotes,
          rightsReviewStatus: norm.rightsReviewStatus,
          completenessStatus: norm.completenessStatus,
          completenessReport: norm.completenessReport,
          contentHash: norm.contentHash,
          isFixture: norm.isFixture,
          rawSourceMetadata: norm.rawSourceMetadata,
          changeHistory: [historyEntry]
        }).returning();
        stagedProductId = inserted.id;
      }
      if (norm.variants.length > 0) {
        await tx.insert(stagedCatalogueVariants).values(
          norm.variants.map((v) => ({
            stagedProductId,
            variantExternalId: v.variantExternalId,
            variantName: v.variantName,
            optionValues: v.optionValues,
            sku: v.sku,
            supplierReference: v.supplierReference,
            priceGbp: v.priceGbp !== null ? v.priceGbp.toFixed(2) : null,
            sourceCurrency: v.sourceCurrency,
            stockStatus: v.stockStatus,
            inventoryQuantity: v.inventoryQuantity,
            variantImageRef: v.variantImageRef,
            weightGrams: v.weightGrams,
            dimensions: v.dimensions,
            active: v.active,
            sortOrder: v.sortOrder,
            rawSourceMetadata: v.rawSourceMetadata
          }))
        );
      }
      if (norm.images.length > 0) {
        await tx.insert(stagedCatalogueImages).values(
          norm.images.map((img) => ({
            stagedProductId,
            imageReference: img.imageReference,
            imageUrl: img.imageUrl,
            imageRole: img.imageRole,
            displayOrder: img.displayOrder,
            altText: img.altText,
            source: img.source,
            usageRightsStatus: img.usageRightsStatus,
            rightsEvidence: img.rightsEvidence,
            variantSkuRef: img.variantSkuRef
          }))
        );
      }
      if (!norm.isRestrictedExcluded) {
        const dupMatches = detectDuplicatesInBatch(norm, comparablePool);
        for (const { existing: peer, match } of dupMatches) {
          if (!peer.id || peer.id === stagedProductId) continue;
          const [existingPair] = await tx.select().from(stagedDuplicateCandidates).where(
            or6(
              and11(
                eq12(stagedDuplicateCandidates.primaryStagedId, peer.id),
                eq12(stagedDuplicateCandidates.candidateStagedId, stagedProductId)
              ),
              and11(
                eq12(stagedDuplicateCandidates.primaryStagedId, stagedProductId),
                eq12(stagedDuplicateCandidates.candidateStagedId, peer.id)
              )
            )
          ).limit(1);
          if (!existingPair) {
            await tx.insert(stagedDuplicateCandidates).values({
              primaryStagedId: peer.id,
              candidateStagedId: stagedProductId,
              matchReasons: match.matchReasons,
              confidenceScore: match.confidenceScore,
              fieldDiffs: match.fieldDiffs,
              resolutionStatus: "OPEN"
            });
            duplicateCandidatesCreated++;
          }
        }
        comparablePool.push({
          id: stagedProductId,
          originalSourceRef: norm.originalSourceRef,
          productName: norm.productName,
          normalizedName: norm.normalizedName,
          brand: norm.brand,
          proposedSku: norm.proposedSku,
          supplierProductRef: norm.supplierProductRef,
          primaryCategory: norm.primaryCategory,
          proposedGbpPrice: norm.proposedGbpPrice,
          supplierName: norm.supplierName,
          variants: norm.variants.map((v) => ({
            sku: v.sku,
            variantName: v.variantName,
            optionValues: v.optionValues
          }))
        });
        if (params.autoPublishEligibleMerch && !norm.isFixture && norm.complianceStatus === "CLEARED_LAWFUL_MERCHANDISE") {
          candidateAutoPublishIds.push(stagedProductId);
        }
      }
    }
    if (params.autoPublishEligibleMerch && candidateAutoPublishIds.length > 0) {
      for (const stagedPubId of candidateAutoPublishIds) {
        const pubRes = await publishOrPromoteStagedProductInTx(
          tx,
          stagedPubId,
          params.actor ?? {
            uid: "",
            email: "automated-catalogue-importer",
            role: "OWNER_ADMIN"
          },
          true
        );
        if (pubRes.ok && pubRes.productId) {
          publishedProductIds.push(pubRes.productId);
        }
      }
    }
    const finalMetrics = buildMetrics({
      importedRecords: recordsCreated + recordsUpdated,
      createdCount: recordsCreated,
      updatedCount: recordsUpdated,
      skippedCount: recordsSkipped,
      duplicateCandidatesCreated,
      databasePersistenceVerified: true,
      importDurationMs: Math.max(1, Date.now() - startedAtMs)
    });
    await tx.update(catalogueImportBatches).set({
      recordsCreated,
      recordsUpdated,
      recordsSkipped,
      recordsFailed: errorLog.length,
      recordsRestrictedExcluded,
      reviewStatus: publishedProductIds.length > 0 ? "CLEARED_MERCH_PUBLISHED" : "PENDING_REVIEW",
      importMetrics: finalMetrics,
      completedAt: /* @__PURE__ */ new Date()
    }).where(eq12(catalogueImportBatches.id, batchRow.id));
    await tx.insert(governanceAuditLog).values({
      entityType: "ACQUISITION_BATCH",
      entityLabel: `${batchCode} (${params.sourceName})`,
      actorUserId: params.actor?.uid || null,
      actorEmail,
      actorRole: params.actor?.role ?? "CATALOGUE_MANAGER",
      action: "ACQUISITION_BATCH_IMPORTED",
      toState: publishedProductIds.length > 0 ? "PUBLISHED" : "PENDING_REVIEW",
      reason: `Format=${sourceFormat}, Rows=${sourceRowsCount}, Parents=${parentProducts}, Variants=${variantsCount}, Created=${recordsCreated}, Updated=${recordsUpdated}, Skipped=${recordsSkipped}, Restricted=${recordsRestrictedExcluded}, Published=${publishedProductIds.length}`,
      revisionSnapshot: {
        batchCode,
        sourceName: params.sourceName,
        duplicateCandidatesCreated,
        publishedCount: publishedProductIds.length,
        importMetrics: finalMetrics
      }
    });
  });
  const committedMetrics = buildMetrics({
    importedRecords: recordsCreated + recordsUpdated,
    createdCount: recordsCreated,
    updatedCount: recordsUpdated,
    skippedCount: recordsSkipped,
    duplicateCandidatesCreated,
    databasePersistenceVerified: true,
    importDurationMs: Math.max(1, Date.now() - startedAtMs)
  });
  return {
    ok: true,
    batchCode,
    dryRun: false,
    rolledBack: false,
    recordsDiscovered: sourceRowsCount,
    recordsCreated,
    recordsUpdated,
    recordsSkipped,
    recordsFailed: errorLog.length,
    recordsRestrictedExcluded,
    duplicateCandidatesCreated,
    publishedCount: publishedProductIds.length,
    publishedProductIds,
    metrics: committedMetrics,
    previewRecords: [],
    errors: errorLog
  };
}
async function listStagedCatalogueProducts(params) {
  const db = assertDbConfigured3();
  const offset = (params.page - 1) * params.limit;
  const conditions = [];
  if (params.completeness && params.completeness !== "ALL") {
    conditions.push(eq12(stagedCatalogueProducts.completenessStatus, params.completeness));
  }
  if (params.complianceStatus && params.complianceStatus !== "ALL") {
    conditions.push(eq12(stagedCatalogueProducts.complianceStatus, params.complianceStatus));
  }
  if (params.q && params.q.trim()) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or6(
      ilike6(stagedCatalogueProducts.productName, pattern),
      ilike6(stagedCatalogueProducts.proposedSku, pattern),
      ilike6(stagedCatalogueProducts.supplierName, pattern),
      ilike6(stagedCatalogueProducts.originalSourceRef, pattern)
    );
    if (expr) conditions.push(expr);
  }
  const whereClause = conditions.length > 0 ? and11(...conditions) : void 0;
  const [{ total }] = await db.select({ total: sql8`count(*)::int` }).from(stagedCatalogueProducts).where(whereClause);
  const rows = await db.select().from(stagedCatalogueProducts).where(whereClause).orderBy(desc10(stagedCatalogueProducts.updatedAt), asc4(stagedCatalogueProducts.productName)).limit(params.limit).offset(offset);
  if (rows.length === 0) {
    return { items: [], total: Number(total ?? 0), page: params.page, limit: params.limit };
  }
  const ids = rows.map((r) => r.id);
  const [variants, images] = await Promise.all([
    db.select().from(stagedCatalogueVariants).where(inArray7(stagedCatalogueVariants.stagedProductId, ids)).orderBy(asc4(stagedCatalogueVariants.sortOrder)),
    db.select().from(stagedCatalogueImages).where(inArray7(stagedCatalogueImages.stagedProductId, ids)).orderBy(asc4(stagedCatalogueImages.displayOrder))
  ]);
  const variantsMap = /* @__PURE__ */ new Map();
  for (const v of variants) {
    const arr = variantsMap.get(v.stagedProductId) ?? [];
    arr.push(v);
    variantsMap.set(v.stagedProductId, arr);
  }
  const imagesMap = /* @__PURE__ */ new Map();
  for (const img of images) {
    const arr = imagesMap.get(img.stagedProductId) ?? [];
    arr.push(img);
    imagesMap.set(img.stagedProductId, arr);
  }
  return {
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
    items: rows.map((r) => ({
      ...r,
      sourcePrice: r.sourcePrice !== null ? Number(r.sourcePrice) : null,
      originalPrice: r.originalPrice !== null ? Number(r.originalPrice) : null,
      discountedPrice: r.discountedPrice !== null ? Number(r.discountedPrice) : null,
      proposedGbpPrice: r.proposedGbpPrice !== null ? Number(r.proposedGbpPrice) : null,
      priceLastVerifiedAt: r.priceLastVerifiedAt?.toISOString() ?? null,
      supplierLastVerifiedAt: r.supplierLastVerifiedAt?.toISOString() ?? null,
      lastInventoryUpdate: r.lastInventoryUpdate?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      variants: (variantsMap.get(r.id) ?? []).map((v) => ({
        ...v,
        priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
        createdAt: v.createdAt.toISOString(),
        updatedAt: v.updatedAt.toISOString()
      })),
      images: (imagesMap.get(r.id) ?? []).map((img) => ({
        ...img,
        createdAt: img.createdAt.toISOString()
      }))
    }))
  };
}
async function updateStagedCatalogueProduct(id, updates, actor) {
  const db = assertDbConfigured3();
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(stagedCatalogueProducts).where(eq12(stagedCatalogueProducts.id, id)).limit(1);
    if (!row) {
      return { ok: false, statusCode: 404, error: "Staged product record not found." };
    }
    if (row.isRestrictedExcluded) {
      return {
        ok: false,
        statusCode: 400,
        error: "Restricted controlled-substance exclusions cannot be edited into commercial listings."
      };
    }
    const now = /* @__PURE__ */ new Date();
    const existingImages = await tx.select().from(stagedCatalogueImages).where(eq12(stagedCatalogueImages.stagedProductId, id));
    const existingVariants = await tx.select().from(stagedCatalogueVariants).where(eq12(stagedCatalogueVariants.stagedProductId, id));
    if (updates.imageRightsUpdates && updates.imageRightsUpdates.length > 0) {
      for (const imgUpd of updates.imageRightsUpdates) {
        await tx.update(stagedCatalogueImages).set({
          usageRightsStatus: imgUpd.usageRightsStatus,
          rightsEvidence: imgUpd.rightsEvidence
        }).where(
          and11(
            eq12(stagedCatalogueImages.id, imgUpd.imageId),
            eq12(stagedCatalogueImages.stagedProductId, id)
          )
        );
      }
    }
    const updatedImages = await tx.select().from(stagedCatalogueImages).where(eq12(stagedCatalogueImages.stagedProductId, id));
    const nextStorefrontDesc = updates.storefrontDescription ?? row.storefrontDescription;
    const nextShortDesc = updates.shortDescription ?? row.shortDescription;
    const nextFullDesc = nextStorefrontDesc || row.fullDescription;
    const nextPrice = updates.proposedGbpPrice !== void 0 ? updates.proposedGbpPrice : row.proposedGbpPrice !== null ? Number(row.proposedGbpPrice) : null;
    const nextPriceStatus = nextPrice !== null ? "VERIFIED_GBP" : row.priceStatus;
    const nextPricingReview = nextPrice !== null ? "PENDING_REVIEW" : "MISSING_PRICE";
    const nextSupplierName = updates.supplierName ?? row.supplierName;
    const nextSupportingDocs = updates.supportingDocumentation ?? row.supportingDocumentation;
    const nextSupplierStatus = updates.sourceVerificationStatus ?? row.sourceVerificationStatus;
    const nextSeoTitle = updates.seoTitle ?? row.seoTitle;
    const nextMetaDescription = updates.metaDescription ?? row.metaDescription;
    let nextRightsStatus = "REQUIRES_VERIFICATION";
    if (updatedImages.length === 0) {
      nextRightsStatus = "MISSING_EVIDENCE";
    } else if (updatedImages.some((i) => i.usageRightsStatus === "PROHIBITED_UNLICENSED")) {
      nextRightsStatus = "RESTRICTED";
    } else if (updatedImages.every(
      (i) => (i.usageRightsStatus === "LICENSED" || i.usageRightsStatus === "OWNER_CREATED" || i.usageRightsStatus === "SUPPLIER_AUTHORISED") && i.rightsEvidence.trim().length >= 5
    )) {
      nextRightsStatus = "CLEARED";
    }
    const completeness = evaluateProductCompleteness({
      productName: row.productName,
      brand: row.brand,
      proposedSku: row.proposedSku,
      originalSourceRef: row.originalSourceRef,
      primaryCategory: row.primaryCategory,
      subcategory: row.subcategory,
      authorisedSourceDescription: row.authorisedSourceDescription,
      storefrontDescription: nextStorefrontDesc,
      shortDescription: nextShortDesc,
      fullDescription: nextFullDesc,
      ingredientsAndComposition: row.ingredientsAndComposition,
      variants: existingVariants.map((v) => ({
        variantExternalId: v.variantExternalId,
        variantName: v.variantName,
        optionValues: v.optionValues,
        sku: v.sku,
        supplierReference: v.supplierReference,
        priceGbp: v.priceGbp !== null ? Number(v.priceGbp) : null,
        sourceCurrency: v.sourceCurrency,
        stockStatus: v.stockStatus,
        inventoryQuantity: v.inventoryQuantity,
        variantImageRef: v.variantImageRef,
        weightGrams: v.weightGrams,
        dimensions: v.dimensions,
        active: v.active,
        sortOrder: v.sortOrder,
        rawSourceMetadata: v.rawSourceMetadata ?? {}
      })),
      proposedGbpPrice: nextPrice,
      priceStatus: nextPriceStatus,
      images: updatedImages.map((img) => ({
        imageReference: img.imageReference,
        imageUrl: img.imageUrl,
        imageRole: img.imageRole,
        displayOrder: img.displayOrder,
        altText: img.altText,
        source: img.source,
        usageRightsStatus: img.usageRightsStatus,
        rightsEvidence: img.rightsEvidence,
        variantSkuRef: img.variantSkuRef
      })),
      supplierName: nextSupplierName,
      supportingDocumentation: nextSupportingDocs,
      sourceVerificationStatus: nextSupplierStatus,
      isRestrictedExcluded: false,
      complianceStatus: row.complianceStatus,
      seoTitle: nextSeoTitle,
      metaDescription: nextMetaDescription,
      proposedSlug: row.proposedSlug
    });
    const nextHistory = [
      ...row.changeHistory ?? [],
      {
        timestamp: now.toISOString(),
        actorEmail: actor.email,
        action: "STAGED_METADATA_UPDATED",
        summary: updates.reason
      }
    ];
    await tx.update(stagedCatalogueProducts).set({
      storefrontDescription: nextStorefrontDesc,
      shortDescription: nextShortDesc,
      fullDescription: nextFullDesc,
      proposedGbpPrice: nextPrice !== null ? nextPrice.toFixed(2) : null,
      priceStatus: nextPriceStatus,
      pricingReviewStatus: nextPricingReview,
      supplierName: nextSupplierName,
      supportingDocumentation: nextSupportingDocs,
      sourceVerificationStatus: nextSupplierStatus,
      seoTitle: nextSeoTitle,
      metaDescription: nextMetaDescription,
      rightsReviewStatus: nextRightsStatus,
      completenessStatus: completeness.overall,
      completenessReport: completeness,
      workflowState: "PENDING_REVIEW",
      publicationBlocked: true,
      changeHistory: nextHistory,
      updatedAt: now
    }).where(eq12(stagedCatalogueProducts.id, id));
    await tx.insert(governanceAuditLog).values({
      entityType: "ACQUISITION_STAGED_PRODUCT",
      entityLabel: `${row.productName} (${row.proposedSku})`,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: "STAGED_PRODUCT_EDITED",
      fromState: row.workflowState,
      toState: "PENDING_REVIEW",
      reason: updates.reason
    });
    return { ok: true, statusCode: 200, completeness };
  });
}
async function listStagedVariantsReview(params) {
  const db = assertDbConfigured3();
  const offset = (params.page - 1) * params.limit;
  const allVariantSkus = await db.select({
    sku: stagedCatalogueVariants.sku,
    stagedProductId: stagedCatalogueVariants.stagedProductId
  }).from(stagedCatalogueVariants);
  const skuCountMap = /* @__PURE__ */ new Map();
  for (const row of allVariantSkus) {
    const parents = skuCountMap.get(row.sku) ?? /* @__PURE__ */ new Set();
    parents.add(row.stagedProductId);
    skuCountMap.set(row.sku, parents);
  }
  const conditions = [];
  if (params.q && params.q.trim()) {
    const pattern = `%${params.q.trim()}%`;
    const expr = or6(
      ilike6(stagedCatalogueVariants.variantName, pattern),
      ilike6(stagedCatalogueVariants.sku, pattern),
      ilike6(stagedCatalogueProducts.productName, pattern)
    );
    if (expr) conditions.push(expr);
  }
  const whereClause = conditions.length > 0 ? and11(...conditions) : void 0;
  const [{ total }] = await db.select({ total: sql8`count(*)::int` }).from(stagedCatalogueVariants).innerJoin(
    stagedCatalogueProducts,
    eq12(stagedCatalogueVariants.stagedProductId, stagedCatalogueProducts.id)
  ).where(whereClause);
  const rows = await db.select({
    variant: stagedCatalogueVariants,
    parent: stagedCatalogueProducts
  }).from(stagedCatalogueVariants).innerJoin(
    stagedCatalogueProducts,
    eq12(stagedCatalogueVariants.stagedProductId, stagedCatalogueProducts.id)
  ).where(whereClause).orderBy(asc4(stagedCatalogueProducts.productName), asc4(stagedCatalogueVariants.sortOrder)).limit(params.limit).offset(offset);
  return {
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
    items: rows.map(({ variant, parent }) => {
      const parentPrice = parent.proposedGbpPrice !== null ? Number(parent.proposedGbpPrice) : null;
      const varPrice = variant.priceGbp !== null ? Number(variant.priceGbp) : null;
      const hasSkuConflict = (skuCountMap.get(variant.sku)?.size ?? 0) > 1;
      const hasPriceDiscrepancy = parentPrice !== null && varPrice === null || parentPrice === null && varPrice !== null || parentPrice !== null && varPrice !== null && Math.abs(parentPrice - varPrice) > parentPrice * 0.5;
      return {
        id: variant.id,
        stagedProductId: parent.id,
        parentName: parent.productName,
        parentSku: parent.proposedSku,
        parentPriceGbp: parentPrice,
        variantName: variant.variantName,
        optionValues: variant.optionValues,
        sku: variant.sku,
        supplierReference: variant.supplierReference,
        priceGbp: varPrice,
        sourceCurrency: variant.sourceCurrency,
        stockStatus: variant.stockStatus,
        inventoryQuantity: variant.inventoryQuantity,
        variantImageRef: variant.variantImageRef,
        weightGrams: variant.weightGrams,
        dimensions: variant.dimensions,
        active: variant.active,
        hasSkuConflict,
        hasPriceDiscrepancy
      };
    })
  };
}
async function listDuplicateCandidates(statusFilter = "ALL") {
  const db = assertDbConfigured3();
  const rows = await db.select().from(stagedDuplicateCandidates).where(
    statusFilter !== "ALL" ? eq12(stagedDuplicateCandidates.resolutionStatus, statusFilter) : void 0
  ).orderBy(desc10(stagedDuplicateCandidates.confidenceScore), desc10(stagedDuplicateCandidates.createdAt));
  if (rows.length === 0) return { items: [] };
  const productIds = Array.from(
    new Set(rows.flatMap((r) => [r.primaryStagedId, r.candidateStagedId]))
  );
  const productsRows = await db.select().from(stagedCatalogueProducts).where(inArray7(stagedCatalogueProducts.id, productIds));
  const productMap = new Map(productsRows.map((p) => [p.id, p]));
  return {
    items: rows.map((r) => {
      const primary = productMap.get(r.primaryStagedId);
      const candidate = productMap.get(r.candidateStagedId);
      return {
        id: r.id,
        matchReasons: r.matchReasons,
        confidenceScore: r.confidenceScore,
        fieldDiffs: r.fieldDiffs,
        resolutionStatus: r.resolutionStatus,
        resolvedByEmail: r.resolvedByEmail,
        resolutionNotes: r.resolutionNotes,
        resolvedAt: r.resolvedAt?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
        primary: primary ? {
          id: primary.id,
          stagingCode: primary.stagingCode,
          productName: primary.productName,
          proposedSku: primary.proposedSku,
          supplierName: primary.supplierName,
          originalSourceRef: primary.originalSourceRef,
          proposedGbpPrice: primary.proposedGbpPrice !== null ? Number(primary.proposedGbpPrice) : null,
          completenessStatus: primary.completenessStatus
        } : null,
        candidate: candidate ? {
          id: candidate.id,
          stagingCode: candidate.stagingCode,
          productName: candidate.productName,
          proposedSku: candidate.proposedSku,
          supplierName: candidate.supplierName,
          originalSourceRef: candidate.originalSourceRef,
          proposedGbpPrice: candidate.proposedGbpPrice !== null ? Number(candidate.proposedGbpPrice) : null,
          completenessStatus: candidate.completenessStatus
        } : null
      };
    })
  };
}
async function resolveDuplicateCandidate(id, decision, notes, actor) {
  const db = assertDbConfigured3();
  return db.transaction(async (tx) => {
    const [dup] = await tx.select().from(stagedDuplicateCandidates).where(eq12(stagedDuplicateCandidates.id, id)).limit(1);
    if (!dup) {
      return { ok: false, statusCode: 404, error: "Duplicate candidate record not found." };
    }
    const now = /* @__PURE__ */ new Date();
    await tx.update(stagedDuplicateCandidates).set({
      resolutionStatus: decision,
      resolvedByUserId: actor.uid,
      resolvedByEmail: actor.email,
      resolutionNotes: notes,
      resolvedAt: now,
      updatedAt: now
    }).where(eq12(stagedDuplicateCandidates.id, id));
    if (decision === "MERGED") {
      const [candidate] = await tx.select().from(stagedCatalogueProducts).where(eq12(stagedCatalogueProducts.id, dup.candidateStagedId)).limit(1);
      if (candidate) {
        const nextHistory = [
          ...candidate.changeHistory ?? [],
          {
            timestamp: now.toISOString(),
            actorEmail: actor.email,
            action: "DUPLICATE_MERGED_ARCHIVE",
            summary: `Merged into primary record ${dup.primaryStagedId}: ${notes}`
          }
        ];
        await tx.update(stagedCatalogueProducts).set({
          workflowState: "REJECTED",
          publicationBlocked: true,
          additionalNotes: `Merged into primary staged record (${dup.primaryStagedId}): ${notes}`,
          changeHistory: nextHistory,
          updatedAt: now
        }).where(eq12(stagedCatalogueProducts.id, candidate.id));
      }
    }
    await tx.insert(governanceAuditLog).values({
      entityType: "DUPLICATE_CANDIDATE",
      entityLabel: id,
      actorUserId: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: `DUPLICATE_${decision}`,
      reason: notes,
      revisionSnapshot: {
        primaryStagedId: dup.primaryStagedId,
        candidateStagedId: dup.candidateStagedId
      }
    });
    return { ok: true, statusCode: 200 };
  });
}
async function listAcquisitionCategoryHierarchy() {
  const db = assertDbConfigured3();
  const [cats, stagedAssignments, publishedCounts] = await Promise.all([
    db.select().from(productCategories).orderBy(asc4(productCategories.sortOrder), asc4(productCategories.name)),
    db.select({
      primaryCategory: stagedCatalogueProducts.primaryCategory,
      subcategory: stagedCatalogueProducts.subcategory,
      count: sql8`count(*)::int`
    }).from(stagedCatalogueProducts).groupBy(stagedCatalogueProducts.primaryCategory, stagedCatalogueProducts.subcategory),
    db.select({
      categoryId: products.categoryId,
      count: sql8`count(*)::int`
    }).from(products).groupBy(products.categoryId)
  ]);
  const pubCountMap = new Map(publishedCounts.map((c) => [c.categoryId, Number(c.count)]));
  const normalizedPairs = cats.map((c) => ({
    id: c.id,
    name: c.name,
    norm: normalizeProductName(c.name).replace(/s$/, "")
  }));
  const duplicateCategoryAlerts = [];
  for (let i = 0; i < normalizedPairs.length; i++) {
    for (let j = i + 1; j < normalizedPairs.length; j++) {
      if (normalizedPairs[i].norm === normalizedPairs[j].norm) {
        duplicateCategoryAlerts.push({
          a: normalizedPairs[i].name,
          b: normalizedPairs[j].name,
          reason: "Singular/plural or normalised label overlap detected."
        });
      }
    }
  }
  return {
    categories: cats.map((c) => ({
      id: c.id,
      parentId: c.parentId,
      slug: c.slug,
      name: c.name,
      description: c.description,
      active: c.active,
      productCount: pubCountMap.get(c.id) ?? 0
    })),
    stagedTaxonomyBreakdown: stagedAssignments.map((s) => ({
      primaryCategory: s.primaryCategory,
      subcategory: s.subcategory || "(Unassigned subcategory)",
      stagedCount: Number(s.count)
    })),
    duplicateCategoryAlerts
  };
}
async function listImportBatches(params) {
  const db = assertDbConfigured3();
  const offset = (params.page - 1) * params.limit;
  const [{ total }] = await db.select({ total: sql8`count(*)::int` }).from(catalogueImportBatches);
  const rows = await db.select().from(catalogueImportBatches).orderBy(desc10(catalogueImportBatches.startedAt)).limit(params.limit).offset(offset);
  return {
    total: Number(total ?? 0),
    page: params.page,
    limit: params.limit,
    items: rows.map((b) => ({
      ...b,
      startedAt: b.startedAt.toISOString(),
      completedAt: b.completedAt.toISOString()
    }))
  };
}
async function publishOrPromoteStagedProductInTx(tx, stagedId, actor, publishImmediately) {
  const [staged] = await tx.select().from(stagedCatalogueProducts).where(eq12(stagedCatalogueProducts.id, stagedId)).limit(1);
  if (!staged) {
    return { ok: false, statusCode: 404, error: "Staged product record not found." };
  }
  if (staged.isRestrictedExcluded || staged.complianceStatus === "RESTRICTED_EXCLUDED_SCREENING") {
    return {
      ok: false,
      statusCode: 400,
      error: "Restricted/prohibited screening records cannot be promoted to the product catalogue."
    };
  }
  if (publishImmediately && staged.complianceStatus === "NEEDS_LEGAL_EVIDENCE") {
    return {
      ok: false,
      statusCode: 400,
      error: "Products requiring ingredient or legal dossier verification cannot be directly published."
    };
  }
  if (staged.promotedProductId) {
    if (!publishImmediately) {
      return {
        ok: false,
        statusCode: 409,
        error: "This staged record has already been promoted to compliance review."
      };
    }
    return { ok: true, statusCode: 200, productId: staged.promotedProductId };
  }
  const openDuplicates = await tx.select({ id: stagedDuplicateCandidates.id }).from(stagedDuplicateCandidates).where(
    and11(
      eq12(stagedDuplicateCandidates.resolutionStatus, "OPEN"),
      or6(
        eq12(stagedDuplicateCandidates.primaryStagedId, staged.id),
        eq12(stagedDuplicateCandidates.candidateStagedId, staged.id)
      )
    )
  ).limit(1);
  if (openDuplicates.length > 0) {
    return {
      ok: false,
      statusCode: 409,
      error: "Resolve open duplicate candidate matches before promoting to catalogue."
    };
  }
  const catSlug = slugifyValue(staged.primaryCategory);
  let [cat] = await tx.select().from(productCategories).where(eq12(productCategories.slug, catSlug)).limit(1);
  if (!cat) {
    const [createdCat] = await tx.insert(productCategories).values({
      slug: catSlug,
      name: staged.primaryCategory,
      description: `Category created during acquisition import from ${staged.sourceName}.`,
      active: true
    }).returning();
    cat = createdCat;
  }
  let targetSlug = staged.proposedSlug;
  let targetSku = staged.proposedSku;
  const [slugCollision] = await tx.select({ id: products.id }).from(products).where(eq12(products.slug, targetSlug)).limit(1);
  if (slugCollision) {
    targetSlug = `${targetSlug.slice(0, 95)}-${crypto10.randomBytes(2).toString("hex")}`;
  }
  const [skuCollision] = await tx.select({ id: products.id }).from(products).where(eq12(products.sku, targetSku)).limit(1);
  if (skuCollision) {
    targetSku = `${targetSku.slice(0, 28)}-${crypto10.randomBytes(2).toString("hex").toUpperCase()}`;
  }
  const now = /* @__PURE__ */ new Date();
  const hasNumericPrice = staged.proposedGbpPrice !== null;
  const targetWorkflow = publishImmediately ? "PUBLISHED" : "PENDING_REVIEW";
  const [createdProduct] = await tx.insert(products).values({
    categoryId: cat.id,
    slug: targetSlug,
    sku: targetSku,
    name: staged.productName,
    brand: staged.brand || "Shroom Bros UK",
    productType: staged.productType,
    supplierProductRef: staged.supplierProductRef,
    originalSourceRef: staged.originalSourceRef,
    sourceName: staged.sourceName,
    subtitle: staged.shortDescription || staged.productName,
    shortDescription: staged.shortDescription,
    description: staged.storefrontDescription || staged.fullDescription || staged.authorisedSourceDescription || staged.productName,
    details: staged.keyFeatures,
    specifications: staged.specifications,
    materialsAndComposition: staged.ingredientsAndComposition || "Non-ingestible physical retail merchandise.",
    usageInstructions: staged.usageOrCareInstructions,
    warnings: staged.warnings,
    storageInfo: staged.storageInfo,
    additionalNotes: staged.additionalNotes,
    currency: "GBP",
    priceGbp: hasNumericPrice ? Number(staged.proposedGbpPrice).toFixed(2) : null,
    enquiryOnly: !hasNumericPrice,
    searchKeywords: [cat.name.toLowerCase(), targetSku.toLowerCase(), ...staged.tags.map((t) => t.toLowerCase())],
    searchTags: staged.tags.length > 0 ? staged.tags : [cat.name],
    materialSummary: (staged.ingredientsAndComposition || "").slice(0, 120),
    searchableText: `${staged.productName} ${staged.brand} ${staged.shortDescription} ${staged.storefrontDescription} ${cat.name} ${staged.tags.join(" ")}`,
    seoTitle: staged.seoTitle || `${staged.productName} | Shroom Bros UK`,
    seoDescription: staged.metaDescription || staged.shortDescription || staged.productName,
    seoNoIndex: !publishImmediately,
    workflowState: targetWorkflow,
    isDemo: staged.isFixture,
    featured: false,
    publicComplianceNotice: publishImmediately ? "Verified non-ingestible UK retail merchandise." : "Pending mandatory human UK retail compliance approval."
  }).returning();
  const stagedVars = await tx.select().from(stagedCatalogueVariants).where(eq12(stagedCatalogueVariants.stagedProductId, staged.id)).orderBy(asc4(stagedCatalogueVariants.sortOrder));
  if (stagedVars.length > 0) {
    for (const v of stagedVars) {
      const optionEntries = Object.entries(v.optionValues);
      let varSku = v.sku;
      const [varSkuCollision] = await tx.select({ id: productVariants.id }).from(productVariants).where(eq12(productVariants.sku, varSku)).limit(1);
      if (varSkuCollision) {
        varSku = `${varSku.slice(0, 28)}-${crypto10.randomBytes(2).toString("hex").toUpperCase()}`;
      }
      const varPriceRaw = v.priceGbp ?? staged.proposedGbpPrice;
      const [insertedVar] = await tx.insert(productVariants).values({
        productId: createdProduct.id,
        sku: varSku,
        supplierRef: v.supplierReference,
        label: v.variantName,
        optionName: optionEntries.length > 0 ? optionEntries.map(([k]) => k).join(" / ") : "Option",
        optionValue: optionEntries.length > 0 ? optionEntries.map(([, val]) => val).join(" / ") : v.variantName,
        priceGbp: varPriceRaw !== null ? Number(varPriceRaw).toFixed(2) : null,
        availability: v.stockStatus === "IN_STOCK" || v.inventoryQuantity !== null && v.inventoryQuantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK",
        weightGrams: v.weightGrams,
        dimensions: v.dimensions || null,
        active: v.active,
        sortOrder: v.sortOrder
      }).returning();
      await tx.insert(inventory).values({
        productId: createdProduct.id,
        variantId: insertedVar.id,
        quantity: v.inventoryQuantity ?? 0,
        lowStockThreshold: staged.lowStockThreshold,
        trackInventory: v.inventoryQuantity !== null,
        availability: v.stockStatus === "IN_STOCK" || v.inventoryQuantity !== null && v.inventoryQuantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK"
      });
    }
  }
  const stagedImgs = await tx.select().from(stagedCatalogueImages).where(eq12(stagedCatalogueImages.stagedProductId, staged.id)).orderBy(asc4(stagedCatalogueImages.displayOrder));
  if (stagedImgs.length > 0) {
    const validImgs = stagedImgs.filter((img) => Boolean(img.imageUrl));
    if (validImgs.length > 0) {
      await tx.insert(productImages).values(
        validImgs.map((img, idx) => ({
          productId: createdProduct.id,
          url: img.imageUrl,
          alt: img.altText || staged.productName,
          imageRole: img.imageRole,
          source: img.source,
          usageRightsStatus: img.usageRightsStatus,
          rightsEvidence: img.rightsEvidence,
          isPrimary: idx === 0,
          sortOrder: img.displayOrder
        }))
      );
    }
  }
  await tx.insert(governanceReviews).values({
    productId: createdProduct.id,
    reviewerUserId: publishImmediately && actor.uid ? actor.uid : null,
    workflowState: targetWorkflow,
    legalEligibilityVerified: publishImmediately,
    controlledSubstanceCleared: publishImmediately,
    reviewedAt: publishImmediately ? now : null,
    reviewNotes: publishImmediately ? `Cleared and published directly from acquisition record (${staged.stagingCode}) as non-ingestible physical merchandise.` : `Promoted from Phase 4 acquisition staging (${staged.stagingCode}). Awaiting human compliance approval.`
  });
  await tx.update(stagedCatalogueProducts).set({
    promotedProductId: createdProduct.id,
    updatedAt: now
  }).where(eq12(stagedCatalogueProducts.id, staged.id));
  await tx.insert(governanceAuditLog).values({
    entityType: "PRODUCT",
    entityLabel: `${createdProduct.name} (${createdProduct.sku})`,
    productId: createdProduct.id,
    actorUserId: actor.uid || null,
    actorEmail: actor.email,
    actorRole: actor.role,
    action: publishImmediately ? "AUTO_PUBLISHED_ORDINARY_MERCHANDISE" : "SUBMITTED_TO_STAGING",
    fromState: "PENDING_REVIEW",
    toState: targetWorkflow,
    reason: publishImmediately ? `Direct-published cleared non-ingestible merchandise from acquisition record ${staged.stagingCode}.` : `Promoted from Phase 4 acquisition record ${staged.stagingCode} into PENDING_REVIEW compliance queue.`
  });
  return { ok: true, statusCode: 201, productId: createdProduct.id };
}
async function promoteStagedProductToReviewQueue(stagedId, actor, options) {
  const db = assertDbConfigured3();
  const publishImmediately = Boolean(options?.publishImmediately) && actor.role === "OWNER_ADMIN";
  return db.transaction(
    (tx) => publishOrPromoteStagedProductInTx(tx, stagedId, actor, publishImmediately)
  );
}

// src/server/app.ts
function createApp(options) {
  const env = validateServerEnv();
  const app = express();
  const resolver = options?.sessionResolver ?? betterAuthSessionResolver;
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(securityHeadersMiddleware);
  app.use("/api", apiNoStoreMiddleware);
  app.use("/api", createOriginAndCorsMiddleware(env.appOrigin, env.betterAuthOrigin));
  const authRateLimiter = createRateLimitMiddleware({
    bucketName: "better-auth",
    windowMs: 6e4,
    maxRequests: 25
  });
  const publicFormRateLimiter = createRateLimitMiddleware({
    bucketName: "public-forms",
    windowMs: 6e4,
    maxRequests: 12
  });
  app.get("/api/auth/status", async (req, res) => {
    const readiness = getAuthReadinessStatus();
    if (!readiness.configured) {
      res.json({
        provider: "better-auth",
        configured: false,
        authenticated: false,
        session: null,
        reasonIfDisabled: readiness.reasonIfDisabled
      });
      return;
    }
    try {
      const session = await resolveServerAuthSession(req.headers);
      res.json({
        provider: "better-auth",
        configured: true,
        authenticated: Boolean(session),
        session: session ? {
          userId: session.userId,
          email: session.email,
          name: session.name,
          emailVerified: session.emailVerified,
          role: session.role
        } : null
      });
    } catch {
      res.json({
        provider: "better-auth",
        configured: true,
        authenticated: false,
        session: null
      });
    }
  });
  app.all("/api/auth/*", authRateLimiter, async (req, res, next) => {
    const auth = getBetterAuth();
    if (!auth) {
      const status = getAuthReadinessStatus();
      res.status(503).json({
        error: "Authentication provider is not configured.",
        code: "AUTH_NOT_CONFIGURED",
        message: status.reasonIfDisabled ?? "Better Auth requires Neon DATABASE_URL and BETTER_AUTH_SECRET to be configured."
      });
      return;
    }
    try {
      const handler = toNodeHandler(auth);
      await handler(req, res);
    } catch (err) {
      next(err);
    }
  });
  const standardJsonParser = express.json({ limit: "64kb" });
  const acquisitionFileJsonParser = express.json({ limit: "15mb" });
  app.use((req, res, next) => {
    if (req.path === "/api/admin/acquisition/inspect-file" || req.path === "/api/admin/acquisition/import-file" || req.path.endsWith("/updates/preview")) {
      acquisitionFileJsonParser(req, res, next);
      return;
    }
    standardJsonParser(req, res, next);
  });
  app.use(
    (err, _req, res, next) => {
      if (err.type === "entity.too.large") {
        res.status(413).json({ error: "Request payload exceeds allowed size limit.", code: "PAYLOAD_TOO_LARGE" });
        return;
      }
      if (err instanceof SyntaxError && err.status === 400) {
        res.status(400).json({ error: "Malformed JSON request payload.", code: "INVALID_JSON" });
        return;
      }
      next(err);
    }
  );
  app.get("/api/health", async (_req, res) => {
    const [dbHealth, authStatus, emailStatus] = await Promise.all([
      checkDatabaseConnectivity(),
      Promise.resolve(getAuthReadinessStatus()),
      Promise.resolve(getEmailConfigStatus())
    ]);
    res.json({
      status: "ok",
      service: "shroom-bros-uk-platform",
      currency: "GBP",
      architecture: "vercel-neon-drizzle-betterauth-resend",
      integrations: {
        database: {
          provider: "neon-postgresql",
          configured: dbHealth.configured,
          connected: dbHealth.connected
        },
        auth: {
          provider: "better-auth",
          configured: authStatus.configured
        },
        email: {
          provider: "resend",
          apiKeyConfigured: emailStatus.apiKeyConfigured,
          verifiedDomainActive: emailStatus.verifiedDomainActive,
          canSend: emailStatus.canSend
        },
        paymentsActive: false
      }
    });
  });
  app.get("/api/catalogue", async (req, res, next) => {
    try {
      if (Array.isArray(req.query.category) || Array.isArray(req.query.q) || Array.isArray(req.query.page) || Array.isArray(req.query.limit)) {
        res.status(400).json({ error: "Invalid query parameter format." });
        return;
      }
      const category = typeof req.query.category === "string" ? req.query.category : void 0;
      const q = typeof req.query.q === "string" ? req.query.q : void 0;
      const rawPage = Number(req.query.page ?? 1);
      const rawLimit = Number(req.query.limit ?? 300);
      const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
      const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(500, Math.floor(rawLimit)) : 300;
      const result = await listPublishedProducts({ category, q, page, limit });
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
      res.json({
        isDemoCatalogue: result.isDemoCatalogue,
        source: result.source,
        currency: "GBP",
        count: result.products.length,
        total: result.total,
        page: result.page,
        limit: result.limit,
        products: result.products
      });
    } catch (err) {
      next(err);
    }
  });
  app.get("/api/catalogue/:slug", async (req, res, next) => {
    try {
      const rawSlug = req.params.slug;
      const slug = Array.isArray(rawSlug) ? rawSlug[0] ?? "" : rawSlug ?? "";
      if (!/^[a-z0-9-]{2,120}$/i.test(slug)) {
        res.status(400).json({ error: "Invalid product slug format." });
        return;
      }
      const result = await getPublishedProductBySlug(slug);
      if (!result.product) {
        res.status(404).json({ error: "Published product not found." });
        return;
      }
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
      res.json({
        isDemoItem: result.isDemoItem,
        source: result.source,
        product: result.product
      });
    } catch (err) {
      next(err);
    }
  });
  app.get("/api/media/archive-image", async (req, res) => {
    const rawUrl = typeof req.query.url === "string" ? req.query.url.trim() : "";
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: "Invalid archive image URL." });
      return;
    }
    if (parsed.protocol !== "https:" || parsed.hostname !== "iiif.wellcomecollection.org" || !parsed.pathname.startsWith("/image/")) {
      res.status(403).json({ error: "Only allowlisted Wellcome Collection IIIF image URLs are permitted." });
      return;
    }
    try {
      const upstream = await fetch(parsed.toString(), {
        method: "GET",
        redirect: "manual",
        headers: {
          Accept: "image/jpeg,image/png,image/webp,image/*",
          "User-Agent": "ShroomBrosUK-CatalogueImporter/1.0"
        },
        signal: AbortSignal.timeout(1e4)
      });
      const contentType = upstream.headers.get("content-type") ?? "";
      if (!upstream.ok || !contentType.startsWith("image/")) {
        res.status(502).json({ error: "Archive image upstream did not return an image asset." });
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.byteLength === 0 || buf.byteLength > 5 * 1024 * 1024) {
        res.status(502).json({ error: "Archive image exceeded allowed size limits." });
        return;
      }
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800");
      res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
      res.send(buf);
    } catch {
      res.status(502).json({ error: "Unable to retrieve Wellcome archive image." });
    }
  });
  app.get(
    "/api/governance/staging",
    requireServerRoles(["OWNER_ADMIN", "COMPLIANCE_REVIEWER", "CATALOGUE_MANAGER"]),
    async (_req, res, next) => {
      try {
        const [stagingImports2, complianceLedger] = await Promise.all([
          listStagingQueueFromDb(),
          listComplianceLedgerFromDb()
        ]);
        res.json({ stagingImports: stagingImports2, complianceLedger });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/governance/staging/validate",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER"]),
    async (req, res, next) => {
      try {
        const actorUid = req.principal?.uid ?? "unverified";
        const result = await stageImportRecordInDb(req.body, actorUid);
        if (!result.accepted) {
          res.status(400).json({ accepted: false, errors: result.errors });
          return;
        }
        res.status(201).json({ accepted: true, record: result.record });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/governance/products/:id/transition",
    requireServerRoles(["OWNER_ADMIN", "COMPLIANCE_REVIEWER", "CATALOGUE_MANAGER"]),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const rawId = req.params.id;
        const productId = Array.isArray(rawId) ? rawId[0] ?? "" : rawId ?? "";
        if (!/^[a-z0-9-]{3,80}$/i.test(productId)) {
          res.status(400).json({ error: "Invalid product identifier." });
          return;
        }
        const parsed = validateGovernanceTransitionPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await transitionProductWorkflowInDb({
          productId,
          targetState: parsed.data.targetState,
          actorUid: req.principal.uid,
          actorRole: req.principal.role,
          reason: parsed.data.reason
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, auditEvent: outcome.auditEvent });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/governance/products/:id/material-edit",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER", "COMPLIANCE_REVIEWER"]),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const rawId = req.params.id;
        const productId = Array.isArray(rawId) ? rawId[0] ?? "" : rawId ?? "";
        if (!/^[a-z0-9-]{3,80}$/i.test(productId)) {
          res.status(400).json({ error: "Invalid product identifier." });
          return;
        }
        const parsed = validateMaterialEditPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await editMaterialComplianceFieldsInDb({
          productId,
          updates: parsed.data.updates,
          actorUid: req.principal.uid,
          actorRole: req.principal.role,
          reason: parsed.data.reason
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, auditEvent: outcome.auditEvent });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/governance/audit",
    requireServerRoles(["OWNER_ADMIN", "COMPLIANCE_REVIEWER"]),
    async (req, res, next) => {
      try {
        const productId = typeof req.query.productId === "string" ? req.query.productId : void 0;
        const events = await getAuditLogFromDb(productId);
        res.json({ events });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/governance/staff/roles",
    requireServerRoles(["OWNER_ADMIN"]),
    async (_req, res, next) => {
      try {
        const assignments = await listStaffRolesFromDb();
        res.json({ assignments });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/governance/staff/roles",
    requireServerRoles(["OWNER_ADMIN"]),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const parsed = validateStaffRoleAssignmentPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const result = await assignStaffRoleInDb({
          targetEmail: parsed.data.targetEmail,
          role: parsed.data.role,
          active: parsed.data.active,
          assignedByUserId: req.principal.uid,
          assignedByEmail: req.principal.email
        });
        if (!result.ok) {
          res.status(result.statusCode).json({ error: result.error });
          return;
        }
        res.json({
          accepted: true,
          emailNotificationStatus: result.emailNotificationStatus
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/governance/email-outbox",
    requireServerRoles(["OWNER_ADMIN", "COMPLIANCE_REVIEWER"]),
    async (_req, res, next) => {
      try {
        const records = await listOutboxRecords({ limit: 50 });
        res.json({ records });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/governance/email-outbox/retry",
    requireServerRoles(["OWNER_ADMIN"]),
    async (_req, res, next) => {
      try {
        const retried = await retryFailedOutboxEmails();
        res.json({ retriedCount: retried.length, results: retried });
      } catch (err) {
        next(err);
      }
    }
  );
  const STAFF_ROLES = ["OWNER_ADMIN", "COMPLIANCE_REVIEWER", "CATALOGUE_MANAGER"];
  const CATALOGUE_ROLES = ["OWNER_ADMIN", "CATALOGUE_MANAGER"];
  const REVIEWER_ROLES = ["OWNER_ADMIN", "COMPLIANCE_REVIEWER"];
  const OWNER_ONLY = ["OWNER_ADMIN"];
  const UUID_OR_ID_REGEX = /^[a-z0-9-]{3,80}$/i;
  app.get(
    "/api/admin/session",
    requireServerRoles(STAFF_ROLES, resolver),
    (req, res) => {
      res.json({
        authenticated: true,
        user: req.principal
      });
    }
  );
  app.get(
    "/api/admin/overview",
    requireServerRoles(STAFF_ROLES, resolver),
    async (_req, res, next) => {
      try {
        const overview = await getAdminOverviewMetrics();
        res.json(overview);
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/products",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminProducts({
          q: typeof req.query.q === "string" ? req.query.q : void 0,
          categoryId: typeof req.query.categoryId === "string" ? req.query.categoryId : void 0,
          status: typeof req.query.status === "string" ? req.query.status : void 0,
          includeArchived: req.query.includeArchived === "true",
          page,
          limit
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/products",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const parsed = validateAdminProductPayload(req.body, false);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" "), errors: parsed.errors });
          return;
        }
        if (parsed.data.publishNow && req.principal.role !== "OWNER_ADMIN") {
          res.status(403).json({
            error: "Only OWNER_ADMIN principals may publish new products immediately."
          });
          return;
        }
        const outcome = await createAdminProduct(parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.status(201).json({ accepted: true, productId: outcome.productId });
      } catch (err) {
        next(err);
      }
    }
  );
  app.patch(
    "/api/admin/products/:id",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid product ID." });
          return;
        }
        const parsed = validateAdminProductPayload(req.body, false);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" "), errors: parsed.errors });
          return;
        }
        const outcome = await updateAdminProduct(id, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({
          accepted: true,
          resetToPending: outcome.resetToPending,
          workflowState: outcome.workflowState
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.patch(
    "/api/admin/products/:id/status",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid product ID." });
          return;
        }
        const parsed = validateProductStatusTogglePayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await toggleAdminProductStatus(
          id,
          parsed.data.active,
          parsed.data.reason,
          {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role
          }
        );
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, workflowState: outcome.workflowState });
      } catch (err) {
        next(err);
      }
    }
  );
  app.delete(
    "/api/admin/products/:id",
    requireServerRoles(OWNER_ONLY, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid product ID." });
          return;
        }
        const reason = typeof req.body?.reason === "string" && req.body.reason.trim().length >= 5 ? req.body.reason.trim().slice(0, 300) : "Deleted product record via Admin Catalogue.";
        const outcome = await deleteAdminProduct(id, reason, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/products/:id/archive",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid product ID." });
          return;
        }
        const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
        if (reason.length < 5) {
          res.status(400).json({ error: "An archive reason (at least 5 characters) is required." });
          return;
        }
        const outcome = await archiveAdminProduct(id, reason, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/products/:id/transition",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid product ID." });
          return;
        }
        const parsed = validateGovernanceTransitionPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await transitionProductWorkflowInDb({
          productId: id,
          targetState: parsed.data.targetState,
          actorUid: req.principal.uid,
          actorEmail: req.principal.email,
          actorRole: req.principal.role,
          reason: parsed.data.reason
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, auditEvent: outcome.auditEvent });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/categories",
    requireServerRoles(STAFF_ROLES, resolver),
    async (_req, res, next) => {
      try {
        const categories = await listAdminCategories();
        res.json({ categories });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/categories",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const parsed = validateAdminCategoryPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await createAdminCategory(parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.status(201).json({ accepted: true, category: outcome.category });
      } catch (err) {
        next(err);
      }
    }
  );
  app.patch(
    "/api/admin/categories/:id",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid category ID." });
          return;
        }
        const parsed = validateAdminCategoryPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await updateAdminCategory(id, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, category: outcome.category });
      } catch (err) {
        next(err);
      }
    }
  );
  app.delete(
    "/api/admin/categories/:id",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid category ID." });
          return;
        }
        const reassignToCategoryId = typeof req.body?.reassignToCategoryId === "string" ? req.body.reassignToCategoryId.trim() : void 0;
        const outcome = await deleteOrReassignAdminCategory(id, reassignToCategoryId, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, reassignedCount: outcome.reassignedCount });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/inventory",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminInventory({
          q: typeof req.query.q === "string" ? req.query.q : void 0,
          lowStockOnly: req.query.lowStockOnly === "true",
          page,
          limit
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/inventory/:variantId/adjust",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const variantId = Array.isArray(req.params.variantId) ? req.params.variantId[0] : req.params.variantId;
        if (!variantId || !UUID_OR_ID_REGEX.test(variantId)) {
          res.status(400).json({ error: "Invalid variant identifier." });
          return;
        }
        const parsed = validateInventoryAdjustmentPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await adjustVariantInventory(variantId, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({
          accepted: true,
          newQuantity: outcome.newQuantity,
          availability: outcome.availability
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/staging",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminStaging({
          q: typeof req.query.q === "string" ? req.query.q : void 0,
          status: typeof req.query.status === "string" ? req.query.status : void 0,
          page,
          limit
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/staging",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        const actorUid = req.principal?.uid ?? "unverified";
        const result = await stageImportRecordInDb(req.body, actorUid);
        if (!result.accepted) {
          res.status(400).json({ accepted: false, errors: result.errors });
          return;
        }
        res.status(201).json({ accepted: true, record: result.record });
      } catch (err) {
        next(err);
      }
    }
  );
  app.patch(
    "/api/admin/staging/:id",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid staging identifier." });
          return;
        }
        const parsed = validateStagingUpdatePayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await updateAdminStagingMetadata(id, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/staging/:id/submit-review",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid staging identifier." });
          return;
        }
        const outcome = await submitStagingForHumanReview(id, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, productId: outcome.productId });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/staging/:id/reject",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid staging identifier." });
          return;
        }
        const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
        if (reason.length < 8) {
          res.status(400).json({ error: "Rejection reason (at least 8 characters) is required." });
          return;
        }
        const outcome = await rejectAdminStaging(id, reason, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/reviews",
    requireServerRoles(REVIEWER_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminReviews({
          q: typeof req.query.q === "string" ? req.query.q : void 0,
          status: typeof req.query.status === "string" ? req.query.status : void 0,
          page,
          limit
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/reviews/bulk-transition",
    requireServerRoles(REVIEWER_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const body = req.body ?? {};
        const parsed = validateGovernanceTransitionPayload({
          targetState: body.targetState,
          reason: body.reason
        });
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const rawIds = Array.isArray(body.productIds) ? body.productIds.filter(
          (id) => typeof id === "string" && UUID_OR_ID_REGEX.test(id)
        ) : void 0;
        const rawSelectAll = body.selectAllMatching && typeof body.selectAllMatching === "object" ? body.selectAllMatching : void 0;
        if ((!rawIds || rawIds.length === 0) && !rawSelectAll) {
          res.status(400).json({ error: "Select at least one product or enable selectAllMatching." });
          return;
        }
        const outcome = await bulkTransitionProductWorkflowsInDb({
          productIds: rawIds && rawIds.length > 0 ? rawIds : void 0,
          selectAllMatching: rawSelectAll ? {
            q: typeof rawSelectAll.q === "string" ? rawSelectAll.q : void 0,
            status: typeof rawSelectAll.status === "string" ? rawSelectAll.status : void 0,
            categoryId: typeof rawSelectAll.categoryId === "string" && (rawSelectAll.categoryId === "ALL" || UUID_OR_ID_REGEX.test(rawSelectAll.categoryId)) ? rawSelectAll.categoryId : void 0
          } : void 0,
          targetState: parsed.data.targetState,
          autoStartReview: body.autoStartReview === true,
          actorUid: req.principal.uid,
          actorEmail: req.principal.email,
          actorRole: req.principal.role,
          reason: parsed.data.reason
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({
          accepted: true,
          updatedCount: outcome.updatedCount,
          skippedCount: outcome.skippedCount,
          targetState: outcome.targetState
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/audit",
    requireServerRoles(REVIEWER_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminAuditLog({
          q: typeof req.query.q === "string" ? req.query.q : void 0,
          actorRole: typeof req.query.actorRole === "string" ? req.query.actorRole : void 0,
          entityType: typeof req.query.entityType === "string" ? req.query.entityType : void 0,
          fromDate: typeof req.query.fromDate === "string" ? req.query.fromDate : void 0,
          toDate: typeof req.query.toDate === "string" ? req.query.toDate : void 0,
          page,
          limit
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/staff",
    requireServerRoles(OWNER_ONLY, resolver),
    async (_req, res, next) => {
      try {
        const staff = await listAdminStaffDirectory();
        res.json({ staff });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/staff/role",
    requireServerRoles(OWNER_ONLY, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const parsed = validateStaffRoleAssignmentPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : void 0;
        const outcome = await assignStaffRoleInDb({
          targetEmail: parsed.data.targetEmail,
          role: parsed.data.role,
          active: parsed.data.active,
          assignedByUserId: req.principal.uid,
          assignedByEmail: req.principal.email,
          reason
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({
          accepted: true,
          emailNotificationStatus: outcome.emailNotificationStatus
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/staff/provision",
    requireServerRoles(OWNER_ONLY, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const parsed = validateStaffProvisionPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await provisionStaffAccountInDb({
          name: parsed.data.name,
          email: parsed.data.email,
          role: parsed.data.role,
          reason: parsed.data.reason,
          actor: {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role
          }
        });
        res.status(outcome.statusCode).json({
          accepted: outcome.ok,
          error: outcome.error,
          emailNotificationStatus: outcome.emailNotificationStatus
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/email-outbox",
    requireServerRoles(REVIEWER_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listAdminEmailOutbox({
          q: typeof req.query.q === "string" ? req.query.q : void 0,
          status: typeof req.query.status === "string" ? req.query.status : void 0,
          page,
          limit
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/email-outbox/retry",
    requireServerRoles(OWNER_ONLY, resolver),
    async (req, res, next) => {
      try {
        const eventId = typeof req.body?.eventId === "string" ? req.body.eventId : void 0;
        const retried = await retryFailedOutboxEmails({ eventId });
        res.json({ retriedCount: retried.length, results: retried });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/acquisition/overview",
    requireServerRoles(STAFF_ROLES, resolver),
    async (_req, res, next) => {
      try {
        const data = await getAcquisitionOverview();
        res.json(data);
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/acquisition/products",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listStagedCatalogueProducts({
          q: typeof req.query.q === "string" ? req.query.q : void 0,
          completeness: typeof req.query.completeness === "string" ? req.query.completeness : void 0,
          complianceStatus: typeof req.query.complianceStatus === "string" ? req.query.complianceStatus : void 0,
          page,
          limit
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.patch(
    "/api/admin/acquisition/products/:id",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid staged product ID." });
          return;
        }
        const parsed = validateStagedProductPatchPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await updateStagedCatalogueProduct(id, parsed.data, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true, completeness: outcome.completeness });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/acquisition/products/:id/promote",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid staged product ID." });
          return;
        }
        const publishImmediately = Boolean(req.body?.publishImmediately);
        if (publishImmediately && req.principal.role !== "OWNER_ADMIN") {
          res.status(403).json({
            error: "Only OWNER_ADMIN principals may publish staged merchandise directly."
          });
          return;
        }
        const outcome = await promoteStagedProductToReviewQueue(
          id,
          {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role
          },
          { publishImmediately }
        );
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.status(201).json({ accepted: true, productId: outcome.productId });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/acquisition/discover-live",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const parsed = validateLiveDiscoverPayload(req.body ?? {});
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        if (parsed.data.autoPublish && req.principal.role !== "OWNER_ADMIN") {
          res.status(403).json({
            error: "Only OWNER_ADMIN principals may auto-publish discovered UK/EU merchandise."
          });
          return;
        }
        const discovered = await discoverLiveUkEuProducts({
          includeWellcome: parsed.data.includeWellcome,
          includePrintful: parsed.data.includePrintful,
          limitPerSource: parsed.data.limitPerSource
        });
        const outcome = await runAcquisitionImportBatch({
          sourceName: "Live UK/EU Accessible Catalogues (Wellcome Open API + Printful UK/EU)",
          sourceUrl: "https://api.wellcomecollection.org/catalogue/v2/works",
          sourceType: "LIVE_UK_EU_API_DISCOVERY",
          sourceRightsStatus: "OPEN_ARCHIVE_AND_SUPPLIER_CATALOG",
          sourceFormat: "JSON",
          sourceRowsCount: discovered.discoveredRecords.length,
          preMappingErrors: discovered.errors.map((e) => ({
            sourceReference: e.source,
            error: e.error
          })),
          records: discovered.discoveredRecords,
          actor: {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role
          },
          dryRun: parsed.data.dryRun,
          autoPublishEligibleMerch: parsed.data.autoPublish
        });
        res.status(parsed.data.dryRun ? 200 : outcome.ok ? 201 : 400).json({
          ...outcome,
          sourcesChecked: discovered.sourcesChecked,
          discoveryErrors: discovered.errors
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/acquisition/import",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const parsed = validateAcquisitionBatchImportPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        if (parsed.data.autoPublish && req.principal.role !== "OWNER_ADMIN") {
          res.status(403).json({
            error: "Only OWNER_ADMIN principals may auto-publish imported merchandise."
          });
          return;
        }
        if (parsed.data.useFixtures && process.env.NODE_ENV === "production") {
          res.status(403).json({
            error: "Test fixture imports are blocked when NODE_ENV=production."
          });
          return;
        }
        const records = parsed.data.useFixtures ? PHASE4_TEST_FIXTURE_RECORDS : parsed.data.records;
        const outcome = await runAcquisitionImportBatch({
          sourceName: parsed.data.sourceName,
          sourceUrl: parsed.data.sourceUrl,
          sourceType: parsed.data.sourceType,
          records,
          actor: {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role
          },
          dryRun: parsed.data.dryRun,
          atomicRollbackOnError: parsed.data.atomicRollbackOnError,
          autoPublishEligibleMerch: parsed.data.autoPublish
        });
        res.status(outcome.ok ? 201 : 400).json(outcome);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/acquisition/inspect-file",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        const parsed = validateSupplierFileInspectPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const inspected = await inspectSupplierSource(parsed.data);
        res.json({
          format: inspected.format,
          fileName: inspected.fileName,
          totalSourceRows: inspected.totalSourceRows,
          detectedColumns: inspected.detectedColumns,
          sampleRows: inspected.sampleRows,
          suggestedMapping: inspected.suggestedMapping,
          unmappedColumns: inspected.unmappedColumns
        });
      } catch (err) {
        if (err instanceof Error) {
          res.status(400).json({ error: err.message });
          return;
        }
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/acquisition/import-file",
    requireServerRoles(CATALOGUE_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const parsed = validateSupplierFileImportPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        if (parsed.data.autoPublish && req.principal.role !== "OWNER_ADMIN") {
          res.status(403).json({
            error: "Only OWNER_ADMIN principals may auto-publish uploaded supplier merchandise."
          });
          return;
        }
        const inspected = await inspectSupplierSource({
          fileName: parsed.data.fileName,
          buffer: parsed.data.buffer,
          explicitFormat: parsed.data.explicitFormat
        });
        const effectiveMapping = Object.keys(parsed.data.columnMapping).length > 0 ? parsed.data.columnMapping : inspected.suggestedMapping;
        const mapped = mapSupplierRowsToRecords({
          format: inspected.format,
          rows: inspected.rows,
          mapping: effectiveMapping,
          sourceName: parsed.data.sourceName,
          sourceUrl: parsed.data.sourceUrl,
          defaultSupplierName: parsed.data.supplierName
        });
        const outcome = await runAcquisitionImportBatch({
          sourceName: parsed.data.sourceName,
          sourceUrl: parsed.data.sourceUrl,
          sourceType: `AUTHORISED_SUPPLIER_${mapped.format}`,
          sourceFormat: mapped.format,
          sourceRowsCount: mapped.sourceRowsCount,
          preMappingErrors: mapped.validationErrors.map((e) => ({
            sourceReference: `Row ${e.rowNumber} (${e.sourceReference})`,
            sku: e.sku,
            error: e.error
          })),
          records: mapped.mappedRecords,
          actor: {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role
          },
          dryRun: parsed.data.dryRun,
          atomicRollbackOnError: parsed.data.atomicRollbackOnError,
          autoPublishEligibleMerch: parsed.data.autoPublish
        });
        res.status(outcome.ok || parsed.data.dryRun ? parsed.data.dryRun ? 200 : 201 : 400).json({
          ...outcome,
          unmappedColumns: mapped.unmappedColumns
        });
      } catch (err) {
        if (err instanceof Error && err.message !== "DATABASE_NOT_CONFIGURED") {
          res.status(400).json({ error: err.message });
          return;
        }
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/acquisition/variants",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listStagedVariantsReview({
          q: typeof req.query.q === "string" ? req.query.q : void 0,
          page,
          limit
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/acquisition/duplicates",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        const status = typeof req.query.status === "string" ? req.query.status : "ALL";
        const result = await listDuplicateCandidates(status);
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/acquisition/duplicates/:id/resolve",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        if (!req.principal) {
          res.status(401).json({ error: "Authentication required." });
          return;
        }
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if (!id || !UUID_OR_ID_REGEX.test(id)) {
          res.status(400).json({ error: "Invalid duplicate candidate ID." });
          return;
        }
        const parsed = validateDuplicateResolutionPayload(req.body);
        if (!parsed.valid || !parsed.data) {
          res.status(400).json({ error: parsed.errors.join(" ") });
          return;
        }
        const outcome = await resolveDuplicateCandidate(
          id,
          parsed.data.decision,
          parsed.data.notes,
          {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role
          }
        );
        if (!outcome.ok) {
          res.status(outcome.statusCode).json({ error: outcome.error });
          return;
        }
        res.json({ accepted: true });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/acquisition/categories",
    requireServerRoles(STAFF_ROLES, resolver),
    async (_req, res, next) => {
      try {
        const result = await listAcquisitionCategoryHierarchy();
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/acquisition/batches",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit);
        const result = await listImportBatches({ page, limit });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.get("/api/blog", async (req, res, next) => {
    try {
      await publishDueScheduledBlogs().catch(() => {
      });
      const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit ?? 18);
      const search = typeof req.query.search === "string" ? req.query.search : void 0;
      const category = typeof req.query.category === "string" ? req.query.category : void 0;
      const result = await listPublishedBlogPosts({ page, limit, search, category });
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
      res.json(result);
    } catch (err) {
      next(err);
    }
  });
  app.get("/api/blog/:slug", async (req, res, next) => {
    try {
      const post = await getPublishedBlogPostBySlug(req.params.slug);
      if (!post) {
        res.status(404).json({ error: "Article not found." });
        return;
      }
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
      res.json({ post });
    } catch (err) {
      next(err);
    }
  });
  app.get("/api/shroomdex", async (req, res, next) => {
    try {
      const search = typeof req.query.search === "string" ? req.query.search : void 0;
      const potencyRaw = typeof req.query.potency === "string" ? Number(req.query.potency) : void 0;
      const entries = await listShroomdexEntries({
        search,
        potencyLevel: Number.isFinite(potencyRaw) ? potencyRaw : void 0
      });
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
      res.json({ entries });
    } catch (err) {
      next(err);
    }
  });
  app.get(
    "/api/admin/blog",
    requireServerRoles(STAFF_ROLES, resolver),
    async (req, res, next) => {
      try {
        const { page, limit } = sanitizePaginationQuery(req.query.page, req.query.limit ?? 24);
        const search = typeof req.query.search === "string" ? req.query.search : void 0;
        const category = typeof req.query.category === "string" ? req.query.category : void 0;
        const result = await listPublishedBlogPosts({
          page,
          limit,
          search,
          category,
          includeScheduled: true
        });
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post("/api/newsletter", publicFormRateLimiter, async (req, res, next) => {
    try {
      const outcome = validateNewsletterPayload(req.body);
      if (!outcome.valid || !outcome.data) {
        res.status(400).json({ accepted: false, errors: outcome.errors });
        return;
      }
      const baseUrl = env.appOrigin ?? `${req.protocol}://${req.get("host") ?? "shroombros.uk"}`;
      const result = await recordNewsletterSubscription({
        email: outcome.data.email,
        consentSource: "storefront_footer",
        appBaseUrl: baseUrl
      });
      res.status(200).json({
        accepted: result.accepted,
        persisted: result.persisted,
        alreadySubscribed: result.alreadySubscribed,
        emailStatus: result.emailStatus,
        message: result.message
      });
    } catch (err) {
      next(err);
    }
  });
  app.get("/api/newsletter/unsubscribe", async (req, res, next) => {
    try {
      const token = typeof req.query.token === "string" ? req.query.token : "";
      const result = await unsubscribeNewsletterByToken(token);
      if (!result.ok) {
        res.status(400).json({ ok: false, message: result.message });
        return;
      }
      res.status(200).json({ ok: true, message: result.message });
    } catch (err) {
      next(err);
    }
  });
  app.post("/api/orders", publicFormRateLimiter, async (req, res, next) => {
    try {
      const body = req.body ?? {};
      const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
      const email = typeof body.email === "string" ? body.email.trim() : "";
      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      const country = typeof body.country === "string" ? body.country.trim() : "";
      const addressLine1 = typeof body.addressLine1 === "string" ? body.addressLine1.trim() : "";
      const city = typeof body.city === "string" ? body.city.trim() : "";
      const postcode = typeof body.postcode === "string" ? body.postcode.trim() : "";
      const notes = typeof body.notes === "string" ? body.notes.trim() : "";
      const rawShippingMethod = typeof body.shippingMethod === "string" ? body.shippingMethod.trim().toLowerCase() : "uk";
      const shippingMethod = rawShippingMethod === "europe" || rawShippingMethod === "international" ? rawShippingMethod : "uk";
      const rawPaymentMethod = typeof body.paymentMethod === "string" ? body.paymentMethod.trim().toLowerCase() : "bank_transfer";
      const paymentMethod = rawPaymentMethod === "crypto" ? "crypto" : "bank_transfer";
      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (fullName.length < 2 || !email.includes("@") || phone.length < 6 || addressLine1.length < 3 || city.length < 2 || postcode.length < 3) {
        res.status(400).json({ accepted: false, error: "Please complete all required delivery fields including a valid phone number." });
        return;
      }
      if (shippingMethod !== "uk" && country.length < 2) {
        res.status(400).json({ accepted: false, error: "Please enter your destination country." });
        return;
      }
      if (rawItems.length === 0) {
        res.status(400).json({ accepted: false, error: "Your shopping bag is empty." });
        return;
      }
      let subtotalGbp = 0;
      let totalBulkSavingsGbp = 0;
      let hasBulkTierDiscount = false;
      const lines = [];
      const orderItems = [];
      const wholeCartQty = WHOLESALE_CONFIG.tierCountingMode === "wholeCart" ? rawItems.reduce(
        (sum, it) => sum + Math.max(1, Math.min(WHOLESALE_CONFIG.maxLineQty, Math.floor(Number(it.quantity ?? 1)))),
        0
      ) : void 0;
      for (const item of rawItems) {
        const qty = Math.max(
          1,
          Math.min(WHOLESALE_CONFIG.maxLineQty, Math.floor(Number(item.quantity ?? 1)))
        );
        const rawBase = Number(item.basePriceGbp ?? item.unitPriceGbp ?? 0);
        const rawSale = item.salePriceGbp !== void 0 && item.salePriceGbp !== null ? Number(item.salePriceGbp) : null;
        if (!Number.isFinite(rawBase) || rawBase <= 0) continue;
        const tiered = getLineTotalGbp(rawBase, rawSale, qty, wholeCartQty);
        if (tiered.discountPercent > 0) hasBulkTierDiscount = true;
        totalBulkSavingsGbp += tiered.savingsGbp;
        subtotalGbp += tiered.lineTotalGbp;
        const name = String(item.name ?? "Product");
        const variantLabel = String(item.variantLabel ?? "Standard");
        const sku = String(item.sku ?? "ITEM");
        orderItems.push({ sku, name, variantLabel, quantity: qty, unitPriceGbp: tiered.unitPriceGbp });
        lines.push(`${qty}x ${name} (${variantLabel}) @ \xA3${tiered.unitPriceGbp.toFixed(2)}`);
      }
      subtotalGbp = Math.round(subtotalGbp * 100) / 100;
      if (subtotalGbp < 100) {
        res.status(400).json({ accepted: false, error: "Minimum order value is \xA3100.00 (GBP)." });
        return;
      }
      const shippingLabel = shippingMethod === "europe" ? "European Shipping" : shippingMethod === "international" ? "International Shipping" : "UK Shipping";
      const shippingGbp = shippingMethod === "europe" ? 19.99 : shippingMethod === "international" ? 29.99 : subtotalGbp > 500 ? 0 : 9.99;
      const resolvedCountry = country || "United Kingdom";
      const seasonalPromo = calculateSeasonalPromoDiscount(subtotalGbp, {
        hasBulkTierDiscount
      });
      const seasonalDiscountGbp = seasonalPromo.discountGbp;
      const discountedSubtotalGbp = Math.max(0, subtotalGbp - seasonalDiscountGbp);
      const cryptoDiscountGbp = paymentMethod === "crypto" ? Math.round(discountedSubtotalGbp * 0.05 * 100) / 100 : 0;
      const totalGbp = Math.round((discountedSubtotalGbp - cryptoDiscountGbp + shippingGbp) * 100) / 100;
      const discountNotes = [
        notes,
        seasonalDiscountGbp > 0 && seasonalPromo.appliedLabel ? `${seasonalPromo.appliedLabel} (-\xA3${seasonalDiscountGbp.toFixed(2)})` : "",
        cryptoDiscountGbp > 0 ? `5% Crypto Discount (-\xA3${cryptoDiscountGbp.toFixed(2)})` : ""
      ].filter(Boolean).join(" | ");
      const savedOrder = await createOrder({
        customerName: fullName,
        customerEmail: email,
        customerPhone: phone,
        country: resolvedCountry,
        addressLine1,
        city,
        postcode,
        shippingMethod,
        shippingLabel,
        paymentMethod,
        subtotalGbp,
        shippingGbp,
        totalGbp,
        items: orderItems,
        customerNotes: discountNotes,
        excludeFromSocialProof: Boolean(body.excludeFromSocialProof)
      });
      const emailDispatch = await sendOrderEmails({
        orderReference: savedOrder.orderReference,
        orderCreatedAt: savedOrder.createdAt,
        customerName: fullName,
        customerEmail: email,
        customerPhone: phone,
        addressLine1,
        city,
        postcode,
        country: resolvedCountry,
        shippingMethod,
        shippingLabel,
        shippingGbp,
        subtotalGbp,
        bulkSavingsGbp: Math.round(totalBulkSavingsGbp * 100) / 100,
        seasonalDiscountGbp,
        seasonalPromoLabel: seasonalPromo.appliedLabel,
        cryptoDiscountGbp,
        totalGbp,
        paymentMethod,
        items: orderItems,
        customerNotes: notes,
        excludeFromSocialProof: Boolean(body.excludeFromSocialProof)
      }).catch(() => null);
      res.status(200).json({
        accepted: true,
        orderId: savedOrder.id,
        orderReference: savedOrder.orderReference,
        contactOrderToken: createSignedOrderContactToken(savedOrder.orderReference),
        shippingMethod,
        shippingLabel,
        subtotalGbp,
        seasonalDiscountGbp,
        seasonalPromoLabel: seasonalPromo.appliedLabel,
        cryptoDiscountGbp,
        shippingGbp,
        totalGbp,
        emailDispatch: emailDispatch ? {
          adminNotificationStatus: emailDispatch.adminNotification.deliveryStatus,
          customerConfirmationStatus: emailDispatch.customerConfirmation.deliveryStatus
        } : null
      });
    } catch (err) {
      next(err);
    }
  });
  app.post("/api/orders/track", publicFormRateLimiter, async (req, res, next) => {
    try {
      const body = req.body ?? {};
      const orderReference = typeof body.orderReference === "string" ? body.orderReference.trim() : "";
      const email = typeof body.email === "string" ? body.email.trim() : "";
      if (orderReference.length < 4 || !email.includes("@")) {
        res.status(400).json({ found: false, error: "Please enter a valid order reference and billing email." });
        return;
      }
      const order = await findOrderForTracking(orderReference, email);
      if (!order) {
        res.status(404).json({
          found: false,
          error: "No matching order was found for that reference and email address."
        });
        return;
      }
      res.status(200).json({
        found: true,
        order: {
          orderReference: order.orderReference,
          contactOrderToken: createSignedOrderContactToken(order.orderReference),
          status: order.status,
          shippingLabel: order.shippingLabel,
          shippingGbp: order.shippingGbp,
          subtotalGbp: order.subtotalGbp,
          totalGbp: order.totalGbp,
          trackingNumber: order.trackingNumber,
          country: order.country,
          city: order.city,
          items: order.items,
          createdAt: order.createdAt,
          updatedAt: order.updatedAt
        }
      });
    } catch (err) {
      next(err);
    }
  });
  app.get(
    "/api/admin/orders",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER", "COMPLIANCE_REVIEWER"], resolver),
    async (req, res, next) => {
      try {
        const q = typeof req.query.q === "string" ? req.query.q : void 0;
        const status = typeof req.query.status === "string" ? req.query.status : void 0;
        const rawPage = Number(req.query.page ?? 1);
        const rawLimit = Number(req.query.limit ?? 30);
        const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
        const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 30;
        const result = await listAdminOrders({ q, status, page, limit });
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  app.patch(
    "/api/admin/orders/:id",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER"], resolver),
    async (req, res, next) => {
      try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] ?? "" : req.params.id ?? "";
        const body = req.body ?? {};
        const patch = {};
        if (typeof body.status === "string" && VALID_ORDER_STATUSES.has(body.status)) {
          patch.status = body.status;
        }
        if (typeof body.customerName === "string" && body.customerName.trim()) {
          patch.customerName = body.customerName.trim();
        }
        if (typeof body.customerEmail === "string" && body.customerEmail.trim()) {
          patch.customerEmail = body.customerEmail.trim();
        }
        if (typeof body.country === "string") {
          patch.country = body.country.trim();
        }
        if (typeof body.addressLine1 === "string" && body.addressLine1.trim()) {
          patch.addressLine1 = body.addressLine1.trim();
        }
        if (typeof body.city === "string" && body.city.trim()) {
          patch.city = body.city.trim();
        }
        if (typeof body.postcode === "string" && body.postcode.trim()) {
          patch.postcode = body.postcode.trim();
        }
        if (body.shippingMethod === "uk" || body.shippingMethod === "europe" || body.shippingMethod === "international") {
          patch.shippingMethod = body.shippingMethod;
        }
        if (typeof body.shippingGbp === "number" && Number.isFinite(body.shippingGbp) && body.shippingGbp >= 0) {
          patch.shippingGbp = body.shippingGbp;
        }
        if (body.paymentMethod === "bank_transfer" || body.paymentMethod === "crypto") {
          patch.paymentMethod = body.paymentMethod;
        }
        if (typeof body.trackingNumber === "string") {
          patch.trackingNumber = body.trackingNumber.trim();
        }
        if (typeof body.customerNotes === "string") {
          patch.customerNotes = body.customerNotes.trim();
        }
        if (typeof body.customerPhone === "string") {
          patch.customerPhone = body.customerPhone.trim();
        }
        if (typeof body.adminNotes === "string") {
          patch.adminNotes = body.adminNotes.trim();
        }
        const result = await updateAdminOrder(id, patch, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!result) {
          res.status(404).json({ error: "Order not found." });
          return;
        }
        res.status(200).json({
          order: result.order,
          statusEmailStatus: result.statusEmailStatus
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.delete(
    "/api/admin/orders/:id",
    requireServerRoles(["OWNER_ADMIN"], resolver),
    async (req, res, next) => {
      try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] ?? "" : req.params.id ?? "";
        const deleted = await deleteAdminOrder(id, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        if (!deleted) {
          res.status(404).json({ error: "Order not found." });
          return;
        }
        res.status(200).json({ deleted: true });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/orders/:id/updates",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER", "COMPLIANCE_REVIEWER"], resolver),
    async (req, res, next) => {
      try {
        const id = String(req.params.id ?? "").trim();
        const data = await listOrderCommunications(id);
        if (!data) {
          res.status(404).json({ error: "Order not found." });
          return;
        }
        res.status(200).json(data);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/orders/:id/updates/preview",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER"], resolver),
    async (req, res, next) => {
      try {
        const id = String(req.params.id ?? "").trim();
        const body = req.body ?? {};
        if (!["payment", "tracking", "message", "request"].includes(body.type)) {
          res.status(400).json({ error: "Invalid update type." });
          return;
        }
        const preview = await previewOrderUpdate(id, body, {
          uid: req.principal.uid,
          email: req.principal.email,
          role: req.principal.role
        });
        res.status(200).json(preview);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unable to preview email.";
        if (msg === "ORDER_NOT_FOUND") {
          res.status(404).json({ error: "Order not found." });
          return;
        }
        if (msg.startsWith("Invalid ") || msg.includes("limit") || msg.includes("HTTPS")) {
          res.status(400).json({ error: msg });
          return;
        }
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/orders/:id/updates/send",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER"], resolver),
    async (req, res, next) => {
      try {
        const id = String(req.params.id ?? "").trim();
        const body = req.body ?? {};
        if (!body.previewId || !body.updateId) {
          res.status(400).json({ error: "previewId and updateId are required." });
          return;
        }
        const result = await sendPreviewedOrderUpdate(
          id,
          {
            previewId: String(body.previewId),
            updateId: String(body.updateId),
            paymentDetailsChecked: Boolean(body.paymentDetailsChecked),
            sendTestToMe: Boolean(body.sendTestToMe)
          },
          {
            uid: req.principal.uid,
            email: req.principal.email,
            role: req.principal.role
          }
        );
        res.status(200).json(result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unable to send order update email.";
        if (msg.startsWith("PREVIEW_") || msg.startsWith("Rate limit") || msg.startsWith("Please confirm")) {
          res.status(400).json({ error: msg });
          return;
        }
        next(err);
      }
    }
  );
  app.post("/api/wholesale/invoice/pdf", publicFormRateLimiter, async (req, res, next) => {
    try {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      const body = req.body ?? {};
      const selections = Array.isArray(body.selections) ? body.selections : [];
      const record = await createServerProformaInvoice({
        selections,
        buyerName: typeof body.buyerName === "string" ? body.buyerName : "",
        buyerCompany: typeof body.buyerCompany === "string" ? body.buyerCompany : "",
        buyerEmail: typeof body.buyerEmail === "string" ? body.buyerEmail : "",
        buyerPhone: typeof body.buyerPhone === "string" ? body.buyerPhone : "",
        buyerNotes: typeof body.buyerNotes === "string" ? body.buyerNotes : "",
        status: "GENERATED"
      });
      const pdfBytes = await buildProformaInvoicePdf(record);
      const dateStamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const fileName = `Invoice-ShroomBrosUK-${record.invoiceNumber}-${dateStamp}.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
      res.setHeader("X-Invoice-Number", record.invoiceNumber);
      res.status(200).send(Buffer.from(pdfBytes));
    } catch (err) {
      if (err instanceof Error && (err.message.includes("Select at least") || err.message.includes("Minimum wholesale") || err.message.includes("No eligible"))) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    }
  });
  app.post("/api/wholesale/invoice/email", publicFormRateLimiter, async (req, res, next) => {
    try {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      const body = req.body ?? {};
      if (typeof body.website === "string" && body.website.trim().length > 0) {
        res.status(200).json({ sent: true, message: "Proforma invoice sent." });
        return;
      }
      const buyerEmail = typeof body.buyerEmail === "string" ? body.buyerEmail.trim().toLowerCase() : "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(buyerEmail) || buyerEmail.length > 254) {
        res.status(400).json({ error: "Please enter a valid email address." });
        return;
      }
      const selections = Array.isArray(body.selections) ? body.selections : [];
      const copyToStore = Boolean(body.copyToStore);
      const record = await createServerProformaInvoice({
        selections,
        buyerName: typeof body.buyerName === "string" ? body.buyerName : "",
        buyerCompany: typeof body.buyerCompany === "string" ? body.buyerCompany : "",
        buyerEmail,
        buyerNotes: typeof body.buyerNotes === "string" ? body.buyerNotes : "",
        copyToStore,
        status: "EMAILED"
      });
      const pdfBytes = await buildProformaInvoicePdf(record);
      const dateStamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const pdfFilename = `Invoice-ShroomBrosUK-${record.invoiceNumber}-${dateStamp}.pdf`;
      const issuedAtFormatted = new Date(record.createdAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
      const validUntilFormatted = new Date(record.expiresAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
      const resumeUrl = `https://shroombros.uk/wholesale?invoice=${record.resumeToken}`;
      const dispatch = await sendWholesaleProformaInvoiceEmail({
        invoiceNumber: record.invoiceNumber,
        buyerName: record.buyerName,
        buyerEmail: record.buyerEmail,
        buyerNotes: record.buyerNotes,
        issuedAtFormatted,
        validUntilFormatted,
        totalUnits: record.totalUnits,
        retailSubtotalGbp: record.retailSubtotalGbp,
        tierSavingsGbp: record.tierSavingsGbp,
        grandTotalGbp: record.grandTotalGbp,
        resumeUrl,
        items: record.items,
        pdfBuffer: Buffer.from(pdfBytes),
        pdfFilename,
        copyToStore
      });
      res.status(200).json({
        sent: true,
        invoiceNumber: record.invoiceNumber,
        resumeUrl,
        deliveryStatus: dispatch.buyerDispatch.deliveryStatus,
        message: `Proforma invoice ${record.invoiceNumber} has been prepared for ${buyerEmail}.`
      });
    } catch (err) {
      if (err instanceof Error && (err.message.includes("Select at least") || err.message.includes("Minimum wholesale") || err.message.includes("No eligible"))) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    }
  });
  app.get("/api/wholesale/invoice/resume/:token", publicFormRateLimiter, async (req, res, next) => {
    try {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      const token = Array.isArray(req.params.token) ? req.params.token[0] ?? "" : req.params.token ?? "";
      const found = await findProformaInvoiceByResumeToken(token);
      if (!found) {
        res.status(404).json({ error: "Proforma invoice link not found or invalid." });
        return;
      }
      res.status(200).json(found);
    } catch (err) {
      next(err);
    }
  });
  app.get(
    "/api/admin/wholesale-invoices",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER"], resolver),
    async (_req, res, next) => {
      try {
        const items = await listAdminWholesaleInvoices();
        res.status(200).json({ items });
      } catch (err) {
        next(err);
      }
    }
  );
  app.get(
    "/api/admin/wholesale-inquiries",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER"], resolver),
    async (_req, res, next) => {
      try {
        const db = getDb();
        if (!db) {
          res.status(503).json({ error: "DATABASE_NOT_CONFIGURED" });
          return;
        }
        const rows = await db.select().from(contactSubmissions).where(eq13(contactSubmissions.topic, "Wholesale & Bulk Inquiry")).orderBy(desc11(contactSubmissions.createdAt)).limit(100);
        res.status(200).json({
          items: rows.map((r) => ({
            id: r.id,
            referenceCode: r.referenceCode,
            name: r.name,
            email: r.email,
            message: r.message,
            status: r.status,
            createdAt: r.createdAt.toISOString()
          }))
        });
      } catch (err) {
        next(err);
      }
    }
  );
  app.post("/api/contact", publicFormRateLimiter, async (req, res, next) => {
    try {
      const outcome = validateContactPayload(req.body);
      if (!outcome.valid || !outcome.data) {
        res.status(400).json({ accepted: false, errors: outcome.errors });
        return;
      }
      const result = await recordContactSubmission(outcome.data);
      if (result.duplicateDetected) {
        res.status(409).json({
          accepted: false,
          duplicateDetected: true,
          errors: [result.message]
        });
        return;
      }
      res.status(200).json({
        accepted: result.accepted,
        persisted: result.persisted,
        referenceCode: result.referenceCode,
        supportEmail: "support@shroombros.uk",
        emailDispatch: result.emailDispatch,
        message: result.message
      });
    } catch (err) {
      next(err);
    }
  });
  app.post("/api/wholesale-inquiry", publicFormRateLimiter, async (req, res, next) => {
    try {
      const body = req.body ?? {};
      if (typeof body.website === "string" && body.website.trim().length > 0) {
        res.status(200).json({ accepted: true, message: "Thank you for your wholesale inquiry." });
        return;
      }
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      const productInterest = typeof body.productInterest === "string" ? body.productInterest.trim() : "";
      const estimatedQuantity = typeof body.estimatedQuantity === "string" ? body.estimatedQuantity.trim() : "";
      const message = typeof body.message === "string" ? body.message.trim() : "";
      if (name.length < 2 || !email.includes("@") || message.length < 10) {
        res.status(400).json({
          accepted: false,
          error: "Please provide your name, a valid email address, and details about your bulk order (min 10 characters)."
        });
        return;
      }
      const formattedMessage = [
        `[Wholesale / Large-Order Inquiry]`,
        phone ? `Phone / WhatsApp: ${phone}` : "",
        productInterest ? `Product Interest: ${productInterest}` : "",
        estimatedQuantity ? `Estimated Quantity: ${estimatedQuantity}` : "",
        `Details: ${message}`
      ].filter(Boolean).join("\n");
      const result = await recordContactSubmission({
        name,
        email,
        topic: "Wholesale & Bulk Inquiry",
        message: formattedMessage
      });
      res.status(200).json({
        accepted: result.accepted,
        referenceCode: result.referenceCode,
        message: result.accepted ? `Wholesale inquiry received (${result.referenceCode}). Our UK wholesale team will reply via support@shroombros.uk.` : result.message
      });
    } catch (err) {
      next(err);
    }
  });
  const handleSitemapRequest = async (_req, res) => {
    const base = "https://shroombros.uk";
    const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const escapeXml = (str) => str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
    const staticPaths = [
      { path: "/", priority: "1.0", changefreq: "daily" },
      { path: "/shop", priority: "0.95", changefreq: "daily" },
      { path: "/deals", priority: "0.9", changefreq: "weekly" },
      { path: "/wholesale", priority: "0.9", changefreq: "weekly" },
      { path: "/how-to-pay-with-crypto", priority: "0.8", changefreq: "monthly" },
      { path: "/about", priority: "0.7", changefreq: "monthly" },
      { path: "/blog-news", priority: "0.85", changefreq: "weekly" },
      { path: "/contact-us", priority: "0.6", changefreq: "monthly" },
      { path: "/track-your-order", priority: "0.6", changefreq: "monthly" },
      { path: "/payment-policy", priority: "0.5", changefreq: "monthly" },
      { path: "/shipping-policy", priority: "0.5", changefreq: "monthly" },
      { path: "/returns-and-refund", priority: "0.5", changefreq: "monthly" },
      { path: "/faq", priority: "0.6", changefreq: "monthly" },
      { path: "/privacy-policy", priority: "0.4", changefreq: "yearly" },
      { path: "/terms-and-conditions", priority: "0.4", changefreq: "yearly" },
      { path: "/official-website", priority: "0.5", changefreq: "monthly" }
    ];
    const seenLocs = /* @__PURE__ */ new Set();
    const urls = [];
    const pushUrl = (entry) => {
      if (seenLocs.has(entry.loc)) return;
      seenLocs.add(entry.loc);
      urls.push(entry);
    };
    for (const entry of staticPaths) {
      pushUrl({
        loc: `${base}${entry.path}`,
        lastmod: today,
        changefreq: entry.changefreq,
        priority: entry.priority
      });
    }
    const coreCategorySlugs = [
      "magic-mushrooms",
      "shroom-chocolates",
      "shroom-gummies",
      "shroom-capsules",
      "dmt-vape",
      "merch"
    ];
    for (const catSlug of coreCategorySlugs) {
      pushUrl({
        loc: `${base}/product-category/${encodeURIComponent(catSlug)}`,
        lastmod: today,
        changefreq: "daily",
        priority: "0.85"
      });
    }
    try {
      const [catalogueRes, blogRes] = await Promise.all([
        listPublishedProducts({ page: 1, limit: 500 }),
        listPublishedBlogPosts({ page: 1, limit: 48 })
      ]);
      for (const product of catalogueRes.products) {
        const catSlug = product.category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        if (catSlug) {
          pushUrl({
            loc: `${base}/product-category/${encodeURIComponent(catSlug)}`,
            lastmod: today,
            changefreq: "daily",
            priority: "0.85"
          });
        }
        pushUrl({
          loc: `${base}/shop/${encodeURIComponent(product.slug)}`,
          lastmod: today,
          changefreq: "weekly",
          priority: "0.8"
        });
      }
      for (const post of blogRes.posts) {
        pushUrl({
          loc: `${base}/blog/${encodeURIComponent(post.slug)}`,
          lastmod: post.publishedAt.slice(0, 10),
          changefreq: "monthly",
          priority: "0.75"
        });
      }
    } catch (err) {
      console.error("[Shroom Bros UK] Sitemap DB query fallback:", err);
    }
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) => `  <url><loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}${u.changefreq ? `<changefreq>${u.changefreq}</changefreq>` : ""}<priority>${u.priority}</priority></url>`
      ),
      "</urlset>"
    ].join("\n");
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).send(xml);
  };
  app.get("/sitemap.xml", handleSitemapRequest);
  app.get("/api/sitemap.xml", handleSitemapRequest);
  const contactRedirectRateLimiter = createRateLimitMiddleware({
    bucketName: "contact-redirect",
    windowMs: 6e4,
    maxRequests: 60
  });
  app.get("/contact/:channel", contactRedirectRateLimiter, handleContactChannelRedirect);
  app.get("/api/contact/:channel", contactRedirectRateLimiter, handleContactChannelRedirect);
  const handleRssRequest = async (_req, res) => {
    const base = "https://shroombros.uk";
    const escapeXml = (str) => str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
    let itemsXml = "";
    try {
      const blogRes = await listPublishedBlogPosts({ page: 1, limit: 48 });
      itemsXml = blogRes.posts.map((post) => {
        const link = `${base}/blog/${encodeURIComponent(post.slug)}`;
        const pubDate = new Date(post.publishedAt).toUTCString();
        return [
          "    <item>",
          `      <title>${escapeXml(post.title)}</title>`,
          `      <link>${escapeXml(link)}</link>`,
          `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
          `      <pubDate>${pubDate}</pubDate>`,
          `      <category>${escapeXml(post.category)}</category>`,
          `      <description>${escapeXml(post.excerpt)}</description>`,
          "    </item>"
        ].join("\n");
      }).join("\n");
    } catch (err) {
      console.error("[Shroom Bros UK] RSS feed DB query fallback:", err);
    }
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
      "  <channel>",
      "    <title>Shroom Bros UK \u2014 Blog &amp; News</title>",
      `    <link>${base}/blog-news</link>`,
      `    <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml" />`,
      "    <description>Magic mushroom strain guides, discreet UK &amp; international ordering info, crypto payment guides, and mycology articles from Shroom Bros UK.</description>",
      "    <language>en-gb</language>",
      `    <lastBuildDate>${(/* @__PURE__ */ new Date()).toUTCString()}</lastBuildDate>`,
      itemsXml,
      "  </channel>",
      "</rss>"
    ].join("\n");
    res.setHeader("Content-Type", "application/rss+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).send(xml);
  };
  app.get("/rss.xml", handleRssRequest);
  app.get("/api/rss.xml", handleRssRequest);
  app.get("/api/cron/auto-blog", async (req, res, next) => {
    try {
      const cronSecret = process.env.CRON_SECRET?.trim();
      if (cronSecret) {
        const authHeader = String(req.headers.authorization ?? "");
        if (authHeader !== `Bearer ${cronSecret}`) {
          res.status(401).json({ error: "Unauthorized cron request." });
          return;
        }
      }
      const result = await publishDueScheduledBlogs({ force: true });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });
  app.get(
    "/api/admin/auto-blog",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER", "COMPLIANCE_REVIEWER"], resolver),
    async (_req, res, next) => {
      try {
        const calendar = await getLiveAutoBlogCalendar();
        res.status(200).json(calendar);
      } catch (err) {
        next(err);
      }
    }
  );
  app.post(
    "/api/admin/auto-blog/publish-due",
    requireServerRoles(["OWNER_ADMIN", "CATALOGUE_MANAGER"], resolver),
    async (_req, res, next) => {
      try {
        const result = await publishDueScheduledBlogs({ force: true });
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  app.get("/api/media/:id", async (req, res, next) => {
    try {
      const rawId = String(req.params.id ?? "").trim();
      const id = rawId.replace(/\.[a-z0-9]{2,5}$/i, "");
      if (!UUID_RE.test(id)) {
        res.status(404).end();
        return;
      }
      const db = getDb();
      if (!db) {
        res.status(503).end();
        return;
      }
      const [asset] = await db.select({
        contentType: mediaAssets.contentType,
        sha256: mediaAssets.sha256,
        dataBase64: mediaAssets.dataBase64
      }).from(mediaAssets).where(eq13(mediaAssets.id, id)).limit(1);
      if (!asset) {
        res.status(404).end();
        return;
      }
      const etag = `"${asset.sha256}"`;
      res.removeHeader("Pragma");
      res.removeHeader("Expires");
      res.setHeader("Content-Type", asset.contentType || "image/jpeg");
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable, s-maxage=31536000");
      res.setHeader("ETag", etag);
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      if (req.headers["if-none-match"] === etag) {
        res.status(304).end();
        return;
      }
      const buf = Buffer.from(asset.dataBase64, "base64");
      res.setHeader("Content-Length", String(buf.length));
      res.status(200).send(buf);
    } catch (err) {
      next(err);
    }
  });
  app.get("/api/social-proof", publicFormRateLimiter, async (_req, res, next) => {
    try {
      const feed = await getSocialProofFeed();
      res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
      res.status(200).json(feed);
    } catch (err) {
      next(err);
    }
  });
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  app.use((err, _req, res, _next) => {
    if (err.message === "DATABASE_NOT_CONFIGURED") {
      res.status(503).json({
        error: "Neon PostgreSQL database is not configured.",
        code: "DATABASE_NOT_CONFIGURED"
      });
      return;
    }
    res.status(500).json({ error: "Internal server error.", code: "INTERNAL_ERROR" });
  });
  return app;
}

// src/server/vercelEntry.ts
var cachedApp = null;
var cachedInitErrorMessage = null;
function restoreVercelRewrittenPath(req) {
  const rawUrl = req.url || "/api";
  try {
    const parsed = new URL(rawUrl, "http://localhost");
    if (parsed.searchParams.has("__vercel_path")) {
      const captured = parsed.searchParams.get("__vercel_path") ?? "";
      parsed.searchParams.delete("__vercel_path");
      const normalizedSegment = captured.replace(/^\/+/, "");
      const restoredPath = normalizedSegment ? `/api/${normalizedSegment}` : "/api";
      const remainingQuery = parsed.searchParams.toString();
      req.url = remainingQuery ? `${restoredPath}?${remainingQuery}` : restoredPath;
    }
  } catch {
  }
}
function getOrCreateApp() {
  if (cachedApp) {
    return cachedApp;
  }
  if (cachedInitErrorMessage) {
    return null;
  }
  try {
    cachedApp = createApp();
    return cachedApp;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown server initialisation error";
    cachedInitErrorMessage = message;
    console.error("[Shroom Bros UK] Serverless Express initialization failed:", message);
    return null;
  }
}
async function vercelApiHandler(req, res) {
  restoreVercelRewrittenPath(req);
  const app = getOrCreateApp();
  if (!app) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(
      JSON.stringify({
        error: "Server configuration failed to initialise.",
        code: "SERVER_INIT_ERROR",
        reason: cachedInitErrorMessage
      })
    );
    return;
  }
  app(req, res);
}
export {
  vercelApiHandler as default
};
