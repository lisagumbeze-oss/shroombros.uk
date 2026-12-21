import { and, desc, eq, gte, inArray, lte } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import { inventory, orders, productImages, products } from '../../db/schema.ts';

export type SocialProofNoticeType =
  | 'purchase'
  | 'new_arrival'
  | 'low_stock'
  | 'delivery_info'
  | 'crypto_promo';

export interface SanitizedSocialProofNotice {
  id: string;
  type: SocialProofNoticeType;
  productId: string | null;
  productSlug: string | null;
  productName: string;
  productImage: string;
  productUrl: string;
  productKind: 'retail' | 'promo';
  locationLabel: string | null;
  timeBucket: string | null;
  headline: string;
  subline: string;
}

export interface SocialProofFeedResponse {
  enabled: boolean;
  mode: 'purchases' | 'truthful_fallback' | 'disabled';
  qualifyingOrderCount: number;
  items: SanitizedSocialProofNotice[];
  config: {
    displaySeconds: number;
    startDelaySeconds: number;
    intervalSeconds: number;
    maxPerSession: number;
  };
}

const CONFIG = {
  displaySeconds: 4,
  startDelaySeconds: 9,
  intervalSeconds: 30,
  maxPerSession: 4,
  dataWindowDays: 14,
  minimumDelayMinutes: 15,
  minOrdersToEnablePurchases: 5,
  kThreshold: 3,
  cacheTtlMs: 2 * 60 * 1000,
};

let cachedFeed: { expiresAt: number; payload: SocialProofFeedResponse } | null = null;

