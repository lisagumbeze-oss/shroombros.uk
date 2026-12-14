CREATE TABLE "inventory_adjustments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"inventory_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"sku" text NOT NULL,
	"previous_quantity" integer NOT NULL,
	"quantity_delta" integer NOT NULL,
	"new_quantity" integer NOT NULL,
	"reason" text NOT NULL,
	"actor_user_id" text,
	"actor_email" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_inventory_adj_new_qty_non_negative" CHECK ("inventory_adjustments"."new_quantity" >= 0)
);
--> statement-breakpoint
ALTER TABLE "governance_audit_log" ALTER COLUMN "product_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "governance_audit_log" ALTER COLUMN "from_state" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "governance_audit_log" ALTER COLUMN "to_state" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "governance_audit_log" ADD COLUMN "entity_type" text DEFAULT 'PRODUCT' NOT NULL;--> statement-breakpoint
ALTER TABLE "governance_audit_log" ADD COLUMN "entity_label" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "governance_audit_log" ADD COLUMN "actor_email" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_categories" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "archived" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "staging_imports" ADD COLUMN "supplier_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "staging_imports" ADD COLUMN "supporting_documentation" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_inventory_id_inventory_id_fk" FOREIGN KEY ("inventory_id") REFERENCES "public"."inventory"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_inventory_adj_product_id" ON "inventory_adjustments" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_inventory_adj_variant_id" ON "inventory_adjustments" USING btree ("variant_id");--> statement-breakpoint
CREATE INDEX "idx_inventory_adj_created_at" ON "inventory_adjustments" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_governance_audit_entity_type" ON "governance_audit_log" USING btree ("entity_type");--> statement-breakpoint
CREATE INDEX "idx_product_categories_active" ON "product_categories" USING btree ("active");--> statement-breakpoint
CREATE INDEX "idx_products_archived" ON "products" USING btree ("archived");