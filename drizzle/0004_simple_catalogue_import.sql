-- Phase 4.2: Simple Catalogue Import — Nullable GBP Pricing & Enquiry-Only Merchandise
ALTER TABLE "products" ALTER COLUMN "price_gbp" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "enquiry_only" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT IF EXISTS "chk_products_price_positive";--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "chk_products_price_positive" CHECK ("price_gbp" IS NULL OR "price_gbp" >= 0);--> statement-breakpoint
ALTER TABLE "product_variants" ALTER COLUMN "price_gbp" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "product_variants" DROP CONSTRAINT IF EXISTS "chk_variants_price_positive";--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "chk_variants_price_positive" CHECK ("price_gbp" IS NULL OR "price_gbp" >= 0);
