import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle2, FileSpreadsheet, Pencil, Plus, Search, Send, X } from 'lucide-react';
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
  createAdminStagingRequest,
  fetchAdminStaging,
  rejectAdminStagingRequest,
  submitStagingForReviewRequest,
  updateAdminStagingRequest,
  type AdminPrincipal,
  type AdminStagingItem,
} from '../../../services/adminClient';
import type { ProductCategory } from '../../../shared/types';

const STAGING_CATEGORIES: ProductCategory[] = [
  'Carry Goods',
  'Homeware',
  'Stationery',
  'Apparel',
  'Gifting',
  'Art & Prints',
];

export function AdminStagingView({ principal }: { principal: AdminPrincipal }) {
  const { notify } = useToast();
  const canManage = principal.role === 'OWNER_ADMIN' || principal.role === 'CATALOGUE_MANAGER';

  const [items, setItems] = useState<AdminStagingItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminStagingItem | null>(null);
  const [submitTarget, setSubmitTarget] = useState<AdminStagingItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminStagingItem | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminStaging({ q: query, status: statusFilter, page, limit: 15 });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staging imports.');
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmitForReview = async () => {
    if (!submitTarget) return;
    setBusy(true);
    try {
      await submitStagingForReviewRequest(submitTarget.id);
      notify({
        tone: 'success',
        title: 'Submitted for human compliance review',
        detail: `${submitTarget.productName} entered UNDER_REVIEW. Publication remains blocked until approved.`,
      });
      setSubmitTarget(null);
      await load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Submission failed',
        detail: err instanceof Error ? err.message : 'Unable to submit staged item.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRejectStaging = async (reason: string) => {
    if (!rejectTarget) return;
    setBusy(true);
    try {
      await rejectAdminStagingRequest(rejectTarget.id, reason);
      notify({
        tone: 'info',
        title: 'Staging submission rejected',
        detail: `${rejectTarget.stagingCode} marked REJECTED with recorded audit reason.`,
      });
      setRejectTarget(null);
      await load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Rejection failed',
        detail: err instanceof Error ? err.message : 'Unable to reject staged submission.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-lg border border-charcoal/12 bg-paper p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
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
              placeholder="Search name, SKU, or supplier..."
              aria-label="Search staging imports"
              className="min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream pr-3 pl-9 text-sm text-charcoal"
            />
          </div>

          <select
            aria-label="Filter staging status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
          >
            <option value="ALL">All Staging States</option>
            <option value="PENDING_REVIEW">Pending Review</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="NEEDS_MORE_INFORMATION">Needs More Info</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-forest px-4 text-sm font-medium text-cream whitespace-nowrap hover:bg-forest-deep"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Stage New Import
          </button>
        )}
      </div>

      {loading && items.length === 0 ? (
        <AdminLoadingState label="Loading isolated staging queue..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No staging submissions found"
          description="Imported product candidates always default to PENDING_REVIEW with publication blocked until verified by a human compliance reviewer."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Staging Code &amp; Product</th>
                  <th className="px-4 py-3">Supplier &amp; Docs</th>
                  <th className="px-4 py-3">Category / GBP</th>
                  <th className="px-4 py-3">Workflow</th>
                  <th className="px-4 py-3">Imported</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-cream/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-charcoal">{item.productName}</p>
                      <p className="font-mono text-xs text-charcoal-muted">
                        {item.stagingCode} · {item.proposedSku}
                      </p>
                      <p className="mt-1 line-clamp-1 max-w-xs text-xs text-charcoal-muted">
                        {item.ingredientsAndComposition}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-charcoal">
                        {item.supplierName || 'Unspecified Supplier'}
                      </p>
                      <p className="text-charcoal-muted">{item.sourceReference}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-forest">
                        Docs: {item.supportingDocumentation || 'Pending documentation'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-charcoal">{item.categoryName}</p>
                      <p className="font-mono text-charcoal-muted tabular-nums">
                        {formatGbp(item.retailPriceGbp)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <WorkflowStatusTag state={item.workflowState} />
                      <p className="mt-1 text-[11px] text-charcoal-muted">
                        {item.publicationBlocked ? 'Publication blocked' : 'Cleared'}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted whitespace-nowrap tabular-nums">
                      {formatUtcTimestamp(item.importedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {canManage && item.workflowState !== 'REJECTED' && (
                          <button
                            type="button"
                            onClick={() => setEditingItem(item)}
                            title="Inspect & edit metadata"
                            aria-label={`Edit ${item.productName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-charcoal/15 bg-cream text-charcoal hover:bg-cream-surface"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {canManage && item.workflowState === 'PENDING_REVIEW' && (
                          <button
                            type="button"
                            onClick={() => setSubmitTarget(item)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded bg-forest px-2.5 text-xs font-medium text-cream whitespace-nowrap hover:bg-forest-deep"
                          >
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />
                            Submit Review
                          </button>
                        )}
                        {item.workflowState !== 'REJECTED' && (
                          <button
                            type="button"
                            onClick={() => setRejectTarget(item)}
                            title="Reject incomplete submission"
                            aria-label={`Reject ${item.productName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-red-800/25 bg-cream text-red-800 hover:bg-red-50"
                          >
                            <Ban className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination page={page} limit={15} total={total} onPageChange={setPage} />
        </div>
      )}

      {creating && (
        <CreateStagingModal
          onClose={() => setCreating(false)}
          onCreated={async () => {
            setCreating(false);
            notify({
              tone: 'success',
              title: 'Staged import recorded',
              detail: 'Defaulted to PENDING_REVIEW with publication blocked.',
            });
            await load();
          }}
        />
      )}

      {editingItem && (
        <EditStagingModal
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSaved={async () => {
            setEditingItem(null);
            notify({
              tone: 'success',
              title: 'Staging metadata updated',
              detail: 'Supplier and composition details saved to Neon PostgreSQL.',
            });
            await load();
          }}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(submitTarget)}
        title="Submit Staging Record for Human Review"
        description={
          submitTarget
            ? `Promote "${submitTarget.productName}" (${submitTarget.proposedSku}) into the human Compliance Review workspace (UNDER_REVIEW)? This does NOT publish the product.`
            : ''
        }
        confirmLabel="Submit for Review"
        busy={busy}
        onCancel={() => setSubmitTarget(null)}
        onConfirm={() => void handleSubmitForReview()}
      />

      <ConfirmDialog
        isOpen={Boolean(rejectTarget)}
        title="Reject Staging Submission"
        description={
          rejectTarget
            ? `Reject incomplete or non-compliant submission "${rejectTarget.productName}" (${rejectTarget.stagingCode})?`
            : ''
        }
        confirmLabel="Reject Submission"
        tone="danger"
        requireReason
        reasonLabel="Rejection Reason"
        reasonPlaceholder="e.g. Missing UK supplier safety sheet and textile composition breakdown."
        busy={busy}
        onCancel={() => setRejectTarget(null)}
        onConfirm={handleRejectStaging}
      />
    </div>
  );
}

function CreateStagingModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const [productName, setProductName] = useState('');
  const [proposedSku, setProposedSku] = useState('');
  const [productCategory, setProductCategory] = useState<ProductCategory>('Carry Goods');
  const [retailPriceGbp, setRetailPriceGbp] = useState('24.00');
  const [supplierName, setSupplierName] = useState('');
  const [sourceReference, setSourceReference] = useState('');
  const [supportingDocumentation, setSupportingDocumentation] = useState('');
  const [ingredientsAndComposition, setIngredientsAndComposition] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createAdminStagingRequest({
        productName: productName.trim(),
        proposedSku: proposedSku.trim().toUpperCase(),
        productCategory,
        retailPriceGbp: Number(retailPriceGbp),
        supplierName: supplierName.trim(),
        sourceReference: sourceReference.trim(),
        supportingDocumentation: supportingDocumentation.trim(),
        ingredientsAndComposition: ingredientsAndComposition.trim(),
        productDescription: productDescription.trim(),
        productImages: ['/src/assets/images/merch_canvas_tote_1796660643895.jpg'],
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to stage import.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-charcoal/15 bg-paper shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-charcoal/12 px-6 py-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Stage New Product Import
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded text-charcoal-muted hover:bg-cream-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5 text-sm">
          {error && (
            <p className="rounded border border-red-800/30 bg-red-50 p-2.5 text-xs text-red-900">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="st-name">
                Product Name *
              </label>
              <input
                id="st-name"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="st-sku">
                Proposed SKU *
              </label>
              <input
                id="st-sku"
                required
                placeholder="SB-STG-001"
                value={proposedSku}
                onChange={(e) => setProposedSku(e.target.value.toUpperCase())}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="st-cat">
                Category *
              </label>
              <select
                id="st-cat"
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value as ProductCategory)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              >
                {STAGING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="st-price">
                Retail Price (GBP) *
              </label>
              <input
                id="st-price"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={retailPriceGbp}
                onChange={(e) => setRetailPriceGbp(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="st-sup">
                Supplier Name
              </label>
              <input
                id="st-sup"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="e.g. Cotswold Textile Mill Ltd"
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="st-ref">
                Source Reference *
              </label>
              <input
                id="st-ref"
                required
                value={sourceReference}
                onChange={(e) => setSourceReference(e.target.value)}
                placeholder="e.g. SUPPLIER-BATCH-2026-04"
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="st-docs">
              Supporting Documentation Reference
            </label>
            <input
              id="st-docs"
              value={supportingDocumentation}
              onChange={(e) => setSupportingDocumentation(e.target.value)}
              placeholder="e.g. GOTS Cert #UK-8841, Packaging Spec Sheet v2"
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="st-ing">
              Ingredients &amp; Composition *
            </label>
            <textarea
              id="st-ing"
              rows={2}
              required
              value={ingredientsAndComposition}
              onChange={(e) => setIngredientsAndComposition(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="st-desc">
              Product Description *
            </label>
            <textarea
              id="st-desc"
              rows={3}
              required
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-charcoal/12 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-paper px-4 text-sm font-medium text-charcoal hover:bg-cream-surface"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Staging...' : 'Save to Staging (PENDING_REVIEW)'}
          </button>
        </div>
      </form>
    </div>
  );
}

function EditStagingModal({
  item,
  onClose,
  onSaved,
}: {
  item: AdminStagingItem;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [productName, setProductName] = useState(item.productName);
  const [proposedSku, setProposedSku] = useState(item.proposedSku);
  const [categoryName, setCategoryName] = useState(item.categoryName);
  const [retailPriceGbp, setRetailPriceGbp] = useState(String(item.retailPriceGbp));
  const [supplierName, setSupplierName] = useState(item.supplierName);
  const [sourceReference, setSourceReference] = useState(item.sourceReference);
  const [supportingDocumentation, setSupportingDocumentation] = useState(
    item.supportingDocumentation
  );
  const [ingredientsAndComposition, setIngredientsAndComposition] = useState(
    item.ingredientsAndComposition
  );
  const [productDescription, setProductDescription] = useState(item.productDescription);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateAdminStagingRequest(item.id, {
        productName: productName.trim(),
        proposedSku: proposedSku.trim().toUpperCase(),
        categoryName: categoryName.trim(),
        retailPriceGbp: Number(retailPriceGbp),
        supplierName: supplierName.trim(),
        sourceReference: sourceReference.trim(),
        supportingDocumentation: supportingDocumentation.trim(),
        ingredientsAndComposition: ingredientsAndComposition.trim(),
        productDescription: productDescription.trim(),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update staging metadata.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-charcoal/15 bg-paper shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-charcoal/12 px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-charcoal">
            Inspect &amp; Edit Staging: {item.stagingCode}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded text-charcoal-muted hover:bg-cream-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5 text-sm">
          {error && (
            <p className="rounded border border-red-800/30 bg-red-50 p-2.5 text-xs text-red-900">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="ed-st-name">
                Product Name *
              </label>
              <input
                id="ed-st-name"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="ed-st-sku">
                Proposed SKU *
              </label>
              <input
                id="ed-st-sku"
                required
                value={proposedSku}
                onChange={(e) => setProposedSku(e.target.value.toUpperCase())}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="ed-st-cat">
                Category *
              </label>
              <input
                id="ed-st-cat"
                required
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="ed-st-price">
                Retail Price (GBP) *
              </label>
              <input
                id="ed-st-price"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={retailPriceGbp}
                onChange={(e) => setRetailPriceGbp(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="ed-st-sup">
                Supplier Name
              </label>
              <input
                id="ed-st-sup"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="ed-st-ref">
                Source Reference *
              </label>
              <input
                id="ed-st-ref"
                required
                value={sourceReference}
                onChange={(e) => setSourceReference(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="ed-st-docs">
              Supporting Documentation
            </label>
            <input
              id="ed-st-docs"
              value={supportingDocumentation}
              onChange={(e) => setSupportingDocumentation(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="ed-st-ing">
              Ingredients &amp; Composition *
            </label>
            <textarea
              id="ed-st-ing"
              rows={2}
              required
              value={ingredientsAndComposition}
              onChange={(e) => setIngredientsAndComposition(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="ed-st-desc">
              Product Description *
            </label>
            <textarea
              id="ed-st-desc"
              rows={3}
              required
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-charcoal/12 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-paper px-4 text-sm font-medium text-charcoal hover:bg-cream-surface"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Staging Metadata'}
          </button>
        </div>
      </form>
    </div>
  );
}
