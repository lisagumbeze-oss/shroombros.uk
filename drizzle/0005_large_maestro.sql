CREATE TABLE IF NOT EXISTS "blog_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"excerpt" text DEFAULT '' NOT NULL,
	"content_html" text DEFAULT '' NOT NULL,
	"content_text" text DEFAULT '' NOT NULL,
	"featured_image_url" text DEFAULT '' NOT NULL,
	"author_name" text DEFAULT 'Shroom Bros Editorial' NOT NULL,
	"category" text DEFAULT 'Mushroom Guides' NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"source_url" text DEFAULT '' NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blog_posts_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "shroomdex_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"species" text DEFAULT 'Psilocybe cubensis' NOT NULL,
	"potency_label" text DEFAULT 'Moderate' NOT NULL,
	"potency_level" integer DEFAULT 3 NOT NULL,
	"origin" text DEFAULT '' NOT NULL,
	"visual_notes" text DEFAULT '' NOT NULL,
	"effects_summary" text DEFAULT '' NOT NULL,
	"dosage_guide" text DEFAULT '' NOT NULL,
	"image_url" text DEFAULT '' NOT NULL,
	"source_url" text DEFAULT '' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shroomdex_entries_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_blog_posts_published_at" ON "blog_posts" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_blog_posts_category" ON "blog_posts" USING btree ("category");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_shroomdex_sort_order" ON "shroomdex_entries" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_shroomdex_potency" ON "shroomdex_entries" USING btree ("potency_level");