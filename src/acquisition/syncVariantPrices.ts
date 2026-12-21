import dotenv from 'dotenv';
import { eq } from 'drizzle-orm';
import { getDb } from '../db/client.ts';
import { productVariants } from '../db/schema.ts';

dotenv.config();

const STORE_API_BASE = 'https://shroombros.co.uk/wp-json/wc/store/v1/products';

interface WcVariationResponse {
  id: number;
  is_in_stock?: boolean;
  prices?: {
    price?: string;
    regular_price?: string;
    sale_price?: string;
    currency_minor_unit?: number;
  };
}

function parseMinorPrice(raw: string | undefined, minorUnit = 2): number | null {
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round((num / 10 ** minorUnit) * 100) / 100;
}

async function fetchVariation(variationId: string, retries = 2): Promise<WcVariationResponse | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${STORE_API_BASE}/${variationId}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ShroomBrosUK-Sync/1.0)' },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        if (attempt === retries) return null;
        continue;
      }
      return (await res.json()) as WcVariationResponse;
    } catch {
      if (attempt === retries) return null;
      await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
    }
  }
  return null;
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T, idx: number) => Promise<void>
): Promise<void> {
  let cursor = 0;
  async function next() {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) break;
      await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
}

async function main(): Promise<void> {
  const db = getDb();
  if (!db) throw new Error('DATABASE_URL is not configured.');

  const allVariants = await db
    .select({
      id: productVariants.id,
      sku: productVariants.sku,
      label: productVariants.label,
    })
    .from(productVariants);

  const targets = allVariants
    .map((v) => {
      const match = v.sku.match(/-V(\d+)$/);
      return match ? { ...v, variationId: match[1] } : null;
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  console.log(`Found ${targets.length} WooCommerce variants to sync exact prices for...`);

  const updates: Array<{
    id: string;
    priceGbp: string;
    salePriceGbp: string | null;
    availability: 'IN_STOCK' | 'OUT_OF_STOCK';
  }> = [];

  let fetched = 0;
  await runPool(targets, 20, async (v) => {
    const data = await fetchVariation(v.variationId);
    fetched++;
    if (fetched % 100 === 0) {
      console.log(`  fetched ${fetched}/${targets.length} variation prices...`);
    }
    if (!data?.prices) return;
    const minorUnit = data.prices.currency_minor_unit ?? 2;
    const regularPrice =
      parseMinorPrice(data.prices.regular_price, minorUnit) ??
      parseMinorPrice(data.prices.price, minorUnit);
    const saleRaw = parseMinorPrice(data.prices.sale_price, minorUnit);
    const salePrice =
      saleRaw !== null && regularPrice !== null && saleRaw < regularPrice ? saleRaw : null;

    if (regularPrice !== null) {
      updates.push({
        id: v.id,
        priceGbp: regularPrice.toFixed(2),
        salePriceGbp: salePrice !== null ? salePrice.toFixed(2) : null,
        availability: data.is_in_stock === false ? 'OUT_OF_STOCK' : 'IN_STOCK',
      });
    }
  });

  console.log(`Updating ${updates.length} variant rows in Neon PostgreSQL...`);
  let updated = 0;
  await runPool(updates, 10, async (u) => {
    await db
      .update(productVariants)
      .set({
        priceGbp: u.priceGbp,
        salePriceGbp: u.salePriceGbp,
        availability: u.availability,
        updatedAt: new Date(),
      })
      .where(eq(productVariants.id, u.id));
    updated++;
    if (updated % 100 === 0) {
      console.log(`  updated ${updated}/${updates.length} variant rows...`);
    }
  });

  console.log(`Done! Synced exact GBP prices for ${updated} variants.`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Variant price sync failed:', err);
    process.exit(1);
  });
