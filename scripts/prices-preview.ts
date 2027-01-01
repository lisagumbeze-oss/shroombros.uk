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

function escapeCsv(v: string | number | boolean | null): string {
  const s = v === null ? '' : String(v);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

async function main() {
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) as PriceCutConfig;
  const sql = neon(process.env.DATABASE_URL!);

  const products = await sql`
    SELECT p.id, p.slug, p.sku, p.name, p.price_gbp, p.sale_price_gbp, p.enquiry_only, c.name AS category_name
    FROM products p
    JOIN product_categories c ON c.id = p.category_id
    WHERE p.workflow_state = 'PUBLISHED' AND p.archived = false
    ORDER BY c.name, p.name
  `;

  const variants = await sql`
    SELECT pv.id, pv.product_id, pv.sku, pv.label, pv.price_gbp, pv.sale_price_gbp
    FROM product_variants pv
    JOIN products p ON p.id = pv.product_id
    WHERE p.workflow_state = 'PUBLISHED' AND p.archived = false
    ORDER BY pv.product_id, pv.sort_order
  `;

  const variantsByProduct = new Map<string, typeof variants>();
  for (const v of variants) {
    const pid = String(v.product_id);
    const list = variantsByProduct.get(pid) ?? [];
    list.push(v);
    variantsByProduct.set(pid, list);
  }

  const excludeCats = new Set(config.excludeCategories.map((c) => c.toLowerCase()));
  const excludeProds = new Set(config.excludeProducts.map((s) => s.toLowerCase()));

  const csvRows: string[] = [
    'recordType,productId,variantId,sku,productName,variantLabel,category,oldPriceGbp,oldSalePriceGbp,targetPercent,newPriceGbp,newSalePriceGbp,effectivePercent,status,flags',
  ];

  let productsChanged = 0;
  let productsSkipped = 0;
  let variantsChanged = 0;
  let variantsSkipped = 0;
  let totalOldVariantValue = 0;
  let totalNewVariantValue = 0;
  const percents: number[] = [];
  const histogram: Record<string, number> = {};
  const skippedReasons: Record<string, number> = {};

  for (const p of products) {
    const pid = String(p.id);
    const cat = String(p.category_name);
    const slug = String(p.slug);
    const pVars = variantsByProduct.get(pid) ?? [];

    const isExcluded =
      excludeCats.has(cat.toLowerCase()) ||
      excludeProds.has(slug.toLowerCase()) ||
      excludeProds.has(pid.toLowerCase());

    const pct = computeDeterministicPercent(
      config.seed,
      pid,
      config.minPercent,
      config.maxPercent,
      config.stepPercent
    );

    const oldP = p.price_gbp !== null ? Number(p.price_gbp) : null;
    const oldSaleP = p.sale_price_gbp !== null ? Number(p.sale_price_gbp) : null;

    if (isExcluded || p.enquiry_only || oldP === null || oldP <= 0) {
      const reason = isExcluded ? 'excluded' : p.enquiry_only ? 'enquiry_only' : 'no_valid_price';
      productsSkipped++;
      skippedReasons[reason] = (skippedReasons[reason] ?? 0) + 1;
      csvRows.push(
        ['product', pid, '', p.sku, p.name, '', cat, oldP, oldSaleP, pct, '', '', '', 'SKIPPED', reason]
          .map(escapeCsv)
          .join(',')
      );
      for (const v of pVars) {
        variantsSkipped++;
        csvRows.push(
          ['variant', pid, v.id, v.sku, p.name, v.label, cat, v.price_gbp, v.sale_price_gbp, pct, '', '', '', 'SKIPPED', reason]
            .map(escapeCsv)
            .join(',')
        );
      }
      continue;
    }

    const pCalc = computeReducedPriceGbp(oldP, pct, config);
    const pSaleCalc =
      oldSaleP !== null && oldSaleP > 0 && config.onSaleProducts === 'adjustBoth'
        ? computeReducedPriceGbp(oldSaleP, pct, config)
        : null;

    productsChanged++;
    percents.push(pct);
    const bucket = `${pct.toFixed(1)}%`;
    histogram[bucket] = (histogram[bucket] ?? 0) + 1;

    csvRows.push(
      [
        'product',
        pid,
        '',
        p.sku,
        p.name,
        '',
        cat,
        oldP.toFixed(2),
        oldSaleP !== null ? oldSaleP.toFixed(2) : '',
        pct.toFixed(1),
        pCalc.newPriceGbp.toFixed(2),
        pSaleCalc ? pSaleCalc.newPriceGbp.toFixed(2) : '',
        pCalc.effectivePercent.toFixed(2),
        'CHANGE',
        oldSaleP !== null ? 'on_sale_adjustBoth' : '',
      ]
        .map(escapeCsv)
        .join(',')
    );

    for (const v of pVars) {
      const vOld = v.price_gbp !== null ? Number(v.price_gbp) : null;
      const vOldSale = v.sale_price_gbp !== null ? Number(v.sale_price_gbp) : null;
      if (vOld === null || vOld <= 0) {
        variantsSkipped++;
        continue;
      }
      const vCalc = computeReducedPriceGbp(vOld, pct, config);
      const vSaleCalc =
        vOldSale !== null && vOldSale > 0 && config.onSaleProducts === 'adjustBoth'
          ? computeReducedPriceGbp(vOldSale, pct, config)
          : null;

      variantsChanged++;
      totalOldVariantValue += vOld;
      totalNewVariantValue += vCalc.newPriceGbp;

      csvRows.push(
        [
          'variant',
          pid,
          v.id,
          v.sku,
          p.name,
          v.label,
          cat,
          vOld.toFixed(2),
          vOldSale !== null ? vOldSale.toFixed(2) : '',
          pct.toFixed(1),
          vCalc.newPriceGbp.toFixed(2),
          vSaleCalc ? vSaleCalc.newPriceGbp.toFixed(2) : '',
          vCalc.effectivePercent.toFixed(2),
          'CHANGE',
          vOldSale !== null ? 'on_sale_adjustBoth' : '',
        ]
          .map(escapeCsv)
          .join(',')
      );
    }
  }

  percents.sort((a, b) => a - b);
  const avgPercent =
    percents.length > 0
      ? Number((percents.reduce((s, x) => s + x, 0) / percents.length).toFixed(2))
      : 0;
  const medianPercent =
    percents.length > 0 ? percents[Math.floor(percents.length / 2)] : 0;

  const tagArg = process.argv.find((a) => a.startsWith('--tag='))?.slice('--tag='.length);
  const dateStamp = tagArg || new Date().toISOString().slice(0, 10);
  const csvPath = path.join(ROOT, 'seo', `price-cut-preview-${dateStamp}.csv`);
  const summaryPath = path.join(ROOT, 'seo', `price-cut-preview-${dateStamp}.json`);

  fs.writeFileSync(csvPath, `${csvRows.join('\n')}\n`, 'utf8');

  const summary = {
    generatedAt: new Date().toISOString(),
    dryRunOnly: true,
    mode: config.mode,
    seed: config.seed,
    range: `${config.minPercent}% - ${config.maxPercent}% (step ${config.stepPercent}%)`,
    productsChanged,
    productsSkipped,
    variantsChanged,
    variantsSkipped,
    skippedReasons,
    avgPercent,
    medianPercent,
    minPercentApplied: percents[0] ?? 0,
    maxPercentApplied: percents[percents.length - 1] ?? 0,
    histogram,
    catalogVariantSumBeforeGbp: Number(totalOldVariantValue.toFixed(2)),
    catalogVariantSumAfterGbp: Number(totalNewVariantValue.toFixed(2)),
    overallCatalogReductionPercent:
      totalOldVariantValue > 0
        ? Number((((totalOldVariantValue - totalNewVariantValue) / totalOldVariantValue) * 100).toFixed(2))
        : 0,
    costDataAvailable: false,
    previewCsvPath: csvPath,
  };

  fs.writeFileSync(summaryPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
  console.log('\n=== PHASE 3 DRY-RUN PREVIEW REPORT (NO PRICES MODIFIED) ===');
  console.log(summary);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
