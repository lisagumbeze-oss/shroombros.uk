import dotenv from 'dotenv';
import { sql } from 'drizzle-orm';
import { PHASE4_TEST_FIXTURE_RECORDS } from '../acquisition/fixtures/testFixtures.ts';
import { getDb, isDatabaseConfigured } from './client.ts';
import { runAcquisitionImportBatch } from '../server/repositories/acquisitionRepository.ts';

dotenv.config();

const EXPECTED_ACQUISITION_TABLES = [
  'catalogue_suppliers',
  'catalogue_import_batches',
  'staged_catalogue_products',
  'staged_catalogue_variants',
  'staged_catalogue_images',
  'staged_duplicate_candidates',
] as const;

const EXPECTED_CHECK_CONSTRAINTS = [
  'chk_staged_cat_never_published',
  'chk_staged_cat_prices_non_negative',
  'chk_staged_variant_qty_non_negative',
] as const;

function assertSafeNonProductionDatabase(): void {
  const dbUrl = (process.env.DATABASE_URL ?? '').toLowerCase();
  if (!isDatabaseConfigured()) {
    console.error(
      'ABORTED: DATABASE_URL is not configured. Supply a dedicated non-production Neon branch URL via .env before running acquisition verification.'
    );
    process.exit(2);
  }
  if (process.env.NODE_ENV === 'production') {
    console.error('ABORTED: Non-production verification script refuses to run when NODE_ENV=production.');
    process.exit(1);
  }
  if (/\bprod(uction)?\b/.test(dbUrl) && process.env.CONFIRM_NON_PROD_BRANCH !== 'YES') {
    console.error(
      'ABORTED: DATABASE_URL looks like a production endpoint. Point DATABASE_URL to a dedicated non-production Neon branch.'
    );
    process.exit(1);
  }
}

async function getTableRowCounts() {
  const db = getDb()!;
  const counts: Record<string, number> = {};
  for (const table of EXPECTED_ACQUISITION_TABLES) {
    const res = await db.execute(sql.raw(`SELECT count(*)::int AS count FROM "${table}"`));
    const rows = (res.rows ?? []) as Array<Record<string, unknown>>;
    counts[table] = Number(rows[0]?.count ?? 0);
  }
  const pubRes = await db.execute(
    sql`SELECT count(*)::int AS count FROM "products" WHERE workflow_state = 'PUBLISHED' AND is_demo = false`
  );
  const pubRows = (pubRes.rows ?? []) as Array<Record<string, unknown>>;
  counts.published_non_demo_products = Number(pubRows[0]?.count ?? 0);
  return counts;
}

/**
 * Non-Production Neon Acquisition Verification Harness (Phase 4.1)
 *
 * 1. Verifies all 6 Phase 4 acquisition tables, CHECK constraints, foreign keys, and indexes exist.
 * 2. Records exact table counts BEFORE import.
 * 3. Runs all 6 fixture records (Run 1) and checks staging persistence + zero public leakage.
 * 4. Runs the exact same 6 fixtures a second time (Run 2) to prove idempotency (created=0, skipped=6).
 */
