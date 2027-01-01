import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { neon } from '@neondatabase/serverless';
import {
  computeDeterministicPercent,
  computeReducedPriceGbp,
  type PriceCutConfig,
} from './prices-engine.ts';

const ROOT = process.cwd();
const CONFIG_PATH = path.join(ROOT, 'seo', 'price-cut.config.json');

async function main() {
  if (!process.argv.includes('--confirm')) {
    console.error(
      '[prices:apply] BLOCKED: Explicit confirmation required. Run `npm run prices:preview` first, review the CSV, then run `npm run prices:apply -- --confirm`.'
    );
    process.exit(1);
  }

  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) as PriceCutConfig;
  const sql = neon(process.env.DATABASE_URL!);
  const adjustmentId = `cut-${config.seed}`;

  // 1. Ensure price_adjustments ledger table exists
  await sql`
    CREATE TABLE IF NOT EXISTS price_adjustments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      adjustment_id text NOT NULL,
      product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      variant_id uuid REFERENCES product_variants(id) ON DELETE CASCADE,
      currency text NOT NULL DEFAULT 'GBP',
      original_price_gbp numeric(10,2) NOT NULL,
      original_sale_price_gbp numeric(10,2),
      percent numeric(5,2) NOT NULL,
      new_price_gbp numeric(10,2) NOT NULL,
      new_sale_price_gbp numeric(10,2),
      effective_percent numeric(5,2) NOT NULL,
      mode text NOT NULL DEFAULT 'permanent',
      seed_id text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now(),
      rolled_back_at timestamptz
    )
  `;

  // 2. Idempotency check: never cut twice for the same active adjustmentId
  const [already] = await sql`
    SELECT count(*)::int AS cnt FROM price_adjustments
    WHERE adjustment_id = ${adjustmentId} AND rolled_back_at IS NULL
  `;
  if ((already?.cnt ?? 0) > 0) {
    console.log(
      `[prices:apply] Idempotent no-op: adjustment "${adjustmentId}" is already active (${already.cnt} rows). Roll back first before re-running.`
    );
    return;
  }

  // 3. Full backup snapshot BEFORE changing a single price
  const products = await sql`
    SELECT p.id, p.slug, p.sku, p.name, p.price_gbp, p.sale_price_gbp, p.enquiry_only, c.name AS category_name
    FROM products p
    JOIN product_categories c ON c.id = p.category_id
    WHERE p.workflow_state = 'PUBLISHED' AND p.archived = false
  `;
  const variants = await sql`
    SELECT pv.id, pv.product_id, pv.sku, pv.label, pv.price_gbp, pv.sale_price_gbp
    FROM product_variants pv
    JOIN products p ON p.id = pv.product_id
    WHERE p.workflow_state = 'PUBLISHED' AND p.archived = false
  `;

  const tagArg = process.argv.find((a) => a.startsWith('--tag='))?.slice('--tag='.length);
  const adjFileArg = process.argv.find((a) => a.startsWith('--adjustments-file='))?.slice('--adjustments-file='.length);
  const ts = tagArg || new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(ROOT, 'seo', `price-backup-${ts}.json`);
  fs.writeFileSync(
    backupPath,
    `${JSON.stringify({ adjustmentId, seed: config.seed, backedUpAt: new Date().toISOString(), products, variants }, null, 2)}\n`,
    'utf8'
  );
  console.log(`[prices:apply] Backup written to ${backupPath}`);

  const variantsByProduct = new Map<string, typeof variants>();
  for (const v of variants) {
    const pid = String(v.product_id);
    const list = variantsByProduct.get(pid) ?? [];
    list.push(v);
    variantsByProduct.set(pid, list);
  }

  const excludeCats = new Set(config.excludeCategories.map((c) => c.toLowerCase()));
  const excludeProds = new Set(config.excludeProducts.map((s) => s.toLowerCase()));

  let updatedProducts = 0;
  let updatedVariants = 0;
  const recordedRows: Array<Record<string, unknown>> = [];

  for (const p of products) {
    const pid = String(p.id);
    const cat = String(p.category_name);
    const slug = String(p.slug);
    const isExcluded =
      excludeCats.has(cat.toLowerCase()) ||
      excludeProds.has(slug.toLowerCase()) ||
      excludeProds.has(pid.toLowerCase());
    const oldP = p.price_gbp !== null ? Number(p.price_gbp) : null;
    const oldSaleP = p.sale_price_gbp !== null ? Number(p.sale_price_gbp) : null;

    if (isExcluded || p.enquiry_only || oldP === null || oldP <= 0) continue;

    const pct = computeDeterministicPercent(
      config.seed,
      pid,
      config.minPercent,
      config.maxPercent,
      config.stepPercent
    );
    const pCalc = computeReducedPriceGbp(oldP, pct, config);
    const pSaleCalc =
      oldSaleP !== null && oldSaleP > 0 && config.onSaleProducts === 'adjustBoth'
        ? computeReducedPriceGbp(oldSaleP, pct, config)
        : null;

    await sql`
      UPDATE products
      SET price_gbp = ${pCalc.newPriceGbp.toFixed(2)},
          sale_price_gbp = ${pSaleCalc ? pSaleCalc.newPriceGbp.toFixed(2) : p.sale_price_gbp},
          updated_at = now()
      WHERE id = ${pid}
    `;
    await sql`
      INSERT INTO price_adjustments (adjustment_id, product_id, variant_id, currency, original_price_gbp, original_sale_price_gbp, percent, new_price_gbp, new_sale_price_gbp, effective_percent, mode, seed_id)
      VALUES (${adjustmentId}, ${pid}, NULL, 'GBP', ${oldP.toFixed(2)}, ${oldSaleP !== null ? oldSaleP.toFixed(2) : null}, ${pct.toFixed(2)}, ${pCalc.newPriceGbp.toFixed(2)}, ${pSaleCalc ? pSaleCalc.newPriceGbp.toFixed(2) : null}, ${pCalc.effectivePercent.toFixed(2)}, ${config.mode}, ${config.seed})
    `;
    recordedRows.push({
      adjustment_id: adjustmentId,
      product_id: pid,
      slug,
      sku: p.sku,
      name: p.name,
      variant_id: null,
      currency: 'GBP',
      original_price_gbp: Number(oldP.toFixed(2)),
      original_sale_price_gbp: oldSaleP !== null ? Number(oldSaleP.toFixed(2)) : null,
      percent: pct,
      new_price_gbp: pCalc.newPriceGbp,
      new_sale_price_gbp: pSaleCalc ? pSaleCalc.newPriceGbp : null,
      effective_percent: pCalc.effectivePercent,
      mode: config.mode,
      seed_id: config.seed,
    });
    updatedProducts++;

    for (const v of variantsByProduct.get(pid) ?? []) {
      const vOld = v.price_gbp !== null ? Number(v.price_gbp) : null;
      const vOldSale = v.sale_price_gbp !== null ? Number(v.sale_price_gbp) : null;
      if (vOld === null || vOld <= 0) continue;

      const vCalc = computeReducedPriceGbp(vOld, pct, config);
      const vSaleCalc =
        vOldSale !== null && vOldSale > 0 && config.onSaleProducts === 'adjustBoth'
          ? computeReducedPriceGbp(vOldSale, pct, config)
          : null;

      await sql`
        UPDATE product_variants
        SET price_gbp = ${vCalc.newPriceGbp.toFixed(2)},
            sale_price_gbp = ${vSaleCalc ? vSaleCalc.newPriceGbp.toFixed(2) : v.sale_price_gbp},
            updated_at = now()
        WHERE id = ${v.id}
      `;
      await sql`
        INSERT INTO price_adjustments (adjustment_id, product_id, variant_id, currency, original_price_gbp, original_sale_price_gbp, percent, new_price_gbp, new_sale_price_gbp, effective_percent, mode, seed_id)
        VALUES (${adjustmentId}, ${pid}, ${v.id}, 'GBP', ${vOld.toFixed(2)}, ${vOldSale !== null ? vOldSale.toFixed(2) : null}, ${pct.toFixed(2)}, ${vCalc.newPriceGbp.toFixed(2)}, ${vSaleCalc ? vSaleCalc.newPriceGbp.toFixed(2) : null}, ${vCalc.effectivePercent.toFixed(2)}, ${config.mode}, ${config.seed})
      `;
      recordedRows.push({
        adjustment_id: adjustmentId,
        product_id: pid,
        slug,
        name: p.name,
        variant_id: v.id,
        variant_sku: v.sku,
        variant_label: v.label,
        currency: 'GBP',
        original_price_gbp: Number(vOld.toFixed(2)),
        original_sale_price_gbp: vOldSale !== null ? Number(vOldSale.toFixed(2)) : null,
        percent: pct,
        new_price_gbp: vCalc.newPriceGbp,
        new_sale_price_gbp: vSaleCalc ? vSaleCalc.newPriceGbp : null,
        effective_percent: vCalc.effectivePercent,
        mode: config.mode,
        seed_id: config.seed,
      });
      updatedVariants++;
    }
  }

  if (adjFileArg) {
    const adjPath = path.isAbsolute(adjFileArg) ? adjFileArg : path.join(ROOT, adjFileArg);
    fs.writeFileSync(
      adjPath,
      `${JSON.stringify({ adjustmentId, seed: config.seed, appliedAt: new Date().toISOString(), updatedProducts, updatedVariants, rows: recordedRows }, null, 2)}\n`,
      'utf8'
    );
    console.log(`[prices:apply] Adjustments ledger written to ${adjPath}`);
  }

  console.log(
    `[prices:apply] APPLIED "${adjustmentId}": updated ${updatedProducts} products and ${updatedVariants} variants. Rollback command: npm run prices:rollback -- ${backupPath}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
