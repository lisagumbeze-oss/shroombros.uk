CREATE TYPE "public"."email_delivery_status" AS ENUM('QUEUED', 'SENT', 'FAILED', 'SKIPPED_UNCONFIGURED');--> statement-breakpoint
CREATE TYPE "public"."governance_workflow_state" AS ENUM('PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'PUBLISHED', 'NEEDS_MORE_INFORMATION', 'REJECTED', 'SUSPENDED');--> statement-breakpoint
CREATE TYPE "public"."newsletter_status" AS ENUM('PENDING_CONFIRMATION', 'SUBSCRIBED', 'UNSUBSCRIBED');--> statement-breakpoint
CREATE TYPE "public"."product_availability" AS ENUM('IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'DEMO_ONLY');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('OWNER_ADMIN', 'COMPLIANCE_REVIEWER', 'CATALOGUE_MANAGER', 'CUSTOMER');--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_code" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"topic" text NOT NULL,
	"message" text NOT NULL,
	"dedupe_hash" text NOT NULL,
	"status" text DEFAULT 'RECEIVED' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contact_submissions_reference_code_unique" UNIQUE("reference_code")
);
--> statement-breakpoint
CREATE TABLE "email_outbox" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" text NOT NULL,
	"recipient" text NOT NULL,
	"sender" text NOT NULL,
	"subject" text NOT NULL,
	"template_id" text NOT NULL,
	"delivery_status" "email_delivery_status" DEFAULT 'QUEUED' NOT NULL,
	"resend_message_id" text,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"failure_reason" text,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_attempt_at" timestamp with time zone,
	CONSTRAINT "email_outbox_event_id_unique" UNIQUE("event_id")
);
--> statement-breakpoint
CREATE TABLE "governance_audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"actor_user_id" text,
	"actor_role" "user_role" NOT NULL,
	"action" text NOT NULL,
	"from_state" "governance_workflow_state" NOT NULL,
	"to_state" "governance_workflow_state" NOT NULL,
	"reason" text NOT NULL,
	"revision_snapshot" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "governance_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"reviewer_user_id" text,
	"workflow_state" "governance_workflow_state" DEFAULT 'PENDING_REVIEW' NOT NULL,
	"legal_eligibility_verified" boolean DEFAULT false NOT NULL,
	"controlled_substance_cleared" boolean DEFAULT false NOT NULL,
	"review_notes" text DEFAULT '' NOT NULL,
	"reviewed_at" timestamp with time zone,
	"last_material_edit_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_reviews_product_id_unique" UNIQUE("product_id")
);
--> statement-breakpoint
CREATE TABLE "inventory" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"quantity" integer DEFAULT 0 NOT NULL,
	"low_stock_threshold" integer DEFAULT 5 NOT NULL,
	"track_inventory" boolean DEFAULT true NOT NULL,
	"availability" "product_availability" DEFAULT 'DEMO_ONLY' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inventory_variant_id_unique" UNIQUE("variant_id"),
	CONSTRAINT "chk_inventory_quantity_non_negative" CHECK ("inventory"."quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "newsletter_subscribers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"status" "newsletter_status" DEFAULT 'PENDING_CONFIRMATION' NOT NULL,
	"consent_recorded" boolean DEFAULT true NOT NULL,
	"consent_source" text DEFAULT 'storefront_footer' NOT NULL,
	"unsubscribe_token" text NOT NULL,
	"consented_at" timestamp with time zone DEFAULT now() NOT NULL,
	"unsubscribed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "newsletter_subscribers_email_unique" UNIQUE("email"),
	CONSTRAINT "newsletter_subscribers_unsubscribe_token_unique" UNIQUE("unsubscribe_token")
);
--> statement-breakpoint
CREATE TABLE "product_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_categories_slug_unique" UNIQUE("slug"),
	CONSTRAINT "product_categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "product_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"url" text NOT NULL,
	"alt" text NOT NULL,
	"aspect_ratio" text DEFAULT '4:3' NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"sku" text NOT NULL,
	"label" text NOT NULL,
	"option_name" text NOT NULL,
	"option_value" text NOT NULL,
	"price_gbp" numeric(10, 2) NOT NULL,
	"sale_price_gbp" numeric(10, 2),
	"availability" "product_availability" DEFAULT 'DEMO_ONLY' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_variants_sku_unique" UNIQUE("sku"),
	CONSTRAINT "chk_variants_price_positive" CHECK ("product_variants"."price_gbp" >= 0)
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"sku" text NOT NULL,
	"name" text NOT NULL,
	"subtitle" text NOT NULL,
	"description" text NOT NULL,
	"details" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"materials_and_composition" text NOT NULL,
	"currency" text DEFAULT 'GBP' NOT NULL,
	"price_gbp" numeric(10, 2) NOT NULL,
	"sale_price_gbp" numeric(10, 2),
	"search_keywords" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"search_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"material_summary" text DEFAULT '' NOT NULL,
	"searchable_text" text DEFAULT '' NOT NULL,
	"seo_title" text NOT NULL,
	"seo_description" text NOT NULL,
	"seo_no_index" boolean DEFAULT true NOT NULL,
	"workflow_state" "governance_workflow_state" DEFAULT 'PENDING_REVIEW' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"public_compliance_notice" text DEFAULT 'Verified lawful UK retail merchandise.' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_slug_unique" UNIQUE("slug"),
	CONSTRAINT "products_sku_unique" UNIQUE("sku"),
	CONSTRAINT "chk_products_currency_gbp" CHECK ("products"."currency" = 'GBP'),
	CONSTRAINT "chk_products_price_positive" CHECK ("products"."price_gbp" >= 0),
	CONSTRAINT "chk_products_sale_price_valid" CHECK ("products"."sale_price_gbp" IS NULL OR "products"."sale_price_gbp" >= 0)
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "staff_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"role" "user_role" DEFAULT 'CUSTOMER' NOT NULL,
	"assigned_by_user_id" text,
	"active" boolean DEFAULT true NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staff_roles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "staging_imports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"staging_code" text NOT NULL,
	"import_batch_id" text NOT NULL,
	"source_reference" text NOT NULL,
	"imported_by_user_id" text,
	"product_name" text NOT NULL,
	"proposed_sku" text NOT NULL,
	"ingredients_and_composition" text NOT NULL,
	"category_name" text NOT NULL,
	"product_description" text NOT NULL,
	"retail_price_gbp" numeric(10, 2) NOT NULL,
	"product_images" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"workflow_state" "governance_workflow_state" DEFAULT 'PENDING_REVIEW' NOT NULL,
	"publication_blocked" boolean DEFAULT true NOT NULL,
	"compliance_checklist_complete" boolean DEFAULT false NOT NULL,
	"holding_reason" text NOT NULL,
	"is_demo" boolean DEFAULT true NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staging_imports_staging_code_unique" UNIQUE("staging_code"),
	CONSTRAINT "chk_staging_price_positive" CHECK ("staging_imports"."retail_price_gbp" >= 0),
	CONSTRAINT "chk_staging_never_published" CHECK ("staging_imports"."workflow_state" <> 'PUBLISHED' AND "staging_imports"."publication_blocked" = true)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance_audit_log" ADD CONSTRAINT "governance_audit_log_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance_audit_log" ADD CONSTRAINT "governance_audit_log_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance_reviews" ADD CONSTRAINT "governance_reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance_reviews" ADD CONSTRAINT "governance_reviews_reviewer_user_id_users_id_fk" FOREIGN KEY ("reviewer_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory" ADD CONSTRAINT "inventory_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_product_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."product_categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_roles" ADD CONSTRAINT "staff_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_roles" ADD CONSTRAINT "staff_roles_assigned_by_user_id_users_id_fk" FOREIGN KEY ("assigned_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staging_imports" ADD CONSTRAINT "staging_imports_imported_by_user_id_users_id_fk" FOREIGN KEY ("imported_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_accounts_user_id" ON "accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_contact_dedupe_hash" ON "contact_submissions" USING btree ("dedupe_hash");--> statement-breakpoint
CREATE INDEX "idx_contact_created_at" ON "contact_submissions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_email_outbox_status" ON "email_outbox" USING btree ("delivery_status");--> statement-breakpoint
CREATE INDEX "idx_email_outbox_created_at" ON "email_outbox" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_governance_audit_product_id" ON "governance_audit_log" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_governance_audit_created_at" ON "governance_audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_governance_reviews_state" ON "governance_reviews" USING btree ("workflow_state");--> statement-breakpoint
CREATE INDEX "idx_inventory_product_id" ON "inventory" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_newsletter_status" ON "newsletter_subscribers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_product_categories_sort" ON "product_categories" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "idx_product_images_product_id" ON "product_images" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_product_variants_product_id" ON "product_variants" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_products_workflow_state" ON "products" USING btree ("workflow_state");--> statement-breakpoint
CREATE INDEX "idx_products_category_id" ON "products" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "idx_products_featured" ON "products" USING btree ("featured");--> statement-breakpoint
CREATE INDEX "idx_sessions_user_id" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_staff_roles_role_active" ON "staff_roles" USING btree ("role","active");--> statement-breakpoint
CREATE INDEX "idx_staging_imports_state" ON "staging_imports" USING btree ("workflow_state");--> statement-breakpoint
CREATE INDEX "idx_staging_imports_batch" ON "staging_imports" USING btree ("import_batch_id");--> statement-breakpoint
CREATE INDEX "idx_verifications_identifier" ON "verifications" USING btree ("identifier");