function formatRelativeBucket(date: Date, nowMs: number): string {
  const diffMin = Math.max(15, Math.floor((nowMs - date.getTime()) / 60000));
  if (diffMin < 60) {
    const rounded = Math.floor(diffMin / 5) * 5;
    return `${Math.max(15, rounded)} minutes ago`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return '1 hour ago';
  if (diffHours < 24) return `${diffHours} hours ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return '1 day ago';
  return `${diffDays} days ago`;
}

export async function getSocialProofFeed(): Promise<SocialProofFeedResponse> {
  if (process.env.SOCIAL_PROOF_ENABLED === 'false') {
    return {
      enabled: false,
      mode: 'disabled',
      qualifyingOrderCount: 0,
      items: [],
      config: {
        displaySeconds: CONFIG.displaySeconds,
        startDelaySeconds: CONFIG.startDelaySeconds,
        intervalSeconds: CONFIG.intervalSeconds,
        maxPerSession: CONFIG.maxPerSession,
      },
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
      mode: 'disabled',
      qualifyingOrderCount: 0,
      items: [],
      config: {
        displaySeconds: CONFIG.displaySeconds,
        startDelaySeconds: CONFIG.startDelaySeconds,
        intervalSeconds: CONFIG.intervalSeconds,
        maxPerSession: CONFIG.maxPerSession,
      },
    };
  }

  const windowStart = new Date(nowMs - CONFIG.dataWindowDays * 24 * 60 * 60 * 1000);
  const minDelayCutoff = new Date(nowMs - CONFIG.minimumDelayMinutes * 60 * 1000);

  // 1. Fetch ONLY real, paid/fulfilled, non-opted-out orders within the privacy window
  const qualifyingOrders = await db
    .select({
      country: orders.country,
      city: orders.city,
      shippingMethod: orders.shippingMethod,
      items: orders.items,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(
      and(
        inArray(orders.status, ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED']),
        eq(orders.excludeFromSocialProof, false),
        gte(orders.createdAt, windowStart),
        lte(orders.createdAt, minDelayCutoff)
      )
    )
    .orderBy(desc(orders.createdAt))
    .limit(50)
    .catch(() => []);

  // Load published products + primary images so every notice links to a verified live product
  const [publishedProducts, primaryImages] = await Promise.all([
    db
      .select({
        id: products.id,
        slug: products.slug,
        sku: products.sku,
        name: products.name,
        salePriceGbp: products.salePriceGbp,
        createdAt: products.createdAt,
      })
      .from(products)
      .where(and(eq(products.workflowState, 'PUBLISHED'), eq(products.archived, false)))
      .orderBy(desc(products.createdAt))
      .limit(250),
    db
      .select({
        productId: productImages.productId,
        url: productImages.url,
        isPrimary: productImages.isPrimary,
      })
      .from(productImages),
  ]);

  const imageByProductId = new Map<string, string>();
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

  // 2. If enough real qualifying orders exist, build anonymized real purchase notices
  if (qualifyingOrders.length >= CONFIG.minOrdersToEnablePurchases) {
    // Compute k-anonymity counts per city and per country
    const cityCounts = new Map<string, number>();
    const countryCounts = new Map<string, number>();
    for (const o of qualifyingOrders) {
      const cKey = `${o.country.trim().toLowerCase()}|${o.city.trim().toLowerCase()}`;
      cityCounts.set(cKey, (cityCounts.get(cKey) ?? 0) + 1);
      const ctrKey = o.country.trim().toLowerCase();
      countryCounts.set(ctrKey, (countryCounts.get(ctrKey) ?? 0) + 1);
    }

    const notices: SanitizedSocialProofNotice[] = [];
    const seenSlugs = new Set<string>();

    for (let idx = 0; idx < qualifyingOrders.length; idx++) {
      const order = qualifyingOrders[idx];
      const lineItems = Array.isArray(order.items) ? order.items : [];
      const firstLine = lineItems[0];
      if (!firstLine) continue;

      const matchedProduct =
        productBySku.get(String(firstLine.sku || '').split('-V')[0].toUpperCase()) ??
        productByName.get(String(firstLine.name || '').trim().toLowerCase());

      if (!matchedProduct || seenSlugs.has(matchedProduct.slug)) continue;
      seenSlugs.add(matchedProduct.slug);

      const cleanCountry = order.country.trim() || 'United Kingdom';
      const cleanCity = order.city.trim();
      const cityKey = `${cleanCountry.toLowerCase()}|${cleanCity.toLowerCase()}`;
      const countryKey = cleanCountry.toLowerCase();

      let locationLabel = 'the United Kingdom';
      if (order.shippingMethod === 'uk' || cleanCountry.toLowerCase() === 'united kingdom') {
        locationLabel =
          (cityCounts.get(cityKey) ?? 0) >= CONFIG.kThreshold && cleanCity.length > 1
            ? cleanCity
            : 'the United Kingdom';
      } else if ((countryCounts.get(countryKey) ?? 0) >= CONFIG.kThreshold) {
        locationLabel = cleanCountry;
      } else {
        locationLabel = order.shippingMethod === 'europe' ? 'Europe' : 'International';
      }

      const timeBucket = formatRelativeBucket(order.createdAt, nowMs);
      notices.push({
        id: `purchase-${matchedProduct.id}-${idx}`,
        type: 'purchase',
        productId: matchedProduct.id,
        productSlug: matchedProduct.slug,
        productName: matchedProduct.name,
        productImage: imageByProductId.get(matchedProduct.id) ?? '/logo.png',
        productUrl: `/shop/${matchedProduct.slug}`,
        productKind: matchedProduct.salePriceGbp ? 'promo' : 'retail',
        locationLabel,
        timeBucket,
        headline: `Someone in ${locationLabel} bought ${matchedProduct.name}`,
        subline: `${timeBucket} · Verified purchase`,
      });

      if (notices.length >= 20) break;
    }

    if (notices.length > 0) {
      const payload: SocialProofFeedResponse = {
        enabled: true,
        mode: 'purchases',
        qualifyingOrderCount: qualifyingOrders.length,
        items: notices,
        config: {
          displaySeconds: CONFIG.displaySeconds,
          startDelaySeconds: CONFIG.startDelaySeconds,
          intervalSeconds: CONFIG.intervalSeconds,
          maxPerSession: CONFIG.maxPerSession,
        },
      };
      cachedFeed = { expiresAt: nowMs + CONFIG.cacheTtlMs, payload };
      return payload;
    }
  }

  // 3. Truthful fallbacks (never fake purchases!) when qualifying paid orders < 5
  const fallbacks: SanitizedSocialProofNotice[] = [];

  // Real Crypto 5% OFF promo notice
  fallbacks.push({
    id: 'fallback-crypto-5-off',
    type: 'crypto_promo',
    productId: null,
    productSlug: null,
    productName: 'Pay with Crypto & Save 5%',
    productImage: '/logo.png',
    productUrl: '/how-to-pay-with-crypto',
    productKind: 'promo',
    locationLabel: null,
    timeBucket: null,
    headline: 'Save 5% automatically on Crypto orders',
    subline: 'BTC · ETH · LTC · Monero · View payment guide',
  });

  // Real UK Free Shipping over £500 notice
  fallbacks.push({
    id: 'fallback-free-uk-shipping',
    type: 'delivery_info',
    productId: null,
    productSlug: null,
    productName: 'Free Tracked UK Shipping Over £500',
    productImage: '/logo.png',
    productUrl: '/shipping-policy',
    productKind: 'retail',
    locationLabel: null,
    timeBucket: null,
    headline: 'Free tracked UK delivery on orders over £500',
    subline: 'Same-day dispatch before 11am · Discreet packaging',
  });

  // Real low-stock published items from live Neon inventory (only when genuinely low stock > 0)
  const lowStockRows = await db
    .select({
      productId: inventory.productId,
      quantity: inventory.quantity,
      lowStockThreshold: inventory.lowStockThreshold,
    })
    .from(inventory)
    .where(and(eq(inventory.trackInventory, true)))
    .limit(50)
    .catch(() => []);

  const publishedById = new Map(publishedProducts.map((p) => [p.id, p]));
  const addedSlugs = new Set<string>();

  for (const row of lowStockRows) {
    if (row.quantity <= 0 || row.quantity > row.lowStockThreshold) continue;
    const prod = publishedById.get(row.productId);
    if (!prod || addedSlugs.has(prod.slug)) continue;
    addedSlugs.add(prod.slug);
    fallbacks.push({
      id: `fallback-low-stock-${prod.id}`,
      type: 'low_stock',
      productId: prod.id,
      productSlug: prod.slug,
      productName: prod.name,
      productImage: imageByProductId.get(prod.id) ?? '/logo.png',
      productUrl: `/shop/${prod.slug}`,
      productKind: 'retail',
      locationLabel: null,
      timeBucket: null,
      headline: `Low stock: ${prod.name}`,
      subline: `Only ${row.quantity} left in UK stock · View product`,
    });
    if (fallbacks.length >= 6) break;
  }

  // Real newest published catalog arrivals
  for (const prod of publishedProducts.slice(0, 6)) {
    if (addedSlugs.has(prod.slug)) continue;
    addedSlugs.add(prod.slug);
    fallbacks.push({
      id: `fallback-arrival-${prod.id}`,
      type: 'new_arrival',
      productId: prod.id,
      productSlug: prod.slug,
      productName: prod.name,
      productImage: imageByProductId.get(prod.id) ?? '/logo.png',
      productUrl: `/shop/${prod.slug}`,
      productKind: prod.salePriceGbp ? 'promo' : 'retail',
      locationLabel: null,
      timeBucket: null,
      headline: `Featured in UK Shop: ${prod.name}`,
      subline: 'In stock · Discreet UK, EU & Worldwide shipping',
    });
    if (fallbacks.length >= 8) break;
  }

  const payload: SocialProofFeedResponse = {
    enabled: true,
    mode: 'truthful_fallback',
    qualifyingOrderCount: qualifyingOrders.length,
    items: fallbacks,
    config: {
      displaySeconds: CONFIG.displaySeconds,
      startDelaySeconds: CONFIG.startDelaySeconds,
      intervalSeconds: CONFIG.intervalSeconds,
      maxPerSession: CONFIG.maxPerSession,
    },
  };
  cachedFeed = { expiresAt: nowMs + CONFIG.cacheTtlMs, payload };
  return payload;
}
