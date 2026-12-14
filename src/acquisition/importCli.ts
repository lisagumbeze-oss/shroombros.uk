import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { PHASE4_TEST_FIXTURE_RECORDS } from './fixtures/testFixtures.ts';
import { discoverLiveUkEuProducts } from './liveSources.ts';
import {
  inspectSupplierSource,
  mapSupplierRowsToRecords,
  type ColumnMappingConfig,
} from './supplierParser.ts';
import type { RawAcquisitionRecord } from './types.ts';
import { isDatabaseConfigured } from '../db/client.ts';
import { runAcquisitionImportBatch } from '../server/repositories/acquisitionRepository.ts';

dotenv.config();

/**
 * Phase 4 / 4.1 / 4.2 Multi-Format Catalogue Acquisition CLI Importer
 *
 * Usage:
 *   npm run catalogue:import -- --fixture --dry-run
 *   npm run catalogue:import -- --fixture
 *   npm run catalogue:import -- --live [--dry-run] [--publish-eligible]
 *   npm run catalogue:import -- --file path/to/feed.csv [--supplier "Pennine Textiles"] [--mapping mapping.json] [--dry-run]
 */
async function main() {
  const args = process.argv.slice(2);
  const useFixture = args.includes('--fixture');
  const useLive = args.includes('--live');
  const dryRun = args.includes('--dry-run');
  const publishEligible = args.includes('--publish-eligible');
  const atomicRollbackOnError = args.includes('--atomic');

  const getArgVal = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : undefined;
  };

  const filePath = getArgVal('--file');
  const mappingPath = getArgVal('--mapping');
  const supplierOverride = getArgVal('--supplier');

  if (useFixture && process.env.NODE_ENV === 'production') {
    console.error('Blocked: --fixture cannot run in NODE_ENV=production.');
    process.exit(1);
  }

  let sourceName = 'Phase 4 Non-Production Test Fixtures';
  let sourceUrl = 'fixture://shroombros-uk/phase4-staging-fixtures';
  let sourceType = 'FIXTURE_TEST';
  let sourceFormat: 'CSV' | 'XLSX' | 'XML' | 'JSON' | 'FIXTURE' = 'FIXTURE';
  let sourceRowsCount = 0;
  let preMappingErrors: Array<{ sourceReference: string; sku?: string; error: string }> = [];
  let records: RawAcquisitionRecord[] = [];

  if (filePath) {
    const resolved = path.resolve(process.cwd(), filePath);
    if (!fs.existsSync(resolved)) {
      console.error(`Import file not found: ${resolved}`);
      process.exit(1);
    }

    const buffer = fs.readFileSync(resolved);
    const inspected = await inspectSupplierSource({
      fileName: path.basename(resolved),
      buffer,
    });

    let customMapping: ColumnMappingConfig = inspected.suggestedMapping;
    if (mappingPath) {
      const resolvedMap = path.resolve(process.cwd(), mappingPath);
      const mapJson = JSON.parse(fs.readFileSync(resolvedMap, 'utf8')) as ColumnMappingConfig;
      customMapping = { ...customMapping, ...mapJson };
    }

    const mapped = mapSupplierRowsToRecords({
      format: inspected.format,
      rows: inspected.rows,
      mapping: customMapping,
      sourceName: path.basename(resolved),
      sourceUrl: `file://${path.basename(resolved)}`,
      defaultSupplierName: supplierOverride,
    });

    records = mapped.mappedRecords;
    sourceFormat = mapped.format;
    sourceRowsCount = mapped.sourceRowsCount;
    preMappingErrors = mapped.validationErrors.map((e) => ({
      sourceReference: `Row ${e.rowNumber} (${e.sourceReference})`,
      sku: e.sku,
      error: e.error,
    }));
    sourceName = path.basename(resolved);
    sourceUrl = `file://${path.basename(resolved)}`;
    sourceType = `AUTHORISED_SUPPLIER_${mapped.format}`;
  } else if (useLive) {
    const liveResult = await discoverLiveUkEuProducts();
    records = liveResult.discoveredRecords;
    sourceFormat = 'JSON';
    sourceRowsCount = records.length;
    sourceName = 'Live UK/EU Accessible Catalogues (Wellcome Open API + Printful UK/EU)';
    sourceUrl = 'https://api.wellcomecollection.org/catalogue/v2/works';
    sourceType = 'LIVE_UK_EU_API_DISCOVERY';
    preMappingErrors = liveResult.errors.map((e) => ({
      sourceReference: e.source,
      error: e.error,
    }));
  } else if (useFixture) {
    records = PHASE4_TEST_FIXTURE_RECORDS;
    sourceRowsCount = records.length;
  } else {
    console.log(
      'Specify --live, --fixture, or --file <csv|xlsx|xml|json> [--supplier "..."] [--mapping map.json] [--dry-run] [--publish-eligible].'
    );
    process.exit(0);
  }

  if (!dryRun && !isDatabaseConfigured()) {
    console.error(
      'Database connectivity unavailable: DATABASE_URL is not configured. Staging import was not executed against PostgreSQL.'
    );
    process.exit(2);
  }

  const outcome = await runAcquisitionImportBatch({
    sourceName,
    sourceUrl,
    sourceType,
    sourceRightsStatus: useFixture
      ? 'FIXTURE_NON_COMMERCIAL'
      : useLive
        ? 'OPEN_ARCHIVE_AND_SUPPLIER_CATALOG'
        : 'PENDING_VERIFICATION',
    sourceFormat,
    sourceRowsCount,
    preMappingErrors,
    records,
    actor: null,
    dryRun,
    atomicRollbackOnError,
    autoPublishEligibleMerch: publishEligible && !useFixture,
  });

  console.log(JSON.stringify(outcome, null, 2));
  if (!outcome.ok) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Catalogue acquisition CLI failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
