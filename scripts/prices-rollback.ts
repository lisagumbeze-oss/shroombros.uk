import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { neon } from '@neondatabase/serverless';

async function main() {
  const arg = process.argv[2]?.trim();
  if (!arg) {
    console.error('Usage: npm run prices:rollback -- <adjustmentId | path-to-backup.json>');
    process.exit(1);
  }

  let adjustmentId = arg;
  const resolvedPath = path.isAbsolute(arg) ? arg : path.join(process.cwd(), arg);
  if (fs.existsSync(resolvedPath) && resolvedPath.endsWith('.json')) {
    const backup = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
    if (backup.adjustmentId) {
      adjustmentId = String(backup.adjustmentId);
      console.log(`[prices:rollback] Loaded adjustmentId "${adjustmentId}" from backup ${arg}`);
    }
  }

  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`
    SELECT id, product_id, variant_id, original_price_gbp, original_sale_price_gbp
    FROM price_adjustments
    WHERE adjustment_id = ${adjustmentId} AND rolled_back_at IS NULL
  `;

  if (rows.length === 0) {
    console.log(`[prices:rollback] No active adjustment rows found for "${adjustmentId}".`);
    return;
  }

  let restoredProducts = 0;
  let restoredVariants = 0;

  for (const r of rows) {
    if (r.variant_id) {
      await sql`
        UPDATE product_variants
        SET price_gbp = ${r.original_price_gbp},
            sale_price_gbp = ${r.original_sale_price_gbp},
            updated_at = now()
        WHERE id = ${r.variant_id}
      `;
      restoredVariants++;
    } else {
      await sql`
        UPDATE products
        SET price_gbp = ${r.original_price_gbp},
            sale_price_gbp = ${r.original_sale_price_gbp},
            updated_at = now()
        WHERE id = ${r.product_id}
      `;
      restoredProducts++;
    }
  }

  await sql`
    UPDATE price_adjustments
    SET rolled_back_at = now()
    WHERE adjustment_id = ${adjustmentId} AND rolled_back_at IS NULL
  `;

  console.log(
    `[prices:rollback] RESTORED "${adjustmentId}": ${restoredProducts} products and ${restoredVariants} variants reverted to exact original prices.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
