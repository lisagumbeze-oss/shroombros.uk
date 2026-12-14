import dotenv from 'dotenv';
import { discoverLiveUkEuProducts } from './liveSources.ts';
import { isDatabaseConfigured } from '../db/client.ts';
import { runAcquisitionImportBatch } from '../server/repositories/acquisitionRepository.ts';

dotenv.config();

/**
 * Shroom Bros UK — Automated Live UK/EU Catalogue Discovery & Import CLI
 *
 * Usage:
 *   npm run catalogue:discover -- --dry-run
 *   npm run catalogue:discover -- [--publish]
 */
async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const publish = args.includes('--publish');

  const live = await discoverLiveUkEuProducts({
    includeWellcome: true,
    includePrintful: true,
    limitPerSource: 6,
  });

  if (!dryRun && !isDatabaseConfigured()) {
    console.error(
      JSON.stringify(
        {
          ok: false,
          error:
            'Database connectivity unavailable: DATABASE_URL is not configured. Discovery succeeded but PostgreSQL persistence was skipped.',
          discoveredCount: live.discoveredRecords.length,
          sourcesChecked: live.sourcesChecked,
          discoveryErrors: live.errors,
        },
        null,
        2
      )
    );
    process.exit(2);
  }

  const outcome = await runAcquisitionImportBatch({
    sourceName: 'Live UK/EU Accessible Catalogues (Wellcome Open API + Printful UK/EU)',
    sourceUrl: 'https://api.wellcomecollection.org/catalogue/v2/works',
    sourceType: 'LIVE_UK_EU_API_DISCOVERY',
    sourceRightsStatus: 'OPEN_ARCHIVE_AND_SUPPLIER_CATALOG',
    sourceFormat: 'JSON',
    sourceRowsCount: live.discoveredRecords.length,
    preMappingErrors: live.errors.map((e) => ({
      sourceReference: e.source,
      error: e.error,
    })),
    records: live.discoveredRecords,
    actor: null,
    dryRun,
    autoPublishEligibleMerch: publish,
  });

  console.log(
    JSON.stringify(
      {
        sourcesChecked: live.sourcesChecked,
        discoveryErrors: live.errors,
        batchOutcome: outcome,
      },
      null,
      2
    )
  );
  if (!outcome.ok) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Live catalogue discovery failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
