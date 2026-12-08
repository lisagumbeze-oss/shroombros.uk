import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  Search,
  ShieldAlert,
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
  fetchAdminReviews,
  transitionAdminProductRequest,
  type AdminPrincipal,
  type AdminReviewItem,
} from '../../../services/adminClient';
import type { GovernanceWorkflowState } from '../../../shared/types';

export function AdminReviewsView({ principal }: { principal: AdminPrincipal }) {
  const { notify } = useToast();
  const canReview =
    principal.role === 'OWNER_ADMIN' || principal.role === 'COMPLIANCE_REVIEWER';

  const [items, setItems] = useState<AdminReviewItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<{
    item: AdminReviewItem;
    targetState: GovernanceWorkflowState;
    label: string;
    tone: 'primary' | 'danger' | 'warning';
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminReviews({ q: query, status: statusFilter, page, limit: 20 });
      setItems(res.items);
      setTotal(res.total);
      setSelectedId((prev) =>
        prev && res.items.some((i) => i.productId === prev)
          ? prev
          : res.items[0]?.productId ?? null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load compliance review queue.');
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = items.find((i) => i.productId === selectedId) ?? null;

  const handleTransitionConfirm = async (reason: string) => {
    if (!pendingAction) return;
    setBusy(true);
    try {
      await transitionAdminProductRequest(
        pendingAction.item.productId,
        pendingAction.targetState,
        reason
      );
      notify({
        tone: 'success',
        title: `Workflow updated to ${pendingAction.targetState}`,
        detail: `${pendingAction.item.name} recorded in compliance audit log.`,
      });
      setPendingAction(null);
      await load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Transition rejected by server',
        detail: err instanceof Error ? err.message : 'Unable to transition product.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4">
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
              placeholder="Search review queue by SKU or name..."
              aria-label="Search compliance reviews"
              className="min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream pr-3 pl-9 text-sm text-charcoal"
            />
          </div>

          <select
            aria-label="Filter review queue by state"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
          >
            <option value="ALL">All Workflow States</option>
            <option value="PENDING_REVIEW">Pending Review</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="NEEDS_MORE_INFORMATION">Needs More Information</option>
            <option value="APPROVED">Approved</option>
            <option value="PUBLISHED">Published</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        <span className="font-mono text-xs text-charcoal-muted">
          Human reviewer sign-off required · Zero AI auto-approval
        </span>
      </div>

      {loading && items.length === 0 ? (
        <AdminLoadingState label="Loading compliance review workspace..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No products match your review filter"
          description="Products awaiting review or active compliance assessment appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper lg:col-span-5">
            <div className="border-b border-charcoal/12 bg-cream-surface/60 px-4 py-3 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
              Review Queue ({total})
            </div>
            <ul className="divide-y divide-charcoal/10">
              {items.map((item) => {
                const isSelected = item.productId === selected?.productId;
                return (
                  <li key={item.productId}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.productId)}
                      className={`w-full px-4 py-3.5 text-left transition-colors ${
                        isSelected ? 'bg-forest/8 ring-1 ring-inset ring-forest/30' : 'hover:bg-cream'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-charcoal">{item.name}</p>
                        <WorkflowStatusTag state={item.workflowState} />
                      </div>
                      <p className="mt-1 font-mono text-xs text-charcoal-muted">
                        {item.sku} · {item.categoryName} · {formatGbp(item.priceGbp)}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
            <AdminPagination page={page} limit={20} total={total} onPageChange={setPage} />
          </div>

          <div className="rounded-lg border border-charcoal/12 bg-paper p-5 lg:col-span-7">
            {selected ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-charcoal/12 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <WorkflowStatusTag state={selected.workflowState} />
                      <span className="font-mono text-xs text-charcoal-muted">{selected.sku}</span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-semibold text-charcoal">
                      {selected.name}
                    </h2>
                    <p className="text-xs text-charcoal-muted">
                      Category: {selected.categoryName} · Retail: {formatGbp(selected.priceGbp)}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 gap-3 rounded-md border border-charcoal/12 bg-cream p-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold text-charcoal-muted uppercase">Supplier</dt>
                    <dd className="mt-0.5 font-medium text-charcoal">{selected.supplierName}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-charcoal-muted uppercase">
                      Source Reference
                    </dt>
                    <dd className="mt-0.5 font-mono text-charcoal">{selected.sourceReference}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="font-semibold text-charcoal-muted uppercase">
                      Supporting Documentation
                    </dt>
                    <dd className="mt-0.5 font-mono text-forest">
                      {selected.supportingDocumentation}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-charcoal-muted uppercase">
                      UK Legal Eligibility
                    </dt>
                    <dd className="mt-0.5 font-mono text-charcoal">
                      {selected.legalEligibilityVerified ? 'Verified' : 'Unverified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-charcoal-muted uppercase">
                      Last Reviewed
                    </dt>
                    <dd className="mt-0.5 font-mono text-charcoal">
                      {formatUtcTimestamp(selected.reviewedAt)}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-3 text-sm">
                  <div>
                    <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                      Ingredients &amp; Material Composition
                    </h3>
                    <p className="mt-1 rounded border border-charcoal/10 bg-cream p-3 text-sm text-charcoal">
                      {selected.materialsAndComposition}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                      Retail Description
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-charcoal">
                      {selected.description}
                    </p>
                  </div>
                </div>

                {canReview && (
                  <div className="border-t border-charcoal/12 pt-4">
                    <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                      Compliance Reviewer Actions
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {(selected.workflowState === 'PENDING_REVIEW' ||
                        selected.workflowState === 'NEEDS_MORE_INFORMATION') && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              item: selected,
                              targetState: 'UNDER_REVIEW',
                              label: 'Move to UNDER_REVIEW',
                              tone: 'primary',
                            })
                          }
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-charcoal/20 bg-cream px-3.5 text-xs font-medium text-charcoal hover:bg-cream-surface"
                        >
                          <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                          Start Review
                        </button>
                      )}

                      {selected.workflowState === 'UNDER_REVIEW' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                item: selected,
                                targetState: 'APPROVED',
                                label: 'Approve for UK Retail',
                                tone: 'primary',
                              })
                            }
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-forest px-3.5 text-xs font-medium text-cream hover:bg-forest-deep"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Approve Product
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                item: selected,
                                targetState: 'NEEDS_MORE_INFORMATION',
                                label: 'Request More Information',
                                tone: 'warning',
                              })
                            }
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-ochre-dark/40 bg-ochre/15 px-3.5 text-xs font-medium text-charcoal hover:bg-ochre/25"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            Request Info
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                item: selected,
                                targetState: 'REJECTED',
                                label: 'Reject Product',
                                tone: 'danger',
                              })
                            }
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-red-800/30 bg-red-50 px-3.5 text-xs font-medium text-red-900 hover:bg-red-100"
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            Reject
                          </button>
                        </>
                      )}

                      {(selected.workflowState === 'APPROVED' ||
                        selected.workflowState === 'PUBLISHED') && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              item: selected,
                              targetState: 'SUSPENDED',
                              label: 'Suspend Listing',
                              tone: 'danger',
                            })
                          }
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-red-800/30 bg-red-50 px-3.5 text-xs font-medium text-red-900 hover:bg-red-100"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          Suspend Product
                        </button>
                      )}

                      {selected.workflowState === 'SUSPENDED' && (
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              item: selected,
                              targetState: 'UNDER_REVIEW',
                              label: 'Reopen Under Review',
                              tone: 'primary',
                            })
                          }
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-charcoal/20 bg-cream px-3.5 text-xs font-medium text-charcoal hover:bg-cream-surface"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Reopen Review
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="border-t border-charcoal/12 pt-4">
                  <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                    Product Audit History
                  </h3>
                  {selected.history.length === 0 ? (
                    <p className="mt-2 text-xs text-charcoal-muted">No prior audit entries.</p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-xs">
                      {selected.history.map((h) => (
                        <li
                          key={h.id}
                          className="rounded border border-charcoal/10 bg-cream px-3 py-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-charcoal">
                              {h.action}
                            </span>
                            <span className="font-mono text-charcoal-muted">
                              {formatUtcTimestamp(h.createdAt)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-charcoal-muted">
                            {h.actorEmail} ({h.actorRole})
                          </p>
                          <p className="mt-1 text-charcoal">{h.reason}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-charcoal-muted">Select an item from the queue.</p>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        title={pendingAction ? pendingAction.label : 'Confirm Compliance Decision'}
        description={
          pendingAction
            ? `Transition "${pendingAction.item.name}" (${pendingAction.item.sku}) from ${pendingAction.item.workflowState} to ${pendingAction.targetState}?`
            : ''
        }
        confirmLabel={pendingAction?.label ?? 'Confirm'}
        tone={pendingAction?.tone ?? 'primary'}
        requireReason
        reasonLabel="Compliance Audit Reason"
        reasonPlaceholder="Document legal verification checks, supplier confirmation, or compliance rationale (min 8 chars)..."
        busy={busy}
        onCancel={() => setPendingAction(null)}
        onConfirm={handleTransitionConfirm}
      />
    </div>
  );
}
