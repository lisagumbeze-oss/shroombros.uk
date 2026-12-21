# Shroom Bros UK — Brand Visual Style Guide (AI Image Pipeline)

## Palette & Mood
- **Primary Brand Accent:** Vibrant Magenta (`#c81284`) and Cool Aqua (`#2aded7`) used subtly in studio accents, botanical illustrations, or editorial backdrops.
- **Surface & Lighting:** Clean, bright editorial light-mode aesthetic (`#ffffff`, `#f8f7fa`, soft warm daylight studio lighting, crisp depth of field).
- **Subjects to Use:** Botanical mycology illustrations, forest floor macro photography, minimalist artisan cocoa/chocolate flat-lays, clean modern apothecary packaging concepts, calm nature landscapes.

## Strict Prohibitions
- **Zero embedded text** in generated images (no typography, labels, watermarks, or garbled letters).
- **Zero real people's likenesses**, celebrities, or minors.
- **Zero third-party logos**, competitor packaging, or copyrighted characters.
- **Real catalog photos for specific products:** When featuring a specific Shroom Bros UK SKU, embed its real database image (`/api/media/<id>`) and use AI imagery only for conceptual scenes or editorial headers.
- **Storage:** Every generated image is stored directly in Neon PostgreSQL (`media_assets`) and served via `/api/media/<id>` with immutable edge caching, logged in `seo/image-manifest.json`.