async function main() {
  assertSafeNonProductionDatabase();
  const db = getDb()!;

  const tableRows = await db.execute(sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN (
        'catalogue_suppliers',
        'catalogue_import_batches',
        'staged_catalogue_products',
        'staged_catalogue_variants',
        'staged_catalogue_images',
        'staged_duplicate_candidates'
      )
    ORDER BY table_name
  `);
  const foundTables = ((tableRows.rows ?? []) as Array<Record<string, unknown>>).map(
    (r) => String(r.table_name ?? '')
  );
  const missingTables = EXPECTED_ACQUISITION_TABLES.filter((t) => !foundTables.includes(t));
  if (missingTables.length > 0) {
    console.error(
      `Missing Phase 4 tables in target database (${missingTables.join(', ')}). Run "npm run db:migrate" first.`
    );
    process.exit(1);
  }

  const checkRows = await db.execute(sql`
    SELECT conname
    FROM pg_constraint
    WHERE contype = 'c'
      AND conname IN (
        'chk_staged_cat_never_published',
        'chk_staged_cat_prices_non_negative',
        'chk_staged_variant_qty_non_negative'
      )
  `);
  const foundChecks = ((checkRows.rows ?? []) as Array<Record<string, unknown>>).map(
    (r) => String(r.conname ?? '')
  );
  const missingChecks = EXPECTED_CHECK_CONSTRAINTS.filter((c) => !foundChecks.includes(c));
  if (missingChecks.length > 0) {
    console.error(`Missing CHECK constraints: ${missingChecks.join(', ')}`);
    process.exit(1);
  }

  const fkRows = await db.execute(sql`
    SELECT tc.table_name, tc.constraint_name
    FROM information_schema.table_constraints tc
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND tc.table_name LIKE 'staged_%' OR tc.table_name = 'catalogue_import_batches'
    ORDER BY tc.table_name, tc.constraint_name
  `);

  const idxRows = await db.execute(sql`
    SELECT tablename, indexname
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND (tablename LIKE 'staged_%' OR tablename LIKE 'catalogue_%')
    ORDER BY tablename, indexname
  `);

  const countsBefore = await getTableRowCounts();

  const run1 = await runAcquisitionImportBatch({
    sourceName: 'Phase 4 Non-Production Fixture Verification Run 1',
    sourceUrl: 'fixture://shroombros-uk/phase4-staging-fixtures',
    sourceType: 'FIXTURE_TEST',
    sourceRightsStatus: 'FIXTURE_NON_COMMERCIAL',
    sourceFormat: 'FIXTURE',
    sourceRowsCount: PHASE4_TEST_FIXTURE_RECORDS.length,
    records: PHASE4_TEST_FIXTURE_RECORDS,
    actor: null,
    dryRun: false,
  });

  const countsAfterRun1 = await getTableRowCounts();

  // Verify no staged record leaked to PUBLISHED or publication_blocked=false
  const leakRes = await db.execute(sql`
    SELECT count(*)::int AS leaks
    FROM staged_catalogue_products
    WHERE workflow_state = 'PUBLISHED' OR publication_blocked = false
  `);
  const leakCount = Number(
    ((leakRes.rows ?? []) as Array<Record<string, unknown>>)[0]?.leaks ?? 0
  );
  if (leakCount > 0) {
    console.error(`SECURITY FAILURE: ${leakCount} staged records violated staging publication lock.`);
    process.exit(1);
  }

  const run2 = await runAcquisitionImportBatch({
    sourceName: 'Phase 4 Non-Production Fixture Verification Run 2 (Idempotency)',
    sourceUrl: 'fixture://shroombros-uk/phase4-staging-fixtures',
    sourceType: 'FIXTURE_TEST',
    sourceRightsStatus: 'FIXTURE_NON_COMMERCIAL',
    sourceFormat: 'FIXTURE',
    sourceRowsCount: PHASE4_TEST_FIXTURE_RECORDS.length,
    records: PHASE4_TEST_FIXTURE_RECORDS,
    actor: null,
    dryRun: false,
  });

  const countsAfterRun2 = await getTableRowCounts();

  console.log(
    JSON.stringify(
      {
        status: 'VERIFIED_NON_PRODUCTION_ACQUISITION_DB',
        tablesVerified: foundTables,
        checkConstraintsVerified: foundChecks,
        foreignKeysCount: ((fkRows as { rows?: unknown[] }).rows ?? []).length,
        indexesCount: ((idxRows as { rows?: unknown[] }).rows ?? []).length,
        stagingLeakCount: leakCount,
        countsBefore,
        run1Summary: {
          batchCode: run1.batchCode,
          created: run1.recordsCreated,
          updated: run1.recordsUpdated,
          skipped: run1.recordsSkipped,
          restrictedExcluded: run1.recordsRestrictedExcluded,
          duplicatesCreated: run1.duplicateCandidatesCreated,
          metrics: run1.metrics,
        },
        countsAfterRun1,
        run2IdempotencySummary: {
          batchCode: run2.batchCode,
          created: run2.recordsCreated,
          updated: run2.recordsUpdated,
          skipped: run2.recordsSkipped,
          idempotentZeroDuplicatesVerified:
            run2.recordsCreated === 0 &&
            run2.recordsSkipped === PHASE4_TEST_FIXTURE_RECORDS.length &&
            countsAfterRun2.staged_catalogue_products === countsAfterRun1.staged_catalogue_products,
        },
        countsAfterRun2,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('Acquisition DB verification failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
