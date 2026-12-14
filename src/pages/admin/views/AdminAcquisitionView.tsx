import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  ClipboardList,
  CopyCheck,
  FileSpreadsheet,
  FolderTree,
  GitCompare,
  History,
  Image as ImageIcon,
  Layers,
  PackageSearch,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminPagination,
} from '../../../components/admin/AdminTableControls';
import { ConfirmDialog } from '../../../components/admin/ConfirmDialog';
import {
  formatGbp,
  formatUtcTimestamp,
  WorkflowStatusTag,
} from '../../../components/admin/StatusBadge';
import { useToast } from '../../../components/admin/ToastProvider';
import {
  discoverLiveUkEuProductsRequest,
  fetchAcquisitionBatches,
  fetchAcquisitionCategories,
  fetchAcquisitionDuplicates,
  fetchAcquisitionOverview,
  fetchAcquisitionProducts,
  fetchAcquisitionVariants,
  importSupplierFileRequest,
  inspectSupplierFileRequest,
  promoteAcquisitionProductRequest,
  resolveAcquisitionDuplicateRequest,
  runAcquisitionFixtureImportRequest,
  updateAcquisitionProductRequest,
  type AcquisitionCategoryHierarchyResponse,
  type AcquisitionCompletenessState,
  type AcquisitionImportBatchItem,
  type AcquisitionOverviewResponse,
  type AdminPrincipal,
  type LiveDiscoverResponse,
  type StagedCatalogueImageItem,
  type StagedCatalogueProductItem,
  type StagedDuplicateCandidateItem,
  type StagedVariantReviewRow,
  type SupplierFileImportResponse,
  type SupplierFileInspectResponse,
} from '../../../services/adminClient';

type AcquisitionTab =
  | 'overview'
  | 'upload'
  | 'products'
  | 'variants'
  | 'duplicates'
  | 'categories'
  | 'batches';

const TAB_ITEMS: Array<{
  key: AcquisitionTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'overview', label: 'Catalogue Overview', Icon: Layers },
  { key: 'upload', label: 'Supplier Upload & Mapping', Icon: FileSpreadsheet },
  { key: 'products', label: 'Product Review', Icon: PackageSearch },
  { key: 'variants', label: 'Variant Review', Icon: ClipboardList },
  { key: 'duplicates', label: 'Duplicate Review', Icon: GitCompare },
  { key: 'categories', label: 'Category Review', Icon: FolderTree },
  { key: 'batches', label: 'Import History', Icon: History },
];

