ALTER TABLE "catalogue_import_batches" ADD COLUMN "import_metrics" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "staged_catalogue_products" ADD COLUMN "raw_source_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "staged_catalogue_variants" ADD COLUMN "raw_source_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL;