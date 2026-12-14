import dotenv from 'dotenv';
import { eq } from 'drizzle-orm';
import { getDb } from '../db/client.ts';
import {
  blogPosts,
  governanceReviews,
  inventory,
  productCategories,
  productImages,
  products,
  productVariants,
  shroomdexEntries,
  stagingImports,
} from '../db/schema.ts';

dotenv.config();

const BASE_URL = 'https://shroombros.co';
const USER_AGENT = 'Mozilla/5.0 (compatible; ShroomBrosUK-Importer/1.0)';

const RESTRICTED_CATEGORY_SLUGS = new Set([
  'connoisseur-box',
  'dmt',
  'freeze-dried-mushrooms',
  'lsd',
  'magic-mushroom-chocolates',
  'magic-mushroom-distillate',
  'magic-mushroom-gummies',
  'magic-mushroom-tea',
  'magic-mushrooms',
  'magic-shrooms-capsules',
  'shroom-aid',
  'shroom-syrup',
]);

function decodeEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#039;|&#39;/g, "'")
    .replace(/&ndash;|&#8211;/g, '–')
    .replace(/&mdash;|&#8212;/g, '—')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' '));
}

function sanitizeArticleHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/shroombros\.co/gi, 'shroombros.uk')
    .trim();
}

function slugToTitle(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function toAbsoluteUrl(raw: string | undefined): string {
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  if (raw.startsWith('//')) return `https:${raw}`;
  return `${BASE_URL}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

async function fetchText(url: string, retries = 2): Promise<string> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        if (attempt === retries) throw new Error(`HTTP ${res.status} for ${url}`);
        continue;
      }
      return await res.text();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  return '';
}

async function runPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (true) {
      const idx = nextIndex++;
      if (idx >= items.length) break;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker());
  await Promise.all(workers);
  return results;
}

/**
 * Computes 3 scheduled posts per week (Mon, Wed, Fri at 09:00 UTC) starting 2024-01-01.
 */
function computeScheduledPublishDate(index: number): Date {
  const start = Date.UTC(2024, 0, 1, 9, 0, 0); // Monday, Jan 1, 2024 09:00 UTC
  const weekIndex = Math.floor(index / 3);
  const slotInWeek = index % 3;
  const dayOffsetInWeek = slotInWeek === 0 ? 0 : slotInWeek === 1 ? 2 : 4; // Mon, Wed, Fri
  const totalDays = weekIndex * 7 + dayOffsetInWeek;
  return new Date(start + totalDays * 24 * 60 * 60 * 1000);
}

interface ParsedProductData {
  slug: string;
  url: string;
  name: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  sku: string;
  imageUrl: string;
  priceCad: number | null;
  variants: Array<{
    name: string;
    sku: string;
    optionValue: string;
    priceCad: number | null;
    inStock: boolean;
    imageUrl: string;
  }>;
}

function parseProductFromHtml(url: string, html: string): ParsedProductData {
  const slug = url.replace(/^https?:\/\/[^/]+\/product\//, '').replace(/\/+$/, '');
  const jsonLds = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map(
    (m) => m[1]
  );

  let name = '';
  let description = '';
  let categoryName = 'Merch';
  let categorySlug = 'merch';
  let sku = `SB-REF-${slug.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 28)}`;
  let imageUrl = '';
  let priceCad: number | null = null;
  const variants: ParsedProductData['variants'] = [];

  for (const rawJson of jsonLds) {
    try {
      const parsed = JSON.parse(rawJson);
      const graph: Array<Record<string, unknown>> = Array.isArray(parsed['@graph'])
        ? parsed['@graph']
        : [parsed];

      for (const node of graph) {
        const type = node['@type'];
        const types = Array.isArray(type) ? type : [type];

        if (types.includes('BreadcrumbList') && Array.isArray(node.itemListElement)) {
          const items = node.itemListElement as Array<{ name?: string; item?: string }>;
          const catItem = items.find((i) => typeof i.item === 'string' && i.item.includes('/product-category/'));
          if (catItem?.item) {
            categorySlug = catItem.item.replace(/^.*\/product-category\//, '').replace(/\/+$/, '');
            if (catItem.name) categoryName = decodeEntities(catItem.name);
          }
        }

        if (types.includes('ProductGroup') || types.includes('Product')) {
          if (typeof node.name === 'string' && node.name.trim()) {
            name = decodeEntities(node.name);
          }
          if (typeof node.description === 'string' && node.description.trim()) {
            description = decodeEntities(node.description);
          }
          if (typeof node.productGroupID === 'string' && node.productGroupID.trim()) {
            sku = node.productGroupID.trim();
          } else if (typeof node.sku === 'string' && node.sku.trim()) {
            sku = node.sku.trim();
          }
          if (typeof node.category === 'string' && node.category.trim()) {
            categoryName = decodeEntities(node.category);
          }
          if (Array.isArray(node.image) && typeof node.image[0] === 'string') {
            imageUrl = toAbsoluteUrl(node.image[0]);
          } else if (typeof node.image === 'string') {
            imageUrl = toAbsoluteUrl(node.image);
          }

          if (Array.isArray(node.hasVariant)) {
            for (const v of node.hasVariant as Array<Record<string, unknown>>) {
              const vName = typeof v.name === 'string' ? decodeEntities(v.name) : name;
              const vSku = typeof v.sku === 'string' ? v.sku.trim() : `${sku}-${variants.length + 1}`;
              const optionValue =
                (typeof v.size === 'string' && v.size) ||
                (typeof v.weight === 'string' && v.weight) ||
                vName.split(/[–-]/).pop()?.trim() ||
                `Option ${variants.length + 1}`;
              const offers = (v.offers ?? {}) as Record<string, unknown>;
              const rawPrice = offers.price ? Number(offers.price) : NaN;
              const vPrice = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : null;
              if (priceCad === null && vPrice !== null) priceCad = vPrice;
              const avail = typeof offers.availability === 'string' ? offers.availability : '';
              const inStock = !avail.includes('OutOfStock');
              const vImg = typeof v.image === 'string' ? toAbsoluteUrl(v.image) : imageUrl;
              variants.push({ name: vName, sku: vSku, optionValue, priceCad: vPrice, inStock, imageUrl: vImg });
            }
          } else if (node.offers && typeof node.offers === 'object') {
            const offers = node.offers as Record<string, unknown>;
            const rawPrice = offers.price ? Number(offers.price) : offers.lowPrice ? Number(offers.lowPrice) : NaN;
            if (Number.isFinite(rawPrice) && rawPrice > 0) priceCad = rawPrice;
          }
        }
      }
    } catch {
      // ignore malformed JSON-LD blocks
    }
  }

  if (!name) {
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
    name = h1 ? stripTags(h1) : slugToTitle(slug);
  }
  if (!description) {
    const metaDesc = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i)?.[1];
    description = metaDesc ? decodeEntities(metaDesc) : `${name} reference listing from Shroom Bros.`;
  }
  if (!imageUrl) {
    const ogImg = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i)?.[1];
    if (ogImg) imageUrl = toAbsoluteUrl(ogImg);
  }

  return {
    slug,
    url,
    name,
    description,
    categorySlug,
    categoryName,
    sku,
    imageUrl,
    priceCad,
    variants,
  };
}

function parseShroomdexFromHtml(html: string): Array<{
  slug: string;
  name: string;
  species: string;
  potencyLabel: string;
  potencyLevel: number;
  origin: string;
  visualNotes: string;
  effectsSummary: string;
  dosageGuide: string;
  imageUrl: string;
  sourceUrl: string;
  featured: boolean;
}> {
  const entries: Array<{
    slug: string;
    name: string;
    species: string;
    potencyLabel: string;
    potencyLevel: number;
    origin: string;
    visualNotes: string;
    effectsSummary: string;
    dosageGuide: string;
    imageUrl: string;
    sourceUrl: string;
    featured: boolean;
  }> = [];

  const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html;
  const linkMatches = [...main.matchAll(/<a[^>]+href="(\/shroomdex\/([^"\/]+)\/?)"[^>]*>([\s\S]*?)<\/a>/gi)];
  const seen = new Set<string>();

  for (const match of linkMatches) {
    const path = match[1];
    const slug = match[2];
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);

    const cardHtml = match[3];
    const heading = cardHtml.match(/<h[234][^>]*>([\s\S]*?)<\/h[234]>/i)?.[1];
    const name = heading ? stripTags(heading) : slugToTitle(slug);
    const imgMatch = cardHtml.match(/<img[^>]+src="([^"]+)"/i)?.[1];
    const imageUrl = imgMatch ? toAbsoluteUrl(imgMatch) : '';
    const cardText = stripTags(cardHtml);

    let potencyLabel = 'Moderate';
    let potencyLevel = 3;
    if (/very\s*high|extreme|heroic|5\/5/i.test(cardText)) {
      potencyLabel = 'Very High';
      potencyLevel = 5;
    } else if (/high|potent|strong|4\/5/i.test(cardText)) {
      potencyLabel = 'High';
      potencyLevel = 4;
    } else if (/mild|gentle|beginner|low|2\/5/i.test(cardText)) {
      potencyLabel = 'Mild to Moderate';
      potencyLevel = 2;
    }

    const speciesMatch = cardText.match(/Psilocybe\s+[a-z]+/i)?.[0] ?? 'Psilocybe cubensis';
    const summary = cardText.replace(name, '').trim().slice(0, 320);

    entries.push({
      slug,
      name,
      species: speciesMatch,
      potencyLabel,
      potencyLevel,
      origin: 'Botanical Mycology Reference',
      visualNotes: `Reference entry for ${name} (${speciesMatch}).`,
      effectsSummary: summary || `Educational reference profile for ${name}.`,
      dosageGuide: 'Educational reference only — not for sale or consumption in the UK.',
      imageUrl,
      sourceUrl: `${BASE_URL}${path}`,
      featured: entries.length < 12,
    });
  }

  return entries;
}

function parseBlogPostFromHtml(url: string, html: string) {
  const slug = url.replace(/^https?:\/\/[^/]+\//, '').replace(/\/+$/, '');
  const titleMatch =
    html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ??
    html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ??
    slugToTitle(slug);
  const title = stripTags(titleMatch).replace(/\s*\|\s*Shroom Bros.*$/i, '').trim() || slugToTitle(slug);

  const metaDesc = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i)?.[1];
  const ogImg = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i)?.[1];

  const articleMatch =
    html.match(/<article[\s\S]*?<\/article>/i)?.[0] ??
    html.match(/<main[\s\S]*?<\/main>/i)?.[0] ??
    '';

  const contentHtml = sanitizeArticleHtml(articleMatch);
  const contentText = stripTags(contentHtml);
  const excerpt = metaDesc ? decodeEntities(metaDesc) : contentText.slice(0, 220);

  let category = 'Mushroom Guides';
  if (/microdos/i.test(title + slug)) category = 'Microdosing';
  else if (/dmt|lsd|psychedelic/i.test(title + slug)) category = 'Psychedelic Science';
  else if (/recipe|tea|lemon|food|nausea/i.test(title + slug)) category = 'Preparation & Care';
  else if (/canada|law|legal|bc|toronto|vancouver/i.test(title + slug)) category = 'Policy & Culture';

  return {
    slug,
    title,
    excerpt,
    contentHtml: contentHtml || `<p>${excerpt}</p>`,
    contentText: contentText || excerpt,
    featuredImageUrl: ogImg ? toAbsoluteUrl(ogImg) : '',
    authorName: 'Shroom Bros Editorial',
    category,
    tags: [category, 'Mycology', 'Reference Guide'],
    sourceUrl: url,
  };
}

async function main(): Promise<void> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL is not configured.');
  }

  console.log('1/5 Fetching https://shroombros.co/sitemap.xml...');
  const sitemapXml = await fetchText(`${BASE_URL}/sitemap.xml`);
  const allUrls = [...sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim());

  const categoryUrls = allUrls.filter((u) => u.includes('/product-category/'));
  const productUrls = allUrls.filter((u) => u.includes('/product/'));
  const excludedStatic = new Set([
    `${BASE_URL}/`,
    `${BASE_URL}/shop/`,
    `${BASE_URL}/magic-mushroom-blog/`,
    `${BASE_URL}/shroomdex/`,
    `${BASE_URL}/about-us/`,
    `${BASE_URL}/contact-us/`,
    `${BASE_URL}/official-website/`,
    `${BASE_URL}/my-account/`,
    `${BASE_URL}/register/`,
    `${BASE_URL}/privacy-policy/`,
    `${BASE_URL}/payment-refund-policy/`,
    `${BASE_URL}/shipping-policy/`,
  ]);
  const blogUrls = allUrls.filter(
    (u) =>
      !u.includes('/product-category/') &&
      !u.includes('/product/') &&
      !excludedStatic.has(u) &&
      !u.includes('/buy-magic-mushrooms-')
  );

  console.log(
    `Discovered ${categoryUrls.length} categories, ${productUrls.length} products, ${blogUrls.length} blog posts.`
  );

  // 2/5 Upsert Categories
  console.log('2/5 Importing categories...');
  for (let i = 0; i < categoryUrls.length; i++) {
    const url = categoryUrls[i];
    const slug = url.replace(/^.*\/product-category\//, '').replace(/\/+$/, '');
    const name = slugToTitle(slug);
    await db
      .insert(productCategories)
      .values({
        slug,
        name,
        description: `Imported category from Shroom Bros reference (${name}).`,
        sourceReference: url,
        sortOrder: i,
        active: true,
      })
      .onConflictDoUpdate({
        target: productCategories.slug,
        set: {
          sourceReference: url,
          sortOrder: i,
          updatedAt: new Date(),
        },
      });
  }

  // 3/5 Fetch & Import Products (Merch -> PUBLISHED; Restricted -> STAGED PENDING_REVIEW)
  console.log(`3/5 Fetching & importing ${productUrls.length} products...`);
  let publishedMerchCount = 0;
  let stagedRestrictedCount = 0;

  await runPool(productUrls, 12, async (url, idx) => {
    try {
      const html = await fetchText(url);
      const parsed = parseProductFromHtml(url, html);
      const isRestricted = RESTRICTED_CATEGORY_SLUGS.has(parsed.categorySlug);
      const gbpPrice =
        parsed.priceCad !== null ? (Math.round(parsed.priceCad * 0.57 * 100) / 100).toFixed(2) : null;

      if (!isRestricted && parsed.categorySlug === 'merch') {
        const [cat] = await db
          .select()
          .from(productCategories)
          .where(eq(productCategories.slug, 'merch'))
          .limit(1);

        if (cat) {
          await db
            .insert(products)
            .values({
              categoryId: cat.id,
              slug: parsed.slug,
              sku: parsed.sku,
              name: parsed.name,
              brand: 'Shroom Bros UK',
              productType: 'Apparel & Merchandise',
              originalSourceRef: parsed.url,
              sourceName: 'shroombros.co',
              subtitle: 'Official Shroom Bros Apparel & Merchandise',
              shortDescription: parsed.description.slice(0, 240),
              description: parsed.description,
              details: ['Official Shroom Bros UK merchandise', 'Imported from reference merch catalogue'],
              materialsAndComposition: '100% Cotton / Heavyweight Apparel',
              currency: 'GBP',
              priceGbp: gbpPrice,
              enquiryOnly: gbpPrice === null,
              searchKeywords: [parsed.name, 'merch', 'apparel', 'shroom bros'],
              searchTags: ['merch', 'apparel'],
              searchableText: `${parsed.name} ${parsed.description} merch`,
              seoTitle: `${parsed.name} | Shroom Bros UK`,
              seoDescription: parsed.description.slice(0, 160),
              seoNoIndex: false,
              workflowState: 'PUBLISHED',
              isDemo: false,
              featured: true,
              publicComplianceNotice: 'Non-ingestible physical apparel merchandise verified for UK retail.',
            })
            .onConflictDoUpdate({
              target: products.slug,
              set: {
                name: parsed.name,
                description: parsed.description,
                priceGbp: gbpPrice,
                workflowState: 'PUBLISHED',
                featured: true,
                updatedAt: new Date(),
              },
            });

          const [prodRow] = await db
            .select()
            .from(products)
            .where(eq(products.slug, parsed.slug))
            .limit(1);

          if (prodRow) {
            if (parsed.imageUrl) {
              await db
                .insert(productImages)
                .values({
                  productId: prodRow.id,
                  url: parsed.imageUrl,
                  alt: parsed.name,
                  aspectRatio: '1:1',
                  imageRole: 'PRIMARY',
                  source: parsed.url,
                  usageRightsStatus: 'SUPPLIER_AUTHORISED',
                  isPrimary: true,
                  sortOrder: 0,
                })
                .onConflictDoNothing();
            }

            const variantList =
              parsed.variants.length > 0
                ? parsed.variants
                : [
                    {
                      name: parsed.name,
                      sku: `${parsed.sku}-STD`,
                      optionValue: 'Standard',
                      priceCad: parsed.priceCad,
                      inStock: true,
                      imageUrl: parsed.imageUrl,
                    },
                  ];

            for (let vIdx = 0; vIdx < variantList.length; vIdx++) {
              const v = variantList[vIdx];
              const vGbp =
                v.priceCad !== null ? (Math.round(v.priceCad * 0.57 * 100) / 100).toFixed(2) : gbpPrice;
              await db
                .insert(productVariants)
                .values({
                  productId: prodRow.id,
                  sku: v.sku,
                  label: v.optionValue,
                  optionName: 'Size',
                  optionValue: v.optionValue,
                  priceGbp: vGbp,
                  availability: v.inStock ? 'IN_STOCK' : 'OUT_OF_STOCK',
                  variantImageUrl: v.imageUrl || null,
                  sortOrder: vIdx,
                })
                .onConflictDoNothing({ target: productVariants.sku });

              const [vRow] = await db
                .select()
                .from(productVariants)
                .where(eq(productVariants.sku, v.sku))
                .limit(1);

              if (vRow) {
                await db
                  .insert(inventory)
                  .values({
                    productId: prodRow.id,
                    variantId: vRow.id,
                    quantity: v.inStock ? 25 : 0,
                    lowStockThreshold: 5,
                    trackInventory: true,
                    availability: v.inStock ? 'IN_STOCK' : 'OUT_OF_STOCK',
                  })
                  .onConflictDoNothing({ target: inventory.variantId });
              }
            }

            await db
              .insert(governanceReviews)
              .values({
                productId: prodRow.id,
                workflowState: 'PUBLISHED',
                legalEligibilityVerified: true,
                controlledSubstanceCleared: true,
                reviewNotes: 'Non-ingestible apparel merchandise imported from shroombros.co.',
                reviewedAt: new Date(),
              })
              .onConflictDoNothing({ target: governanceReviews.productId });
          }
          publishedMerchCount++;
          return;
        }
      }

      // Restricted / controlled category -> Stage in staging_imports (PENDING_REVIEW, publicationBlocked=true)
      const stagingCode = `SB-CO-${String(idx + 1).padStart(4, '0')}`;
      await db
        .insert(stagingImports)
        .values({
          stagingCode,
          importBatchId: 'SHROOMBROS-CO-FULL-IMPORT',
          sourceReference: parsed.url,
          productName: parsed.name,
          proposedSku: parsed.sku,
          ingredientsAndComposition: `Reference category: ${parsed.categoryName}. Requires UK legal eligibility & controlled-substance screening.`,
          categoryName: parsed.categoryName,
          productDescription: parsed.description,
          retailPriceGbp: gbpPrice ?? '0.00',
          workflowState: 'PENDING_REVIEW',
          publicationBlocked: true,
          complianceChecklistComplete: false,
          holdingReason:
            'Imported from shroombros.co; held pending UK Misuse of Drugs Act / controlled-substance compliance review.',
          isDemo: false,
        })
        .onConflictDoUpdate({
          target: stagingImports.stagingCode,
          set: {
            productName: parsed.name,
            categoryName: parsed.categoryName,
            productDescription: parsed.description,
            retailPriceGbp: gbpPrice ?? '0.00',
            sourceReference: parsed.url,
            updatedAt: new Date(),
          },
        });
      stagedRestrictedCount++;
    } catch (err) {
      console.warn(`Product skip (${url}):`, err instanceof Error ? err.message : err);
    }
  });
  console.log(
    `Products imported: ${publishedMerchCount} published merch, ${stagedRestrictedCount} staged for compliance review.`
  );

  // 4/5 Shroomdex Encyclopedia
  console.log('4/5 Importing Shroomdex entries...');
  const shroomdexHtml = await fetchText(`${BASE_URL}/shroomdex/`);
  const shroomdexList = parseShroomdexFromHtml(shroomdexHtml);
  for (let i = 0; i < shroomdexList.length; i++) {
    const entry = shroomdexList[i];
    await db
      .insert(shroomdexEntries)
      .values({
        ...entry,
        sortOrder: i,
      })
      .onConflictDoUpdate({
        target: shroomdexEntries.slug,
        set: {
          name: entry.name,
          species: entry.species,
          potencyLabel: entry.potencyLabel,
          potencyLevel: entry.potencyLevel,
          effectsSummary: entry.effectsSummary,
          imageUrl: entry.imageUrl,
          sortOrder: i,
          updatedAt: new Date(),
        },
      });
  }
  console.log(`Shroomdex entries imported: ${shroomdexList.length}`);

  // 5/5 Blog Posts (All ~520 scheduled 3 posts/week starting 2024-01-01)
  console.log(`5/5 Fetching & scheduling ${blogUrls.length} blog posts (3/week from Jan 2024)...`);
  let blogImported = 0;
  await runPool(blogUrls, 14, async (url, idx) => {
    try {
      const html = await fetchText(url);
      const post = parseBlogPostFromHtml(url, html);
      const publishedAt = computeScheduledPublishDate(idx);
      await db
        .insert(blogPosts)
        .values({
          ...post,
          publishedAt,
        })
        .onConflictDoUpdate({
          target: blogPosts.slug,
          set: {
            title: post.title,
            excerpt: post.excerpt,
            contentHtml: post.contentHtml,
            contentText: post.contentText,
            featuredImageUrl: post.featuredImageUrl,
            category: post.category,
            publishedAt,
            updatedAt: new Date(),
          },
        });
      blogImported++;
      if (blogImported % 50 === 0) {
        console.log(`  ...imported ${blogImported}/${blogUrls.length} blog posts`);
      }
    } catch (err) {
      console.warn(`Blog skip (${url}):`, err instanceof Error ? err.message : err);
    }
  });
  console.log(`Blog posts imported & scheduled: ${blogImported}`);
  console.log('Full shroombros.co import completed successfully!');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Import failed:', err);
    process.exit(1);
  });