function CompletenessStateTag({ state }: { state: AcquisitionCompletenessState }) {
  const styles: Record<AcquisitionCompletenessState, string> = {
    COMPLETE: 'border-forest/30 bg-forest/10 text-forest-deep',
    PARTIAL: 'border-ochre-dark/45 bg-ochre/20 text-charcoal',
    MISSING: 'border-red-800/30 bg-red-50 text-red-900',
    NOT_PROVIDED: 'border-charcoal/20 bg-cream-surface text-charcoal-muted',
    REQUIRES_VERIFICATION: 'border-ochre-dark/50 bg-ochre/25 text-charcoal',
  };

  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap ${
        styles[state] ?? styles.REQUIRES_VERIFICATION
      }`}
    >
      {state}
    </span>
  );
}

function ComplianceTag({ status, restricted }: { status: string; restricted: boolean }) {
  if (restricted || status === 'RESTRICTED_EXCLUDED_SCREENING') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-red-800/35 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-900 whitespace-nowrap">
        <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Restricted Excluded
      </span>
    );
  }
  if (status === 'NEEDS_LEGAL_EVIDENCE') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-ochre-dark/45 bg-ochre/20 px-2 py-0.5 text-xs font-medium text-charcoal whitespace-nowrap">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Needs Legal Evidence
      </span>
    );
  }
  if (status === 'CLEARED_LAWFUL_MERCHANDISE') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-forest/30 bg-forest/10 px-2 py-0.5 text-xs font-medium text-forest-deep whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Lawful Merchandise
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded border border-charcoal/20 bg-cream-surface px-2 py-0.5 text-xs font-medium text-charcoal whitespace-nowrap">
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function AdminAcquisitionView({
  principal,
  onNavigate,
}: {
  principal: AdminPrincipal;
  onNavigate?: (path: string) => void;
}) {
  const { notify } = useToast();
  const canManageCatalogue =
    principal.role === 'OWNER_ADMIN' || principal.role === 'CATALOGUE_MANAGER';
  const isOwnerAdmin = principal.role === 'OWNER_ADMIN';

  const [activeTab, setActiveTab] = useState<AcquisitionTab>('overview');

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Catalogue Review Center sections"
        className="flex flex-wrap gap-1.5 rounded-lg border border-charcoal/12 bg-paper p-2"
      >
        {TAB_ITEMS.map((tab) => {
          const isActive = tab.key === activeTab;
          const Icon = tab.Icon;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-forest text-cream'
                  : 'text-charcoal-muted hover:bg-cream-surface hover:text-charcoal'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <OverviewSubView
          canManageCatalogue={canManageCatalogue}
          isOwnerAdmin={isOwnerAdmin}
          onSwitchTab={setActiveTab}
          onNavigate={onNavigate}
          notify={notify}
        />
      )}
      {activeTab === 'upload' && (
        <SupplierUploadSubView
          canManageCatalogue={canManageCatalogue}
          isOwnerAdmin={isOwnerAdmin}
          onSwitchTab={setActiveTab}
          notify={notify}
        />
      )}
      {activeTab === 'products' && (
        <ProductReviewSubView
          canManageCatalogue={canManageCatalogue}
          isOwnerAdmin={isOwnerAdmin}
          notify={notify}
        />
      )}
      {activeTab === 'variants' && <VariantReviewSubView />}
      {activeTab === 'duplicates' && <DuplicateReviewSubView notify={notify} />}
      {activeTab === 'categories' && <CategoryReviewSubView />}
      {activeTab === 'batches' && <ImportHistorySubView />}
    </div>
  );
}

// ============================================================================
// 1. Catalogue Overview Sub-View
// ============================================================================

function OverviewSubView({
  canManageCatalogue,
  isOwnerAdmin,
  onSwitchTab,
  onNavigate,
  notify,
}: {
  canManageCatalogue: boolean;
  isOwnerAdmin: boolean;
  onSwitchTab: (tab: AcquisitionTab) => void;
  onNavigate?: (path: string) => void;
  notify: ReturnType<typeof useToast>['notify'];
}) {
  const [data, setData] = useState<AcquisitionOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [confirmFixtureImport, setConfirmFixtureImport] = useState(false);

  const [includeWellcome, setIncludeWellcome] = useState(true);
  const [includePrintful, setIncludePrintful] = useState(true);
  const [limitPerSource, setLimitPerSource] = useState(6);
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveResult, setLiveResult] = useState<LiveDiscoverResponse | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAcquisitionOverview();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load acquisition overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleLiveDiscover = async (dryRun: boolean, autoPublish: boolean) => {
    setLiveBusy(true);
    try {
      const res = await discoverLiveUkEuProductsRequest({
        includeWellcome,
        includePrintful,
        limitPerSource,
        dryRun,
        autoPublish,
      });
      setLiveResult(res);
      const publishedCount = res.publishedCount ?? 0;
      notify({
        tone: res.ok ? 'success' : 'error',
        title: dryRun
          ? `Live discovery previewed (${res.recordsDiscovered} found)`
          : autoPublish
            ? `Imported & published ${publishedCount} product(s)`
            : `Staged ${res.recordsCreated + res.recordsUpdated} live UK/EU item(s)`,
        detail: `Batch ${res.batchCode} · Discovered ${res.recordsDiscovered}, Created ${res.recordsCreated}, Updated ${res.recordsUpdated}, Published ${publishedCount}.`,
      });
      if (!dryRun) {
        await load();
      }
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Live discovery failed',
        detail: err instanceof Error ? err.message : 'Unable to reach UK/EU discovery endpoint.',
      });
    } finally {
      setLiveBusy(false);
    }
  };

  const handleFixtureRun = async (dryRun: boolean) => {
    setImportBusy(true);
    try {
      const outcome = await runAcquisitionFixtureImportRequest({ dryRun });
      notify({
        tone: 'success',
        title: dryRun
          ? `Dry-run validation passed (${outcome.batchCode})`
          : `Fixture batch staged (${outcome.batchCode})`,
        detail: `Discovered ${outcome.recordsDiscovered}, created ${outcome.recordsCreated}, updated ${outcome.recordsUpdated}, skipped ${outcome.recordsSkipped}, restricted ${outcome.recordsRestrictedExcluded}, duplicates ${outcome.duplicateCandidatesCreated}.`,
      });
      setConfirmFixtureImport(false);
      await load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Fixture batch request failed',
        detail: err instanceof Error ? err.message : 'Failed to execute acquisition batch.',
      });
    } finally {
      setImportBusy(false);
    }
  };

  if (loading && !data) {
    return <AdminLoadingState label="Loading Phase 4 acquisition metrics..." />;
  }
  if (error && !data) {
    return <AdminErrorState message={error} onRetry={load} />;
  }
  if (!data) return null;

  const s = data.summary;
  const kpis: Array<{
    label: string;
    value: number;
    note: string;
    tab: AcquisitionTab;
  }> = [
    {
      label: 'Eligible Discovered',
      value: s.totalEligibleDiscovered,
      note: `${s.totalBatches} import batch(es)`,
      tab: 'batches',
    },
    {
      label: 'Staged Records',
      value: s.importedProducts,
      note: `${s.restrictedExcludedCount} restricted screening exclusions`,
      tab: 'products',
    },
    {
      label: 'Parent Products',
      value: s.parentProducts,
      note: `${s.promotedProducts} promoted to compliance queue`,
      tab: 'products',
    },
    {
      label: 'Variant SKUs',
      value: s.variantsCount,
      note: 'Parent-child option records',
      tab: 'variants',
    },
    {
      label: 'Categories & Subcats',
      value: s.categoriesCount + s.subcategoriesCount,
      note: `${s.categoriesCount} top-level · ${s.subcategoriesCount} subcategories`,
      tab: 'categories',
    },
    {
      label: 'Missing / Partial Info',
      value: s.missingInformationCount,
      note: 'Requires enrichment or verification',
      tab: 'products',
    },
    {
      label: 'Open Duplicate Pairs',
      value: s.duplicateCandidatesCount,
      note: 'Preserved side-by-side for decision',
      tab: 'duplicates',
    },
    {
      label: 'Compliance Queue',
      value: s.complianceReviewQueueCount,
      note: 'Awaiting human legal clearance',
      tab: 'products',
    },
    {
      label: 'Image Rights Queue',
      value: s.rightsReviewQueueCount,
      note: 'Missing or unverified licence evidence',
      tab: 'products',
    },
    {
      label: 'Pricing Review Queue',
      value: s.pricingReviewQueueCount,
      note: 'Missing GBP or unverified conversion',
      tab: 'products',
    },
    {
      label: 'Promotion Ready',
      value: s.publicationReadyCount,
      note: 'Complete, cleared & rights-verified',
      tab: 'products',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4">
        <div>
          <p className="text-xs font-semibold text-charcoal">
            Phase 4 Staging Isolation Guarantee
          </p>
          <p className="mt-0.5 text-xs text-charcoal-muted">
            All acquired records enter <code className="font-mono">PENDING_REVIEW</code> with{' '}
            <code className="font-mono">publication_blocked = true</code>. Public storefront routes
            never read staging tables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-charcoal/20 bg-cream px-3 text-xs font-medium text-charcoal hover:bg-cream-surface disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>

          {canManageCatalogue && (
            <>
              <button
                type="button"
                disabled={importBusy}
                onClick={() => void handleFixtureRun(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-forest/35 bg-cream px-3 text-xs font-medium text-forest-deep hover:bg-cream-surface disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Dry-Run Fixtures
              </button>
              <button
                type="button"
                disabled={importBusy}
                onClick={() => setConfirmFixtureImport(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-forest px-3.5 text-xs font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Stage Non-Prod Fixtures
              </button>
            </>
          )}
        </div>
      </div>

      {canManageCatalogue && (
        <section className="rounded-lg border border-forest/25 bg-paper p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-charcoal/12 pb-3.5">
            <div>
              <h2 className="font-display text-lg font-semibold text-charcoal">
                Automated Live UK &amp; EU Catalogue Discovery
              </h2>
              <p className="mt-0.5 text-xs text-charcoal-muted">
                Automatically fetch eligible mushroom &amp; botanical merchandise and archival prints
                from open UK/EU sources without needing supplier CSV files. Controlled substances and
                unverified ingestibles are automatically excluded or held.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="live-limit" className="font-semibold text-charcoal">
                Per source:
              </label>
              <select
                id="live-limit"
                value={limitPerSource}
                onChange={(e) => setLimitPerSource(Number(e.target.value))}
                className="min-h-[34px] rounded border border-charcoal/20 bg-cream px-2 text-xs font-mono text-charcoal"
              >
                <option value={4}>4 items</option>
                <option value={6}>6 items</option>
                <option value={10}>10 items</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-charcoal">
                <input
                  type="checkbox"
                  checked={includeWellcome}
                  onChange={(e) => setIncludeWellcome(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
                Wellcome Collection UK (Open Botanical Mycology Prints)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-charcoal">
                <input
                  type="checkbox"
                  checked={includePrintful}
                  onChange={(e) => setIncludePrintful(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
                Printful Public UK/EU Catalog (Apparel, Totes, Homeware)
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={liveBusy || (!includeWellcome && !includePrintful)}
                onClick={() => void handleLiveDiscover(true, false)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-forest/35 bg-cream px-3.5 text-xs font-medium text-forest-deep hover:bg-cream-surface disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {liveBusy ? 'Discovering...' : 'Preview Live UK/EU Sources'}
              </button>

              {isOwnerAdmin ? (
                <button
                  type="button"
                  disabled={liveBusy || (!includeWellcome && !includePrintful)}
                  onClick={() => void handleLiveDiscover(false, true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-forest px-4 text-xs font-medium text-cream hover:bg-forest-deep disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {liveBusy ? 'Importing...' : 'Import & Publish Eligible Merchandise'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={liveBusy || (!includeWellcome && !includePrintful)}
                  onClick={() => void handleLiveDiscover(false, false)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-forest px-4 text-xs font-medium text-cream hover:bg-forest-deep disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {liveBusy ? 'Importing...' : 'Import Eligible to Staging'}
                </button>
              )}
            </div>
          </div>

          {liveResult && (
            <div className="space-y-3 rounded-md border border-charcoal/12 bg-cream p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-charcoal">
                  {liveResult.dryRun ? 'Live Discovery Preview' : 'Live Import Batch'} ·{' '}
                  <span className="font-mono">{liveResult.batchCode}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {!liveResult.dryRun && onNavigate && (
                    <>
                      <button
                        type="button"
                        onClick={() => onNavigate('/admin/products')}
                        className="rounded border border-charcoal/20 bg-paper px-2.5 py-1 font-medium text-charcoal hover:bg-cream-surface"
                      >
                        Manage in Products
                      </button>
                      {(liveResult.publishedCount ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => onNavigate('/shop')}
                          className="rounded bg-forest px-2.5 py-1 font-medium text-cream hover:bg-forest-deep"
                        >
                          View on Storefront
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-4 font-mono text-charcoal">
                <span>Discovered: {liveResult.recordsDiscovered}</span>
                <span>Created: {liveResult.recordsCreated}</span>
                <span>Updated: {liveResult.recordsUpdated}</span>
                <span>Published Live: {liveResult.publishedCount ?? 0}</span>
              </div>

              {liveResult.previewRecords.length > 0 && (
                <div className="overflow-x-auto rounded border border-charcoal/12 bg-paper">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-[11px] font-semibold text-charcoal-muted uppercase">
                        <th className="px-3 py-2">Product</th>
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2">Variants</th>
                        <th className="px-3 py-2">GBP Status</th>
                        <th className="px-3 py-2">Compliance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-charcoal/10">
                      {liveResult.previewRecords.map((rec) => (
                        <tr key={rec.originalSourceRef}>
                          <td className="px-3 py-2 font-medium text-charcoal">{rec.productName}</td>
                          <td className="px-3 py-2 text-charcoal-muted">{rec.primaryCategory}</td>
                          <td className="px-3 py-2 font-mono">{rec.variantCount}</td>
                          <td className="px-3 py-2 font-mono">
                            {rec.proposedGbpPrice !== null
                              ? formatGbp(rec.proposedGbpPrice)
                              : 'Price on Enquiry'}
                          </td>
                          <td className="px-3 py-2">
                            <ComplianceTag
                              status={rec.complianceStatus}
                              restricted={rec.complianceStatus === 'RESTRICTED_EXCLUDED_SCREENING'}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <section aria-label="Acquisition KPI summary">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onSwitchTab(kpi.tab)}
              className="group flex flex-col justify-between rounded-lg border border-charcoal/12 bg-paper p-4 text-left transition-colors hover:border-forest/45 hover:bg-cream/60"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-wide text-charcoal-muted uppercase">
                  {kpi.label}
                </span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-charcoal-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-forest"
                  aria-hidden="true"
                />
              </div>
              <span className="mt-2 font-mono text-2xl font-semibold text-charcoal tabular-nums">
                {kpi.value}
              </span>
              <span className="mt-1.5 text-xs text-charcoal-muted">{kpi.note}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
        <div className="border-b border-charcoal/12 px-5 py-3.5">
          <h2 className="font-display text-lg font-semibold text-charcoal">
            Source Inspection &amp; Legal Screening Ledger
          </h2>
          <p className="mt-0.5 text-xs text-charcoal-muted">
            Explicit audit record of inspected domains, access methods, and UK compliance exclusion outcomes.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                <th className="px-4 py-3">Source / Domain</th>
                <th className="px-4 py-3">Authorisation</th>
                <th className="px-4 py-3">Eligible Count</th>
                <th className="px-4 py-3">Inspection Outcome &amp; Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {data.sourceInspectionLedger.map((entry) => (
                <tr key={entry.url} className="hover:bg-cream/50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-charcoal">{entry.sourceName}</p>
                    <p className="font-mono text-xs text-charcoal-muted">{entry.url}</p>
                  </td>
                  <td className="px-4 py-3">
                    {!entry.authorisedForAcquisition ? (
                      <span className="inline-flex items-center gap-1 rounded border border-red-800/35 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-900">
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        Excluded / Unauthorised
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded border border-forest/30 bg-forest/10 px-2 py-0.5 text-xs font-medium text-forest-deep">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Authorised (Staging)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-charcoal tabular-nums">
                    {entry.eligibleProductCount}
                  </td>
                  <td className="max-w-md px-4 py-3 text-xs leading-relaxed text-charcoal-muted">
                    <p className="text-charcoal">{entry.inspectionOutcome}</p>
                    <p className="mt-1">{entry.reason}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        isOpen={confirmFixtureImport}
        title="Stage Non-Production Test Fixtures"
        description="This imports the controlled non-production Phase 4 verification fixtures into staging tables only (PENDING_REVIEW, publication_blocked=true). Never run against production catalogues."
        confirmLabel="Stage Test Fixtures"
        busy={importBusy}
        onCancel={() => setConfirmFixtureImport(false)}
        onConfirm={() => void handleFixtureRun(false)}
      />
    </div>
  );
}

// ============================================================================
// 2. Product Review Sub-View (Master-Detail Workbench)
// ============================================================================

function ProductReviewSubView({
  canManageCatalogue,
  isOwnerAdmin,
  notify,
}: {
  canManageCatalogue: boolean;
  isOwnerAdmin: boolean;
  notify: ReturnType<typeof useToast>['notify'];
}) {
  const [items, setItems] = useState<StagedCatalogueProductItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [completenessFilter, setCompletenessFilter] = useState('ALL');
  const [complianceFilter, setComplianceFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAcquisitionProducts({
        q: query,
        completeness: completenessFilter,
        complianceStatus: complianceFilter,
        page,
        limit: 12,
      });
      setItems(res.items);
      setTotal(res.total);
      setSelectedId((prev) =>
        prev && res.items.some((item) => item.id === prev) ? prev : (res.items[0]?.id ?? null)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staged acquisition products.');
    } finally {
      setLoading(false);
    }
  }, [query, completenessFilter, complianceFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = items.find((i) => i.id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-charcoal/12 bg-paper p-4">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search staged name, SKU, supplier..."
            aria-label="Search staged products"
            className="min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream pr-3 pl-9 text-sm text-charcoal placeholder:text-charcoal-muted"
          />
        </div>

        <select
          aria-label="Filter by completeness status"
          value={completenessFilter}
          onChange={(e) => {
            setCompletenessFilter(e.target.value);
            setPage(1);
          }}
          className="min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
        >
          <option value="ALL">All Completeness States</option>
          <option value="COMPLETE">COMPLETE</option>
          <option value="PARTIAL">PARTIAL</option>
          <option value="MISSING">MISSING</option>
          <option value="REQUIRES_VERIFICATION">REQUIRES VERIFICATION</option>
          <option value="NOT_PROVIDED">NOT PROVIDED</option>
        </select>

        <select
          aria-label="Filter by compliance screening"
          value={complianceFilter}
          onChange={(e) => {
            setComplianceFilter(e.target.value);
            setPage(1);
          }}
          className="min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
        >
          <option value="ALL">All Compliance Outcomes</option>
          <option value="CLEARED_LAWFUL_MERCHANDISE">Lawful Merchandise</option>
          <option value="PENDING_REVIEW">Pending Review</option>
          <option value="NEEDS_LEGAL_EVIDENCE">Needs Legal Evidence</option>
          <option value="RESTRICTED_EXCLUDED_SCREENING">Restricted Excluded</option>
        </select>
      </div>

      {loading && items.length === 0 ? (
        <AdminLoadingState label="Loading normalised staging records..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No staged acquisition products found"
          description="Import an authorised supplier feed via CLI/API or stage non-production fixtures from Catalogue Overview."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper lg:col-span-5">
            <div className="divide-y divide-charcoal/10">
              {items.map((item) => {
                const isSelected = item.id === selected?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`block w-full px-4 py-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-l-4 border-l-forest bg-cream'
                        : 'hover:bg-cream/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-charcoal">{item.productName}</p>
                      <CompletenessStateTag state={item.completenessStatus} />
                    </div>
                    <p className="mt-1 font-mono text-xs text-charcoal-muted">
                      {item.proposedSku} · {item.primaryCategory}
                      {item.subcategory ? ` / ${item.subcategory}` : ''}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <ComplianceTag
                        status={item.complianceStatus}
                        restricted={item.isRestrictedExcluded}
                      />
                      <span className="font-mono text-xs text-charcoal tabular-nums">
                        {item.proposedGbpPrice !== null
                          ? formatGbp(item.proposedGbpPrice)
                          : 'GBP MISSING'}
                      </span>
                      {item.promotedProductId && (
                        <span className="font-mono text-[11px] font-semibold text-forest">
                          Promoted
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            <AdminPagination page={page} limit={12} total={total} onPageChange={setPage} />
          </div>

          <div className="lg:col-span-7">
            {selected && (
              <StagedProductInspector
                key={selected.id}
                product={selected}
                canManageCatalogue={canManageCatalogue}
                isOwnerAdmin={isOwnerAdmin}
                onRefresh={load}
                notify={notify}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StagedProductInspector({
  product,
  canManageCatalogue,
  isOwnerAdmin,
  onRefresh,
  notify,
}: {
  product: StagedCatalogueProductItem;
  canManageCatalogue: boolean;
  isOwnerAdmin: boolean;
  onRefresh: () => Promise<void>;
  notify: ReturnType<typeof useToast>['notify'];
}) {
  const [editing, setEditing] = useState(false);
  const [storefrontDesc, setStorefrontDesc] = useState(product.storefrontDescription);
  const [shortDesc, setShortDesc] = useState(product.shortDescription);
  const [gbpPrice, setGbpPrice] = useState(
    product.proposedGbpPrice !== null ? String(product.proposedGbpPrice) : ''
  );
  const [supplierName, setSupplierName] = useState(product.supplierName);
  const [supportingDocs, setSupportingDocs] = useState(product.supportingDocumentation);
  const [sourceStatus, setSourceStatus] = useState(product.sourceVerificationStatus);
  const [seoTitle, setSeoTitle] = useState(product.seoTitle);
  const [metaDesc, setMetaDesc] = useState(product.metaDescription);
  const [imageRightsDraft, setImageRightsDraft] = useState<
    Record<
      string,
      { usageRightsStatus: StagedCatalogueImageItem['usageRightsStatus']; rightsEvidence: string }
    >
  >(() =>
    Object.fromEntries(
      product.images.map((img) => [
        img.id,
        { usageRightsStatus: img.usageRightsStatus, rightsEvidence: img.rightsEvidence },
      ])
    )
  );
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 5) {
      notify({
        tone: 'error',
        title: 'Audit reason required',
        detail: 'Enter a change reason (at least 5 characters).',
      });
      return;
    }

    setBusy(true);
    try {
      await updateAcquisitionProductRequest(product.id, {
        storefrontDescription: storefrontDesc,
        shortDescription: shortDesc,
        proposedGbpPrice: gbpPrice.trim() === '' ? null : Number(gbpPrice),
        supplierName,
        supportingDocumentation: supportingDocs,
        sourceVerificationStatus: sourceStatus,
        seoTitle,
        metaDescription: metaDesc,
        imageRightsUpdates: Object.entries(imageRightsDraft).map(([imageId, val]) => ({
          imageId,
          usageRightsStatus: val.usageRightsStatus,
          rightsEvidence: val.rightsEvidence,
        })),
        reason: reason.trim(),
      });
      notify({
        tone: 'success',
        title: 'Staging metadata saved',
        detail: `Completeness score re-evaluated for ${product.proposedSku}.`,
      });
      setEditing(false);
      setReason('');
      await onRefresh();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Save failed',
        detail: err instanceof Error ? err.message : 'Could not update staged record.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePromote = async (publishImmediately = false) => {
    setBusy(true);
    try {
      const res = await promoteAcquisitionProductRequest(product.id, publishImmediately);
      notify({
        tone: 'success',
        title: publishImmediately
          ? 'Promoted & Published Live'
          : 'Promoted to Compliance Review Queue',
        detail: publishImmediately
          ? `Product ${res.productId} is now live on the storefront.`
          : `Product ${res.productId} created in PENDING_REVIEW.`,
      });
      await onRefresh();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Promotion blocked',
        detail: err instanceof Error ? err.message : 'Unable to promote staged product.',
      });
    } finally {
      setBusy(false);
    }
  };

  const dimensions = product.completenessReport?.dimensions ?? {};

  return (
    <div className="space-y-4 rounded-lg border border-charcoal/12 bg-paper p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-charcoal/12 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <WorkflowStatusTag state={product.workflowState} />
            <CompletenessStateTag state={product.completenessStatus} />
            <ComplianceTag
              status={product.complianceStatus}
              restricted={product.isRestrictedExcluded}
            />
          </div>
          <h2 className="mt-2 font-display text-2xl font-semibold text-charcoal">
            {product.productName}
          </h2>
          <p className="mt-0.5 font-mono text-xs text-charcoal-muted">
            {product.stagingCode} · SKU {product.proposedSku} · Brand: {product.brand || 'Unassigned'}
          </p>
        </div>

        {canManageCatalogue && !product.isRestrictedExcluded && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setEditing((prev) => !prev)}
              className="min-h-[38px] rounded-md border border-charcoal/20 bg-cream px-3 text-xs font-medium text-charcoal hover:bg-cream-surface"
            >
              {editing ? 'Cancel Edit' : 'Enrich / Edit'}
            </button>
            {!product.promotedProductId && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePromote(false)}
                  title="Promote to Compliance Review Queue (PENDING_REVIEW)"
                  className="min-h-[38px] rounded-md border border-forest/35 bg-cream px-3.5 text-xs font-medium text-forest-deep hover:bg-cream-surface disabled:opacity-50"
                >
                  Promote to Review Queue
                </button>
                {isOwnerAdmin &&
                  !product.isFixture &&
                  product.complianceStatus === 'CLEARED_LAWFUL_MERCHANDISE' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handlePromote(true)}
                      className="min-h-[38px] rounded-md bg-forest px-3.5 text-xs font-medium text-cream hover:bg-forest-deep disabled:opacity-50"
                    >
                      Publish Directly
                    </button>
                  )}
              </>
            )}
          </div>
        )}
      </div>

      {product.isRestrictedExcluded && (
        <div className="rounded-md border border-red-800/35 bg-red-50 p-3.5 text-xs text-red-950">
          <p className="font-semibold">Controlled-Substance Intake Screening Exclusion</p>
          <p className="mt-1 leading-relaxed">{product.complianceScreeningNotes}</p>
        </div>
      )}

      {!product.isRestrictedExcluded && product.complianceStatus === 'NEEDS_LEGAL_EVIDENCE' && (
        <div className="rounded-md border border-ochre-dark/45 bg-ochre/15 p-3.5 text-xs text-charcoal">
          <p className="font-semibold">UK Regulatory Evidence Required Before Clearance</p>
          <p className="mt-1 leading-relaxed">{product.complianceScreeningNotes}</p>
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4 rounded-md border border-charcoal/15 bg-cream p-4 text-xs">
          <p className="font-semibold text-charcoal">
            Enrich Normalised Staging Record (Remains in PENDING_REVIEW)
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-charcoal" htmlFor="acq-gbp">
                Verified GBP Retail Price (£)
              </label>
              <input
                id="acq-gbp"
                type="number"
                step="0.01"
                min="0.01"
                value={gbpPrice}
                onChange={(e) => setGbpPrice(e.target.value)}
                placeholder="Leave blank if unverified"
                className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-3 py-2 font-mono text-sm text-charcoal"
              />
            </div>

            <div>
              <label className="block font-semibold text-charcoal" htmlFor="acq-sup-status">
                Source Verification Status
              </label>
              <select
                id="acq-sup-status"
                value={sourceStatus}
                onChange={(e) =>
                  setSourceStatus(e.target.value as StagedCatalogueProductItem['sourceVerificationStatus'])
                }
                className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-3 py-2 text-sm text-charcoal"
              >
                <option value="VERIFIED">VERIFIED</option>
                <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
                <option value="UNVERIFIED">UNVERIFIED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-charcoal" htmlFor="acq-supplier">
                Supplier Name
              </label>
              <input
                id="acq-supplier"
                type="text"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-3 py-2 text-sm text-charcoal"
              />
            </div>
            <div>
              <label className="block font-semibold text-charcoal" htmlFor="acq-docs">
                Supporting Documentation / Legal Dossier Ref
              </label>
              <input
                id="acq-docs"
                type="text"
                value={supportingDocs}
                onChange={(e) => setSupportingDocs(e.target.value)}
                className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-3 py-2 text-sm text-charcoal"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-charcoal" htmlFor="acq-short">
              Short Summary
            </label>
            <input
              id="acq-short"
              type="text"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div>
            <label className="block font-semibold text-charcoal" htmlFor="acq-storefront-desc">
              Newly Authored Storefront Description (Distinct from Source Copy)
            </label>
            <textarea
              id="acq-storefront-desc"
              rows={3}
              value={storefrontDesc}
              onChange={(e) => setStorefrontDesc(e.target.value)}
              className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-charcoal" htmlFor="acq-seo-title">
                SEO Title
              </label>
              <input
                id="acq-seo-title"
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-3 py-2 text-sm text-charcoal"
              />
            </div>
            <div>
              <label className="block font-semibold text-charcoal" htmlFor="acq-seo-desc">
                Meta Description
              </label>
              <input
                id="acq-seo-desc"
                type="text"
                value={metaDesc}
                onChange={(e) => setMetaDesc(e.target.value)}
                className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-3 py-2 text-sm text-charcoal"
              />
            </div>
          </div>

          {product.images.length > 0 && (
            <div className="space-y-2 border-t border-charcoal/12 pt-3">
              <p className="font-semibold text-charcoal">Image Usage Rights Verification</p>
              {product.images.map((img) => {
                const draft = imageRightsDraft[img.id] ?? {
                  usageRightsStatus: img.usageRightsStatus,
                  rightsEvidence: img.rightsEvidence,
                };
                return (
                  <div
                    key={img.id}
                    className="grid grid-cols-1 gap-2 rounded border border-charcoal/12 bg-paper p-2.5 sm:grid-cols-3"
                  >
                    <span className="truncate font-mono text-[11px] text-charcoal">
                      {img.imageRole}: {img.imageReference}
                    </span>
                    <select
                      aria-label={`Rights status for ${img.imageReference}`}
                      value={draft.usageRightsStatus}
                      onChange={(e) =>
                        setImageRightsDraft((prev) => ({
                          ...prev,
                          [img.id]: {
                            ...draft,
                            usageRightsStatus: e.target
                              .value as StagedCatalogueImageItem['usageRightsStatus'],
                          },
                        }))
                      }
                      className="rounded border border-charcoal/20 bg-cream px-2 py-1 text-xs text-charcoal"
                    >
                      <option value="OWNER_CREATED">OWNER_CREATED</option>
                      <option value="LICENSED">LICENSED</option>
                      <option value="SUPPLIER_AUTHORISED">SUPPLIER_AUTHORISED</option>
                      <option value="REQUIRES_VERIFICATION">REQUIRES_VERIFICATION</option>
                      <option value="PROHIBITED_UNLICENSED">PROHIBITED_UNLICENSED</option>
                    </select>
                    <input
                      type="text"
                      value={draft.rightsEvidence}
                      onChange={(e) =>
                        setImageRightsDraft((prev) => ({
                          ...prev,
                          [img.id]: { ...draft, rightsEvidence: e.target.value },
                        }))
                      }
                      placeholder="Licence / invoice / creative ref"
                      className="rounded border border-charcoal/20 bg-cream px-2 py-1 text-xs text-charcoal"
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <label className="block font-semibold text-charcoal" htmlFor="acq-reason">
              Audit Reason *
            </label>
            <input
              id="acq-reason"
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Verified UK supplier GBP price and photographic licence invoice."
              className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-[38px] rounded-md border border-charcoal/20 bg-paper px-3.5 text-xs font-medium text-charcoal"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[38px] rounded-md bg-forest px-4 text-xs font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Staging Edits'}
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 rounded-md border border-charcoal/12 bg-cream p-3.5 text-xs sm:grid-cols-2">
            <div>
              <span className="font-semibold text-charcoal-muted uppercase">Classification</span>
              <p className="mt-1 font-medium text-charcoal">
                {product.primaryCategory}
                {product.subcategory ? ` → ${product.subcategory}` : ''}
              </p>
              <p className="mt-0.5 text-charcoal-muted">
                Tags: {product.tags.length > 0 ? product.tags.join(', ') : 'None'}
              </p>
            </div>
            <div>
              <span className="font-semibold text-charcoal-muted uppercase">Pricing &amp; Source</span>
              <p className="mt-1 font-mono font-semibold text-charcoal tabular-nums">
                Proposed GBP:{' '}
                {product.proposedGbpPrice !== null
                  ? formatGbp(product.proposedGbpPrice)
                  : 'MISSING'}{' '}
                ({product.priceStatus})
              </p>
              {product.sourcePrice !== null && (
                <p className="mt-0.5 font-mono text-charcoal-muted tabular-nums">
                  Source Feed: {product.sourceCurrency} {product.sourcePrice.toFixed(2)}
                </p>
              )}
            </div>
            <div>
              <span className="font-semibold text-charcoal-muted uppercase">Supplier Verification</span>
              <p className="mt-1 font-medium text-charcoal">
                {product.supplierName || 'NOT PROVIDED'} ({product.sourceVerificationStatus})
              </p>
              <p className="mt-0.5 text-charcoal-muted">
                Docs: {product.supportingDocumentation || 'Missing documentation'}
              </p>
            </div>
            <div>
              <span className="font-semibold text-charcoal-muted uppercase">Source Reference</span>
              <p className="mt-1 font-mono break-all text-charcoal">{product.originalSourceRef}</p>
              <p className="mt-0.5 text-charcoal-muted">Feed: {product.sourceName}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-md border border-charcoal/12 bg-cream/60 p-3.5 text-xs">
              <p className="font-semibold tracking-wide text-charcoal-muted uppercase">
                Authorised Source Info (Original Reference)
              </p>
              <p className="mt-1.5 leading-relaxed text-charcoal">
                {product.authorisedSourceDescription || 'Not provided / stripped on exclusion.'}
              </p>
              {product.originalFactualInfo && (
                <p className="mt-1.5 text-charcoal-muted">Fact sheet: {product.originalFactualInfo}</p>
              )}
            </div>

            <div className="rounded-md border border-charcoal/12 bg-cream/60 p-3.5 text-xs">
              <p className="font-semibold tracking-wide text-charcoal-muted uppercase">
                Storefront Copy (UK Retail Draft)
              </p>
              <p className="mt-1.5 leading-relaxed text-charcoal">
                {product.storefrontDescription || 'Not yet authored.'}
              </p>
              {product.ingredientsAndComposition && (
                <p className="mt-1.5 text-charcoal-muted">
                  <strong>Composition:</strong> {product.ingredientsAndComposition}
                </p>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
              10-Dimension Completeness Assessment
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.entries(dimensions).map(([dimKey, dimVal]) => {
                const stateVal = typeof dimVal === 'string' ? dimVal : dimVal.state;
                const detailVal = typeof dimVal === 'string' ? undefined : dimVal.detail;
                return (
                  <div
                    key={dimKey}
                    className="flex items-start justify-between gap-2 rounded border border-charcoal/12 bg-cream px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-charcoal capitalize">{dimKey}</p>
                      {detailVal && (
                        <p className="truncate text-[11px] text-charcoal-muted" title={detailVal}>
                          {detailVal}
                        </p>
                      )}
                    </div>
                    <CompletenessStateTag state={stateVal} />
                  </div>
                );
              })}
            </div>
          </div>

          {product.images.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Images &amp; Usage Rights ({product.images.length})
              </h3>
              <div className="mt-2 space-y-2">
                {product.images.map((img) => (
                  <div
                    key={img.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded border border-charcoal/12 bg-cream p-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {img.imageUrl ? (
                        <img
                          src={img.imageUrl}
                          alt={img.altText || product.productName}
                          className="h-10 w-10 shrink-0 rounded border border-charcoal/15 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-charcoal/15 bg-paper">
                          <ImageIcon className="h-4 w-4 text-charcoal-muted" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-mono text-charcoal">
                          {img.imageRole} · {img.imageReference}
                        </p>
                        <p className="truncate text-[11px] text-charcoal-muted">
                          {img.rightsEvidence || 'No licence evidence recorded'}
                        </p>
                      </div>
                    </div>
                    <span className="rounded border border-charcoal/20 bg-paper px-2 py-0.5 font-mono text-[11px] text-charcoal">
                      {img.usageRightsStatus}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {product.variants.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Child Variants ({product.variants.length})
              </h3>
              <div className="mt-2 overflow-x-auto rounded border border-charcoal/12">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-[11px] font-semibold text-charcoal-muted uppercase">
                      <th className="px-3 py-2">Variant</th>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Price</th>
                      <th className="px-3 py-2">Inventory</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-charcoal/10">
                    {product.variants.map((v) => (
                      <tr key={v.id}>
                        <td className="px-3 py-2 font-medium text-charcoal">{v.variantName}</td>
                        <td className="px-3 py-2 font-mono text-charcoal-muted">{v.sku}</td>
                        <td className="px-3 py-2 font-mono text-charcoal tabular-nums">
                          {v.priceGbp !== null ? formatGbp(v.priceGbp) : 'MISSING'}
                        </td>
                        <td className="px-3 py-2 font-mono text-charcoal-muted tabular-nums">
                          {v.inventoryQuantity !== null
                            ? `${v.inventoryQuantity} (${v.stockStatus})`
                            : v.stockStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {product.rawSourceMetadata &&
            Object.keys(product.rawSourceMetadata).filter(
              (k) =>
                k !== 'sourceRowNumber' &&
                k !== 'sourceFormat' &&
                k !== 'redactedRestrictedSource'
            ).length > 0 && (
              <div>
                <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  Preserved Unmapped Source Attributes
                </h3>
                <div className="mt-2 grid grid-cols-1 gap-2 rounded border border-charcoal/12 bg-cream p-3 text-xs sm:grid-cols-2">
                  {Object.entries(product.rawSourceMetadata)
                    .filter(
                      ([k]) =>
                        k !== 'sourceRowNumber' &&
                        k !== 'sourceFormat' &&
                        k !== 'redactedRestrictedSource'
                    )
                    .map(([key, val]) => (
                      <div key={key} className="min-w-0">
                        <span className="font-mono text-[11px] font-semibold text-charcoal-muted">
                          {key}:
                        </span>{' '}
                        <span className="break-words text-charcoal">
                          {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}

          {product.changeHistory.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Staging Change History
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs">
                {product.changeHistory.map((h, idx) => (
                  <li
                    key={`${h.timestamp}-${idx}`}
                    className="rounded border border-charcoal/10 bg-cream px-3 py-2"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-mono font-semibold text-charcoal">{h.action}</span>
                      <span className="font-mono text-[11px] text-charcoal-muted">
                        {formatUtcTimestamp(h.timestamp)} · {h.actorEmail}
                      </span>
                    </div>
                    <p className="mt-0.5 text-charcoal-muted">{h.summary}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ============================================================================
// 1B. Supplier Upload & Column Mapping Workbench (Phase 4.1)
// ============================================================================

const MAPPING_FIELD_OPTIONS: Array<{ field: string; label: string; required?: boolean }> = [
  { field: 'productName', label: 'Product Name', required: true },
  { field: 'proposedSku', label: 'Parent / Product SKU', required: true },
  { field: 'originalSourceRef', label: 'Original Source Ref / ID', required: true },
  { field: 'primaryCategory', label: 'Primary Category', required: true },
  { field: 'subcategory', label: 'Subcategory' },
  { field: 'parentProductRef', label: 'Parent Group Ref (for Multi-Row Variants)' },
  { field: 'brand', label: 'Brand' },
  { field: 'productType', label: 'Product Type' },
  { field: 'proposedSlug', label: 'Proposed Slug' },
  { field: 'supplierProductRef', label: 'Supplier Product Ref' },
  { field: 'authorisedSourceDescription', label: 'Authorised Source Description' },
  { field: 'shortDescription', label: 'Short Summary' },
  { field: 'ingredientsAndComposition', label: 'Ingredients / Materials Composition' },
  { field: 'sourcePrice', label: 'Source Unit Price' },
  { field: 'sourceCurrency', label: 'Source Currency (e.g. GBP, EUR)' },
  { field: 'proposedGbpPrice', label: 'Verified UK GBP Price' },
  { field: 'variantName', label: 'Variant Name / Label' },
  { field: 'variantSku', label: 'Variant SKU' },
  { field: 'variantOptionName', label: 'Variant Option Name' },
  { field: 'variantOptionValue', label: 'Variant Option Value' },
  { field: 'variantPriceGbp', label: 'Variant GBP Price' },
  { field: 'variantStockQty', label: 'Variant Inventory Quantity' },
  { field: 'variantWeightGrams', label: 'Variant Weight (g)' },
  { field: 'variantDimensions', label: 'Variant Dimensions' },
  { field: 'imageUrl', label: 'Image URL' },
  { field: 'imageReference', label: 'Image Reference' },
  { field: 'usageRightsStatus', label: 'Image Rights Status' },
  { field: 'rightsEvidence', label: 'Image Rights Evidence' },
  { field: 'supplierName', label: 'Supplier Name' },
  { field: 'supplierWebsite', label: 'Supplier Website' },
  { field: 'supportingDocumentation', label: 'Supporting Legal Documentation Ref' },
  { field: 'legalEligibilityDossierRef', label: 'UK Legal Eligibility Dossier Ref' },
  { field: 'seoTitle', label: 'SEO Title' },
  { field: 'metaDescription', label: 'Meta Description' },
];

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function SupplierUploadSubView({
  canManageCatalogue,
  isOwnerAdmin,
  onSwitchTab,
  notify,
}: {
  canManageCatalogue: boolean;
  isOwnerAdmin: boolean;
  onSwitchTab: (tab: AcquisitionTab) => void;
  notify: ReturnType<typeof useToast>['notify'];
}) {
  const [fileName, setFileName] = useState('');
  const [fileBase64, setFileBase64] = useState('');
  const [inspected, setInspected] = useState<SupplierFileInspectResponse | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [atomicRollbackOnError, setAtomicRollbackOnError] = useState(false);
  const [autoPublish, setAutoPublish] = useState(false);
  const [inspectBusy, setInspectBusy] = useState(false);
  const [runBusy, setRunBusy] = useState(false);
  const [importResult, setImportResult] = useState<SupplierFileImportResponse | null>(null);
  const [confirmCommitOpen, setConfirmCommitOpen] = useState(false);

  if (!canManageCatalogue) {
    return (
      <AdminEmptyState
        title="Catalogue Manager or Owner Role Required"
        description="Uploading supplier feeds and modifying source field mappings is restricted to OWNER_ADMIN and CATALOGUE_MANAGER roles."
      />
    );
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      notify({
        tone: 'error',
        title: 'File exceeds 5 MB limit',
        detail: 'Split large supplier catalogues into feeds under 5 MB per batch.',
      });
      return;
    }

    setInspectBusy(true);
    setImportResult(null);
    try {
      const ab = await file.arrayBuffer();
      const base64 = arrayBufferToBase64(ab);
      const res = await inspectSupplierFileRequest({
        fileName: file.name,
        fileContentBase64: base64,
      });
      setFileName(file.name);
      setFileBase64(base64);
      setInspected(res);
      setMapping(res.suggestedMapping);
      setSourceName(file.name.replace(/\.[^.]+$/, ''));
      notify({
        tone: 'success',
        title: `Detected ${res.format} feed (${res.totalSourceRows} rows)`,
        detail: `${res.detectedColumns.length} columns discovered and auto-mapped.`,
      });
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Failed to inspect supplier feed',
        detail: err instanceof Error ? err.message : 'Unable to parse uploaded file.',
      });
    } finally {
      setInspectBusy(false);
    }
  };

  const executeImport = async (dryRun: boolean) => {
    if (!fileName || !fileBase64) return;
    setRunBusy(true);
    try {
      const res = await importSupplierFileRequest({
        fileName,
        fileContentBase64: fileBase64,
        explicitFormat: inspected?.format,
        sourceName: sourceName.trim() || fileName,
        sourceUrl: sourceUrl.trim() || undefined,
        supplierName: supplierName.trim() || undefined,
        dryRun,
        autoPublish: isOwnerAdmin && autoPublish && !dryRun,
        atomicRollbackOnError,
        columnMapping: mapping,
      });
      setImportResult(res);
      setConfirmCommitOpen(false);
      notify({
        tone: res.ok ? 'success' : 'error',
        title: dryRun
          ? `Dry-run completed (${res.batchCode})`
          : res.rolledBack
            ? `Batch rolled back (${res.batchCode})`
            : `Batch committed to staging (${res.batchCode})`,
        detail: `Rows: ${res.metrics.sourceRowsCount} · Parents: ${res.metrics.parentProducts} · Variants: ${res.metrics.variantsCount} · Errors: ${res.metrics.validationErrorsCount}`,
      });
    } catch (err) {
      notify({
        tone: 'error',
        title: dryRun ? 'Dry-run preview failed' : 'Supplier import failed',
        detail: err instanceof Error ? err.message : 'Request failed.',
      });
    } finally {
      setRunBusy(false);
    }
  };

  const mappedSourceCols = new Set(Object.values(mapping).filter(Boolean));
  const currentUnmappedCols = (inspected?.detectedColumns ?? []).filter(
    (c) => !mappedSourceCols.has(c)
  );

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-charcoal/12 bg-paper p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-charcoal/12 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Supplier Feed Upload &amp; Field Mapping
            </h2>
            <p className="mt-0.5 text-xs text-charcoal-muted">
              Import verified supplier catalogues in CSV, XLSX, XML, or JSON (max 5 MB / 5,000 rows).
              Every record stages in <code className="font-mono">PENDING_REVIEW</code> with{' '}
              <code className="font-mono">publication_blocked = true</code>. Unmapped source columns
              are preserved in <code className="font-mono">rawSourceMetadata</code>.
            </p>
          </div>

          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md bg-forest px-4 text-xs font-medium text-cream hover:bg-forest-deep">
            <Upload className="h-4 w-4" aria-hidden="true" />
            {inspectBusy ? 'Inspecting Feed...' : fileName ? `Replace (${fileName})` : 'Choose CSV / XLSX / XML / JSON'}
            <input
              type="file"
              accept=".csv,.tsv,.xlsx,.xlsm,.xml,.json"
              onChange={(e) => void handleFileChange(e)}
              disabled={inspectBusy || runBusy}
              className="sr-only"
            />
          </label>
        </div>

        {inspected && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-charcoal" htmlFor="sup-source-name">
                  Source Feed Name *
                </label>
                <input
                  id="sup-source-name"
                  type="text"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal" htmlFor="sup-default-name">
                  Default Supplier Name (Fallback)
                </label>
                <input
                  id="sup-default-name"
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="Used if supplier column unmapped"
                  className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal" htmlFor="sup-source-url">
                  Authorised Feed URL / Reference
                </label>
                <input
                  id="sup-source-url"
                  type="text"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://supplier.example.co.uk/catalogue.csv"
                  className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
                />
              </div>
            </div>

            <div className="rounded-md border border-charcoal/12 bg-cream p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-semibold text-charcoal">
                  Format: {inspected.format} · {inspected.totalSourceRows} Source Rows ·{' '}
                  {inspected.detectedColumns.length} Columns Detected
                </span>
                <span className="font-mono text-charcoal-muted">
                  {currentUnmappedCols.length} unmapped column(s) preserved in rawSourceMetadata
                </span>
              </div>
              {currentUnmappedCols.length > 0 && (
                <p className="mt-1.5 text-charcoal-muted">
                  Preserved extra attributes:{' '}
                  <span className="font-mono text-charcoal">{currentUnmappedCols.join(', ')}</span>
                </p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Configurable Column Mapping
              </h3>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {MAPPING_FIELD_OPTIONS.map((opt) => (
                  <div
                    key={opt.field}
                    className="rounded border border-charcoal/12 bg-cream p-2.5 text-xs"
                  >
                    <label
                      htmlFor={`map-${opt.field}`}
                      className="block font-semibold text-charcoal"
                    >
                      {opt.label}
                      {opt.required && <span className="ml-1 text-red-800">*</span>}
                    </label>
                    <select
                      id={`map-${opt.field}`}
                      value={mapping[opt.field] ?? ''}
                      onChange={(e) =>
                        setMapping((prev) => ({ ...prev, [opt.field]: e.target.value }))
                      }
                      className="mt-1 w-full rounded border border-charcoal/20 bg-paper px-2 py-1.5 font-mono text-xs text-charcoal"
                    >
                      <option value="">-- Unmapped --</option>
                      {inspected.detectedColumns.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/12 pt-4">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-charcoal">
                  <input
                    type="checkbox"
                    checked={atomicRollbackOnError}
                    onChange={(e) => setAtomicRollbackOnError(e.target.checked)}
                    className="h-4 w-4 rounded border-charcoal/30"
                  />
                  Atomic rollback if any row fails validation
                </label>

                {isOwnerAdmin && (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-forest-deep">
                    <input
                      type="checkbox"
                      checked={autoPublish}
                      onChange={(e) => setAutoPublish(e.target.checked)}
                      className="h-4 w-4 accent-forest"
                    />
                    Auto-publish eligible non-ingestible merchandise immediately
                  </label>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={runBusy}
                  onClick={() => void executeImport(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-forest/40 bg-cream px-3.5 text-xs font-medium text-forest-deep hover:bg-cream-surface disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {runBusy ? 'Running...' : 'Dry-Run Preview'}
                </button>
                <button
                  type="button"
                  disabled={runBusy}
                  onClick={() => setConfirmCommitOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-forest px-4 text-xs font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Commit Feed to Staging
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {importResult && (
        <section className="rounded-lg border border-charcoal/12 bg-paper p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal/12 pb-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-charcoal">
                {importResult.dryRun ? 'Dry-Run Preview Report' : 'Committed Import Batch Report'} ·{' '}
                <span className="font-mono text-sm">{importResult.batchCode}</span>
              </h3>
              <p className="text-xs text-charcoal-muted">
                Source rows, parent products, and child variants are reported separately — never combined.
              </p>
            </div>
            {!importResult.dryRun && importResult.ok && (
              <button
                type="button"
                onClick={() => onSwitchTab('products')}
                className="min-h-[36px] rounded border border-forest/35 bg-cream px-3 text-xs font-medium text-forest-deep hover:bg-cream-surface"
              >
                Inspect Staged Products
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4 lg:grid-cols-6">
            {[
              ['Format', importResult.metrics.sourceFormat],
              ['Source Rows', importResult.metrics.sourceRowsCount],
              ['Parent Products', importResult.metrics.parentProducts],
              ['Eligible Parents', importResult.metrics.eligibleProductRecords],
              ['Child Variants', importResult.metrics.variantsCount],
              ['Categories', importResult.metrics.categoriesCount],
              ['Images Captured', importResult.metrics.imagesCount],
              ['Created / Updated', `${importResult.metrics.createdCount} / ${importResult.metrics.updatedCount}`],
              ['Skipped (Idempotent)', importResult.metrics.skippedCount],
              ['Duplicate Candidates', importResult.metrics.duplicateCandidatesCreated],
              ['Validation Errors', importResult.metrics.validationErrorsCount],
              ['Missing Info Holds', importResult.metrics.missingFieldsCount],
              ['Compliance Holds', importResult.metrics.complianceHoldsCount],
              ['Image Rights Holds', importResult.metrics.imageRightsHoldsCount],
              ['Pricing Holds', importResult.metrics.pricingHoldsCount],
              ['DB Persisted', importResult.metrics.databasePersistenceVerified ? 'VERIFIED' : 'DRY-RUN / NO'],
              ['Duration', `${importResult.metrics.importDurationMs} ms`],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded border border-charcoal/12 bg-cream p-2.5">
                <span className="block text-[10px] font-semibold text-charcoal-muted uppercase">
                  {label}
                </span>
                <span className="mt-1 block font-mono text-sm font-semibold text-charcoal tabular-nums">
                  {val}
                </span>
              </div>
            ))}
          </div>

          {importResult.errors.length > 0 && (
            <div className="rounded border border-red-800/35 bg-red-50 p-3.5 text-xs text-red-950">
              <p className="font-semibold">Validation Errors ({importResult.errors.length})</p>
              <ul className="mt-1.5 space-y-1 font-mono text-[11px]">
                {importResult.errors.map((err, idx) => (
                  <li key={idx}>
                    {err.sourceReference}
                    {err.sku ? ` [${err.sku}]` : ''}: {err.error}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {importResult.previewRecords.length > 0 && (
            <div className="overflow-x-auto rounded border border-charcoal/12">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-[11px] font-semibold text-charcoal-muted uppercase">
                    <th className="px-3 py-2">Product &amp; Source Ref</th>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2">Variants / Imgs</th>
                    <th className="px-3 py-2">GBP Price</th>
                    <th className="px-3 py-2">Compliance</th>
                    <th className="px-3 py-2">Completeness &amp; Missing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/10">
                  {importResult.previewRecords.map((item) => (
                    <tr key={item.originalSourceRef} className="hover:bg-cream/50">
                      <td className="px-3 py-2">
                        <p className="font-semibold text-charcoal">{item.productName}</p>
                        <p className="font-mono text-[11px] text-charcoal-muted">
                          {item.originalSourceRef} · {item.primaryCategory}
                        </p>
                      </td>
                      <td className="px-3 py-2 font-mono text-charcoal">{item.proposedSku}</td>
                      <td className="px-3 py-2 font-mono text-charcoal tabular-nums">
                        {item.variantCount} var · {item.imageCount} img
                        {item.unmappedFieldCount > 0 && (
                          <span className="block text-[10px] text-charcoal-muted">
                            +{item.unmappedFieldCount} extra attrs
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono text-charcoal tabular-nums">
                        {item.proposedGbpPrice !== null
                          ? formatGbp(item.proposedGbpPrice)
                          : item.priceStatus}
                      </td>
                      <td className="px-3 py-2">
                        <ComplianceTag
                          status={item.complianceStatus}
                          restricted={item.complianceStatus === 'RESTRICTED_EXCLUDED_SCREENING'}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <CompletenessStateTag state={item.completenessStatus} />
                        {item.missingFields.length > 0 && (
                          <p className="mt-1 font-mono text-[10px] text-charcoal-muted">
                            Missing: {item.missingFields.join(', ')}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        isOpen={confirmCommitOpen}
        title="Commit Supplier Feed to Staging"
        description="All valid products and variants will be persisted in Neon PostgreSQL staging tables under PENDING_REVIEW with publication_blocked = true. Controlled substances are automatically blocked from commercial staging."
        confirmLabel="Stage Supplier Batch"
        busy={runBusy}
        onCancel={() => setConfirmCommitOpen(false)}
        onConfirm={() => void executeImport(false)}
      />
    </div>
  );
}

// ============================================================================
// 3. Variant Review Sub-View
// ============================================================================

function VariantReviewSubView() {
  const [items, setItems] = useState<StagedVariantReviewRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAcquisitionVariants({ q: query, page, limit: 20 });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staged variants.');
    } finally {
      setLoading(false);
    }
  }, [query, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-lg border border-charcoal/12 bg-paper p-4">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search variant SKU, option, or parent product..."
            aria-label="Search staged variants"
            className="min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream pr-3 pl-9 text-sm text-charcoal"
          />
        </div>
      </div>

      {loading && items.length === 0 ? (
        <AdminLoadingState label="Loading parent-child variant matrix..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No staged variants recorded"
          description="Parent products with multi-option variants will display their SKU links, pricing discrepancies, and stock status here."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Parent Product</th>
                  <th className="px-4 py-3">Variant &amp; Options</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">GBP Price</th>
                  <th className="px-4 py-3">Stock Verification</th>
                  <th className="px-4 py-3">Checks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {items.map((v) => (
                  <tr key={v.id} className="hover:bg-cream/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-charcoal">{v.parentName}</p>
                      <p className="font-mono text-xs text-charcoal-muted">{v.parentSku}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-charcoal">{v.variantName}</p>
                      <p className="font-mono text-[11px] text-charcoal-muted">
                        {Object.entries(v.optionValues)
                          .map(([k, val]) => `${k}: ${val}`)
                          .join(' · ')}
                        {v.weightGrams ? ` · ${v.weightGrams}g` : ''}
                        {v.dimensions ? ` · ${v.dimensions}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal">{v.sku}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      <span className="font-semibold text-charcoal">
                        {v.priceGbp !== null ? formatGbp(v.priceGbp) : 'MISSING'}
                      </span>
                      {v.parentPriceGbp !== null && (
                        <span className="block text-[11px] text-charcoal-muted">
                          Parent: {formatGbp(v.parentPriceGbp)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted tabular-nums">
                      {v.inventoryQuantity !== null
                        ? `${v.inventoryQuantity} (${v.stockStatus})`
                        : v.stockStatus}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {v.hasSkuConflict && (
                          <span className="inline-flex items-center gap-1 rounded border border-red-800/35 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-900">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            SKU Conflict
                          </span>
                        )}
                        {v.hasPriceDiscrepancy && (
                          <span className="inline-flex items-center gap-1 rounded border border-ochre-dark/45 bg-ochre/20 px-2 py-0.5 text-[11px] font-medium text-charcoal">
                            Price Discrepancy
                          </span>
                        )}
                        {!v.hasSkuConflict && !v.hasPriceDiscrepancy && (
                          <span className="text-xs text-forest-deep">Aligned</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination page={page} limit={20} total={total} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. Duplicate Review Sub-View
// ============================================================================

function DuplicateReviewSubView({
  notify,
}: {
  notify: ReturnType<typeof useToast>['notify'];
}) {
  const [items, setItems] = useState<StagedDuplicateCandidateItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionTarget, setActionTarget] = useState<{
    id: string;
    decision: 'MERGED' | 'RETAINED_SEPARATELY' | 'REJECTED_MATCH';
    label: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAcquisitionDuplicates(statusFilter);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch duplicate candidates.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleResolveConfirm = async (notes: string) => {
    if (!actionTarget) return;
    setBusy(true);
    try {
      await resolveAcquisitionDuplicateRequest(actionTarget.id, actionTarget.decision, notes);
      notify({
        tone: 'success',
        title: `Duplicate marked ${actionTarget.decision.replace(/_/g, ' ')}`,
        detail: notes,
      });
      setActionTarget(null);
      await load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Resolution failed',
        detail: err instanceof Error ? err.message : 'Could not resolve duplicate candidate.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4">
        <p className="text-xs text-charcoal-muted">
          Potential duplicate pairs are preserved side-by-side so no supplier data is discarded silently.
        </p>
        <select
          aria-label="Filter duplicate resolution status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[38px] rounded-md border border-charcoal/20 bg-cream px-3 text-xs font-medium text-charcoal"
        >
          <option value="ALL">All Resolutions</option>
          <option value="OPEN">OPEN</option>
          <option value="MERGED">MERGED</option>
          <option value="RETAINED_SEPARATELY">RETAINED SEPARATELY</option>
          <option value="REJECTED_MATCH">REJECTED MATCH</option>
        </select>
      </div>

      {loading && items.length === 0 ? (
        <AdminLoadingState label="Loading duplicate comparison candidates..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No duplicate candidates in queue"
          description="When multiple feeds reference the same SKU, supplier reference, or normalised title, side-by-side comparisons appear here."
        />
      ) : (
        <div className="space-y-4">
          {items.map((dup) => (
            <div
              key={dup.id}
              className="rounded-lg border border-charcoal/12 bg-paper p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/12 pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <CopyCheck className="h-4 w-4 text-forest" aria-hidden="true" />
                  <span className="font-mono text-xs font-semibold text-charcoal tabular-nums">
                    Confidence {dup.confidenceScore}%
                  </span>
                  <span className="rounded border border-charcoal/20 bg-cream px-2 py-0.5 font-mono text-[11px] text-charcoal">
                    {dup.resolutionStatus}
                  </span>
                  <span className="text-xs text-charcoal-muted">
                    Reasons: {dup.matchReasons.join(', ')}
                  </span>
                </div>

                {dup.resolutionStatus === 'OPEN' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActionTarget({
                          id: dup.id,
                          decision: 'MERGED',
                          label: 'Merge Candidate into Primary',
                        })
                      }
                      className="min-h-[34px] rounded bg-forest px-3 text-xs font-medium text-cream hover:bg-forest-deep"
                    >
                      Merge
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActionTarget({
                          id: dup.id,
                          decision: 'RETAINED_SEPARATELY',
                          label: 'Retain Both Records Separately',
                        })
                      }
                      className="min-h-[34px] rounded border border-charcoal/20 bg-cream px-3 text-xs font-medium text-charcoal hover:bg-cream-surface"
                    >
                      Retain Separately
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActionTarget({
                          id: dup.id,
                          decision: 'REJECTED_MATCH',
                          label: 'Reject Duplicate Match',
                        })
                      }
                      className="min-h-[34px] rounded border border-red-800/30 bg-paper px-3 text-xs font-medium text-red-900 hover:bg-red-50"
                    >
                      Reject Match
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded border border-charcoal/12 bg-cream p-3.5 text-xs">
                  <p className="font-mono text-[11px] font-semibold text-forest uppercase">
                    Primary Record · {dup.primary?.stagingCode}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-charcoal">
                    {dup.primary?.productName ?? 'Unknown'}
                  </p>
                  <p className="mt-1 font-mono text-charcoal-muted">
                    SKU: {dup.primary?.proposedSku} · Price:{' '}
                    {dup.primary?.proposedGbpPrice !== null && dup.primary?.proposedGbpPrice !== undefined
                      ? formatGbp(dup.primary.proposedGbpPrice)
                      : 'MISSING'}
                  </p>
                  <p className="mt-0.5 text-charcoal-muted">
                    Supplier: {dup.primary?.supplierName || 'Not provided'}
                  </p>
                </div>

                <div className="rounded border border-charcoal/12 bg-cream p-3.5 text-xs">
                  <p className="font-mono text-[11px] font-semibold text-ochre-dark uppercase">
                    Candidate Record · {dup.candidate?.stagingCode}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-charcoal">
                    {dup.candidate?.productName ?? 'Unknown'}
                  </p>
                  <p className="mt-1 font-mono text-charcoal-muted">
                    SKU: {dup.candidate?.proposedSku} · Price:{' '}
                    {dup.candidate?.proposedGbpPrice !== null && dup.candidate?.proposedGbpPrice !== undefined
                      ? formatGbp(dup.candidate.proposedGbpPrice)
                      : 'MISSING'}
                  </p>
                  <p className="mt-0.5 text-charcoal-muted">
                    Supplier: {dup.candidate?.supplierName || 'Not provided'}
                  </p>
                </div>
              </div>

              {dup.fieldDiffs.length > 0 && (
                <div className="overflow-x-auto rounded border border-charcoal/12">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-[11px] font-semibold text-charcoal-muted uppercase">
                        <th className="px-3 py-2">Field</th>
                        <th className="px-3 py-2">Primary Value</th>
                        <th className="px-3 py-2">Candidate Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-charcoal/10">
                      {dup.fieldDiffs.map((diff) => (
                        <tr key={diff.field}>
                          <td className="px-3 py-2 font-mono font-semibold text-charcoal">
                            {diff.field}
                          </td>
                          <td className="px-3 py-2 text-charcoal-muted">{diff.primaryValue}</td>
                          <td className="px-3 py-2 text-charcoal-muted">{diff.candidateValue}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {dup.resolutionNotes && (
                <p className="text-xs text-charcoal-muted">
                  Resolution ({dup.resolvedByEmail ?? 'Staff'}): {dup.resolutionNotes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(actionTarget)}
        title={actionTarget?.label ?? 'Resolve Duplicate'}
        description="Record an auditable rationale for this deduplication decision. Merging archives the candidate staging record while keeping the primary record intact."
        confirmLabel="Confirm Decision"
        requireReason
        reasonMinLength={5}
        reasonLabel="Deduplication Rationale"
        reasonPlaceholder="e.g. Verified same manufacturer batch; merged into primary supplier entry."
        busy={busy}
        onCancel={() => setActionTarget(null)}
        onConfirm={handleResolveConfirm}
      />
    </div>
  );
}

// ============================================================================
// 5. Category Review Sub-View
// ============================================================================

function CategoryReviewSubView() {
  const [data, setData] = useState<AcquisitionCategoryHierarchyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAcquisitionCategories();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load category hierarchy.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return <AdminLoadingState label="Loading taxonomy hierarchy..." />;
  }
  if (error && !data) {
    return <AdminErrorState message={error} onRetry={load} />;
  }
  if (!data) return null;

  const parents = data.categories.filter((c) => !c.parentId);
  const childrenByParent = new Map<string, typeof data.categories>();
  for (const cat of data.categories) {
    if (cat.parentId) {
      const arr = childrenByParent.get(cat.parentId) ?? [];
      arr.push(cat);
      childrenByParent.set(cat.parentId, arr);
    }
  }

  return (
    <div className="space-y-5">
      {data.duplicateCategoryAlerts.length > 0 && (
        <div className="rounded-lg border border-ochre-dark/45 bg-ochre/15 p-4 text-xs text-charcoal">
          <p className="font-semibold">Potential Duplicate Category Labels Detected</p>
          <ul className="mt-1.5 list-disc pl-4 space-y-1">
            {data.duplicateCategoryAlerts.map((alert, idx) => (
              <li key={idx}>
                <strong>{alert.a}</strong> vs <strong>{alert.b}</strong>: {alert.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="border-b border-charcoal/12 px-5 py-3.5">
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Storefront Category &amp; Subcategory Hierarchy
            </h2>
          </div>
          {parents.length === 0 ? (
            <div className="p-5">
              <AdminEmptyState
                title="No categories seeded"
                description="Storefront categories and subcategories will appear once created or promoted."
              />
            </div>
          ) : (
            <div className="divide-y divide-charcoal/10">
              {parents.map((cat) => {
                const subcats = childrenByParent.get(cat.id) ?? [];
                return (
                  <div key={cat.id} className="px-5 py-3.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-charcoal">{cat.name}</p>
                        <p className="font-mono text-xs text-charcoal-muted">/{cat.slug}</p>
                      </div>
                      <span className="font-mono text-xs text-charcoal tabular-nums">
                        {cat.productCount} products
                      </span>
                    </div>
                    {subcats.length > 0 && (
                      <ul className="mt-2 space-y-1 border-l-2 border-forest/30 pl-3 text-xs">
                        {subcats.map((sub) => (
                          <li key={sub.id} className="flex justify-between text-charcoal-muted">
                            <span>{sub.name}</span>
                            <span className="font-mono tabular-nums">{sub.productCount}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="border-b border-charcoal/12 px-5 py-3.5">
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Staged Acquisition Taxonomy Breakdown
            </h2>
          </div>
          {data.stagedTaxonomyBreakdown.length === 0 ? (
            <div className="p-5">
              <AdminEmptyState
                title="No staged taxonomy assignments"
                description="Run an acquisition import batch to inspect incoming category and subcategory mappings."
              />
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 font-semibold text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Primary Category</th>
                  <th className="px-4 py-3">Subcategory</th>
                  <th className="px-4 py-3 text-right">Staged Records</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {data.stagedTaxonomyBreakdown.map((row, idx) => (
                  <tr key={`${row.primaryCategory}-${row.subcategory}-${idx}`}>
                    <td className="px-4 py-2.5 font-medium text-charcoal">
                      {row.primaryCategory}
                    </td>
                    <td className="px-4 py-2.5 text-charcoal-muted">{row.subcategory}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-charcoal tabular-nums">
                      {row.stagedCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. Import History Sub-View
// ============================================================================

function ImportHistorySubView() {
  const [items, setItems] = useState<AcquisitionImportBatchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAcquisitionBatches({ page, limit: 15 });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch import batch history.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && items.length === 0) {
    return <AdminLoadingState label="Loading import batch logs..." />;
  }
  if (error && items.length === 0) {
    return <AdminErrorState message={error} onRetry={load} />;
  }
  if (items.length === 0) {
    return (
      <AdminEmptyState
        title="No acquisition batches executed"
        description="Every CLI or admin acquisition batch records created, updated, skipped, failed, and restricted-exclusion counts here."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
              <th className="px-4 py-3">Batch &amp; Timestamp</th>
              <th className="px-4 py-3">Source Feed</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Counts (Disc / Cr / Upd / Skip / Fail / Restr)</th>
              <th className="px-4 py-3">Review Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-charcoal/10">
            {items.map((b) => (
              <tr key={b.id} className="align-top hover:bg-cream/60">
                <td className="px-4 py-3">
                  <p className="font-mono text-xs font-semibold text-charcoal">{b.batchCode}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-charcoal-muted tabular-nums">
                    {formatUtcTimestamp(b.startedAt)}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-charcoal">{b.sourceName}</p>
                  <p className="font-mono text-[11px] text-charcoal-muted">{b.sourceType}</p>
                  {b.errorLog.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5 text-[11px] text-red-900">
                      {b.errorLog.map((e, i) => (
                        <li key={i}>
                          {e.sourceReference}: {e.error}
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-charcoal-muted">{b.importedByEmail}</td>
                <td className="px-4 py-3 font-mono text-xs text-charcoal tabular-nums">
                  <p>
                    {b.recordsDiscovered} / {b.recordsCreated} / {b.recordsUpdated} /{' '}
                    {b.recordsSkipped} / {b.recordsFailed} /{' '}
                    <span className={b.recordsRestrictedExcluded > 0 ? 'font-semibold text-red-900' : ''}>
                      {b.recordsRestrictedExcluded}
                    </span>
                  </p>
                  {b.importMetrics && (
                    <p className="mt-1 text-[11px] text-charcoal-muted">
                      {b.importMetrics.sourceFormat ?? 'JSON'} · Parents:{' '}
                      {b.importMetrics.parentProducts ?? b.recordsDiscovered} · Variants:{' '}
                      {b.importMetrics.variantsCount ?? 0} · Holds (Missing/Comp/Rights/Price):{' '}
                      {b.importMetrics.missingFieldsCount ?? 0}/{b.importMetrics.complianceHoldsCount ?? 0}/
                      {b.importMetrics.imageRightsHoldsCount ?? 0}/{b.importMetrics.pricingHoldsCount ?? 0}
                      {b.importMetrics.importDurationMs ? ` · ${b.importMetrics.importDurationMs}ms` : ''}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded border border-charcoal/20 bg-cream-surface px-2 py-0.5 font-mono text-[11px] text-charcoal">
                    {b.reviewStatus}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AdminPagination page={page} limit={15} total={total} onPageChange={setPage} />
    </div>
  );
}
