CREATE TYPE "public"."completeness_state" AS ENUM('COMPLETE', 'PARTIAL', 'MISSING', 'NOT_PROVIDED', 'REQUIRES_VERIFICATION');--> statement-breakpoint
CREATE TYPE "public"."duplicate_resolution_status" AS ENUM('OPEN', 'MERGED', 'RETAINED_SEPARATELY', 'REJECTED_MATCH');--> statement-breakpoint
CREATE TYPE "public"."image_rights_status" AS ENUM('LICENSED', 'OWNER_CREATED', 'SUPPLIER_AUTHORISED', 'REQUIRES_VERIFICATION', 'PROHIBITED_UNLICENSED');--> statement-breakpoint
CREATE TYPE "public"."supplier_verification_status" AS ENUM('VERIFIED', 'PENDING_VERIFICATION', 'UNVERIFIED', 'REJECTED');--> statement-breakpoint
CREATE TABLE "catalogue_import_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_code" text NOT NULL,
	"source_name" text NOT NULL,
	"source_url" text DEFAULT '' NOT NULL,
	"source_type" text DEFAULT 'AUTHORISED_SUPPLIER_FEED' NOT NULL,
	"source_rights_status" text DEFAULT 'REQUIRES_VERIFICATION' NOT NULL,
	"imported_by_user_id" text,
	"imported_by_email" text DEFAULT '' NOT NULL,
	"records_discovered" integer DEFAULT 0 NOT NULL,
	"records_created" integer DEFAULT 0 NOT NULL,
	"records_updated" integer DEFAULT 0 NOT NULL,
	"records_skipped" integer DEFAULT 0 NOT NULL,
	"records_failed" integer DEFAULT 0 NOT NULL,
	"records_restricted_excluded" integer DEFAULT 0 NOT NULL,
	"review_status" text DEFAULT 'PENDING_REVIEW' NOT NULL,
	"error_log" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"summary_notes" text DEFAULT '' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalogue_import_batches_batch_code_unique" UNIQUE("batch_code")
);
--> statement-breakpoint
CREATE TABLE "catalogue_suppliers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"website" text DEFAULT '' NOT NULL,
	"contact_reference" text DEFAULT '' NOT NULL,
	"supporting_documentation" text DEFAULT '' NOT NULL,
	"verification_status" "supplier_verification_status" DEFAULT 'PENDING_VERIFICATION' NOT NULL,
	"last_verification_date" timestamp with time zone,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalogue_suppliers_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "staged_catalogue_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"staged_product_id" uuid NOT NULL,
	"image_reference" text NOT NULL,
	"image_url" text DEFAULT '' NOT NULL,
	"image_role" text DEFAULT 'GALLERY' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"alt_text" text DEFAULT '' NOT NULL,
	"source" text DEFAULT '' NOT NULL,
	"usage_rights_status" "image_rights_status" DEFAULT 'REQUIRES_VERIFICATION' NOT NULL,
	"rights_evidence" text DEFAULT '' NOT NULL,
	"variant_sku_ref" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staged_catalogue_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"staging_code" text NOT NULL,
	"import_batch_id" uuid NOT NULL,
	"supplier_id" uuid,
	"promoted_product_id" uuid,
	"product_name" text NOT NULL,
	"normalized_name" text NOT NULL,
	"brand" text DEFAULT '' NOT NULL,
	"product_type" text DEFAULT 'Physical Merchandise' NOT NULL,
	"parent_product_ref" text DEFAULT '' NOT NULL,
	"proposed_slug" text NOT NULL,
	"proposed_sku" text NOT NULL,
	"supplier_product_ref" text DEFAULT '' NOT NULL,
	"original_source_ref" text NOT NULL,
	"source_url" text DEFAULT '' NOT NULL,
	"source_name" text DEFAULT '' NOT NULL,
	"workflow_state" "governance_workflow_state" DEFAULT 'PENDING_REVIEW' NOT NULL,
	"publication_blocked" boolean DEFAULT true NOT NULL,
	"primary_category" text NOT NULL,
	"subcategory" text DEFAULT '' NOT NULL,
	"additional_categories" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"collections" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"attributes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"authorised_source_description" text DEFAULT '' NOT NULL,
	"original_factual_info" text DEFAULT '' NOT NULL,
	"storefront_description" text DEFAULT '' NOT NULL,
	"short_description" text DEFAULT '' NOT NULL,
	"full_description" text DEFAULT '' NOT NULL,
	"key_features" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"specifications" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"ingredients_and_composition" text DEFAULT '' NOT NULL,
	"usage_or_care_instructions" text DEFAULT '' NOT NULL,
	"warnings" text DEFAULT '' NOT NULL,
	"storage_info" text DEFAULT '' NOT NULL,
	"additional_notes" text DEFAULT '' NOT NULL,
	"source_price" numeric(10, 2),
	"source_currency" text DEFAULT '' NOT NULL,
	"original_price" numeric(10, 2),
	"discounted_price" numeric(10, 2),
	"price_status" text DEFAULT 'MISSING' NOT NULL,
	"proposed_gbp_price" numeric(10, 2),
	"pricing_review_status" text DEFAULT 'MISSING_PRICE' NOT NULL,
	"price_last_verified_at" timestamp with time zone,
	"supplier_name" text DEFAULT '' NOT NULL,
	"supplier_website" text DEFAULT '' NOT NULL,
	"supplier_contact_ref" text DEFAULT '' NOT NULL,
	"supporting_documentation" text DEFAULT '' NOT NULL,
	"source_verification_status" "supplier_verification_status" DEFAULT 'PENDING_VERIFICATION' NOT NULL,
	"supplier_last_verified_at" timestamp with time zone,
	"inventory_source" text DEFAULT 'NOT_PROVIDED' NOT NULL,
	"low_stock_threshold" integer DEFAULT 5 NOT NULL,
	"last_inventory_update" timestamp with time zone,
	"seo_title" text DEFAULT '' NOT NULL,
	"meta_description" text DEFAULT '' NOT NULL,
	"canonical_url" text DEFAULT '' NOT NULL,
	"structured_attributes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"indexing_status" text DEFAULT 'NOINDEX_STAGING' NOT NULL,
	"is_restricted_excluded" boolean DEFAULT false NOT NULL,
	"compliance_status" text DEFAULT 'PENDING_REVIEW' NOT NULL,
	"compliance_screening_notes" text DEFAULT '' NOT NULL,
	"rights_review_status" text DEFAULT 'REQUIRES_VERIFICATION' NOT NULL,
	"completeness_status" "completeness_state" DEFAULT 'PARTIAL' NOT NULL,
	"completeness_report" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"is_fixture" boolean DEFAULT false NOT NULL,
	"change_history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "staged_catalogue_products_staging_code_unique" UNIQUE("staging_code"),
	CONSTRAINT "staged_catalogue_products_original_source_ref_unique" UNIQUE("original_source_ref"),
	CONSTRAINT "chk_staged_cat_never_published" CHECK ("staged_catalogue_products"."workflow_state" <> 'PUBLISHED' AND "staged_catalogue_products"."publication_blocked" = true),
	CONSTRAINT "chk_staged_cat_prices_non_negative" CHECK (("staged_catalogue_products"."source_price" IS NULL OR "staged_catalogue_products"."source_price" >= 0) AND ("staged_catalogue_products"."proposed_gbp_price" IS NULL OR "staged_catalogue_products"."proposed_gbp_price" >= 0))
);
--> statement-breakpoint
CREATE TABLE "staged_catalogue_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"staged_product_id" uuid NOT NULL,
	"variant_external_id" text DEFAULT '' NOT NULL,
	"variant_name" text NOT NULL,
	"option_values" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"sku" text NOT NULL,
	"supplier_reference" text DEFAULT '' NOT NULL,
	"price_gbp" numeric(10, 2),
	"source_currency" text DEFAULT '' NOT NULL,
	"stock_status" text DEFAULT 'UNVERIFIED' NOT NULL,
	"inventory_quantity" integer,
	"variant_image_ref" text DEFAULT '' NOT NULL,
	"weight_grams" integer,
	"dimensions" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_staged_variant_qty_non_negative" CHECK ("staged_catalogue_variants"."inventory_quantity" IS NULL OR "staged_catalogue_variants"."inventory_quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "staged_duplicate_candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"primary_staged_id" uuid NOT NULL,
	"candidate_staged_id" uuid NOT NULL,
	"match_reasons" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"confidence_score" integer DEFAULT 0 NOT NULL,
	"field_diffs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"resolution_status" "duplicate_resolution_status" DEFAULT 'OPEN' NOT NULL,
	"resolved_by_user_id" text,
	"resolved_by_email" text DEFAULT '' NOT NULL,
	"resolution_notes" text DEFAULT '' NOT NULL,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_categories" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "product_categories" ADD COLUMN "source_reference" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_images" ADD COLUMN "variant_id" uuid;--> statement-breakpoint
ALTER TABLE "product_images" ADD COLUMN "image_role" text DEFAULT 'GALLERY' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_images" ADD COLUMN "source" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_images" ADD COLUMN "usage_rights_status" "image_rights_status" DEFAULT 'REQUIRES_VERIFICATION' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_images" ADD COLUMN "rights_evidence" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "supplier_ref" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "variant_image_url" text;--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "weight_grams" integer;--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "dimensions" text;--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "subcategory_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "parent_product_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "brand" text DEFAULT 'Shroom Bros UK' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "product_type" text DEFAULT 'Physical Merchandise' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "supplier_product_ref" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "original_source_ref" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "source_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "short_description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "specifications" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "usage_instructions" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "warnings" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "storage_info" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "additional_notes" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "catalogue_import_batches" ADD CONSTRAINT "catalogue_import_batches_imported_by_user_id_users_id_fk" FOREIGN KEY ("imported_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staged_catalogue_images" ADD CONSTRAINT "staged_catalogue_images_staged_product_id_staged_catalogue_products_id_fk" FOREIGN KEY ("staged_product_id") REFERENCES "public"."staged_catalogue_products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staged_catalogue_products" ADD CONSTRAINT "staged_catalogue_products_import_batch_id_catalogue_import_batches_id_fk" FOREIGN KEY ("import_batch_id") REFERENCES "public"."catalogue_import_batches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staged_catalogue_products" ADD CONSTRAINT "staged_catalogue_products_supplier_id_catalogue_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."catalogue_suppliers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staged_catalogue_products" ADD CONSTRAINT "staged_catalogue_products_promoted_product_id_products_id_fk" FOREIGN KEY ("promoted_product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staged_catalogue_variants" ADD CONSTRAINT "staged_catalogue_variants_staged_product_id_staged_catalogue_products_id_fk" FOREIGN KEY ("staged_product_id") REFERENCES "public"."staged_catalogue_products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staged_duplicate_candidates" ADD CONSTRAINT "staged_duplicate_candidates_primary_staged_id_staged_catalogue_products_id_fk" FOREIGN KEY ("primary_staged_id") REFERENCES "public"."staged_catalogue_products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staged_duplicate_candidates" ADD CONSTRAINT "staged_duplicate_candidates_candidate_staged_id_staged_catalogue_products_id_fk" FOREIGN KEY ("candidate_staged_id") REFERENCES "public"."staged_catalogue_products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staged_duplicate_candidates" ADD CONSTRAINT "staged_duplicate_candidates_resolved_by_user_id_users_id_fk" FOREIGN KEY ("resolved_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_catalogue_import_batches_started" ON "catalogue_import_batches" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "idx_catalogue_import_batches_status" ON "catalogue_import_batches" USING btree ("review_status");--> statement-breakpoint
CREATE INDEX "idx_catalogue_suppliers_status" ON "catalogue_suppliers" USING btree ("verification_status");--> statement-breakpoint
CREATE INDEX "idx_staged_cat_images_product" ON "staged_catalogue_images" USING btree ("staged_product_id");--> statement-breakpoint
CREATE INDEX "idx_staged_cat_products_state" ON "staged_catalogue_products" USING btree ("workflow_state");--> statement-breakpoint
CREATE INDEX "idx_staged_cat_products_norm_name" ON "staged_catalogue_products" USING btree ("normalized_name");--> statement-breakpoint
CREATE INDEX "idx_staged_cat_products_sku" ON "staged_catalogue_products" USING btree ("proposed_sku");--> statement-breakpoint
CREATE INDEX "idx_staged_cat_products_batch" ON "staged_catalogue_products" USING btree ("import_batch_id");--> statement-breakpoint
CREATE INDEX "idx_staged_cat_products_completeness" ON "staged_catalogue_products" USING btree ("completeness_status");--> statement-breakpoint
CREATE INDEX "idx_staged_cat_variants_product" ON "staged_catalogue_variants" USING btree ("staged_product_id");--> statement-breakpoint
CREATE INDEX "idx_staged_cat_variants_sku" ON "staged_catalogue_variants" USING btree ("sku");--> statement-breakpoint
CREATE INDEX "idx_staged_dup_primary" ON "staged_duplicate_candidates" USING btree ("primary_staged_id");--> statement-breakpoint
CREATE INDEX "idx_staged_dup_candidate" ON "staged_duplicate_candidates" USING btree ("candidate_staged_id");--> statement-breakpoint
CREATE INDEX "idx_staged_dup_status" ON "staged_duplicate_candidates" USING btree ("resolution_status");--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_parent_id_product_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."product_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_subcategory_id_product_categories_id_fk" FOREIGN KEY ("subcategory_id") REFERENCES "public"."product_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_parent_product_id_products_id_fk" FOREIGN KEY ("parent_product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_product_categories_parent" ON "product_categories" USING btree ("parent_id");