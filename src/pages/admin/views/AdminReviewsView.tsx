import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  Globe,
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
  bulkTransitionAdminReviewsRequest,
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
  const isOwnerAdmin = principal.role === 'OWNER_ADMIN';

  const [items, setItems] = useState<AdminReviewItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [selectAllMatching, setSelectAllMatching] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<{
    mode: 'single' | 'bulk';
    item?: AdminReviewItem;
    targetState: GovernanceWorkflowState;
    autoStartReview?: boolean;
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

  const pageIds = items.map((i) => i.productId);
  const allOnPageChecked =
    pageIds.length > 0 && pageIds.every((id) => selectAllMatching || checkedIds.has(id));
  const selectedCount = selectAllMatching ? total : checkedIds.size;

  const toggleItemChecked = (productId: string) => {
    setSelectAllMatching(false);
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  const toggleSelectAllOnPage = () => {
    if (allOnPageChecked) {
      setSelectAllMatching(false);
      setCheckedIds((prev) => {
        const next = new Set(prev);
        for (const id of pageIds) next.delete(id);
        return next;
      });
    } else {
      setCheckedIds((prev) => {
        const next = new Set(prev);
        for (const id of pageIds) next.add(id);
        return next;
      });
    }
  };

  const clearSelection = () => {
    setSelectAllMatching(false);
    setCheckedIds(new Set());
  };

  const handleTransitionConfirm = async (reason: string) => {
    if (!pendingAction) return;
    setBusy(true);
    try {
      if (pendingAction.mode === 'bulk') {
        const res = await bulkTransitionAdminReviewsRequest({
          ...(selectAllMatching
            ? { selectAllMatching: { q: query, status: statusFilter } }
            : { productIds: Array.from(checkedIds) }),
          targetState: pendingAction.targetState,
          autoStartReview: pendingAction.autoStartReview,
          reason,
        });
        notify({
          tone: 'success',
          title: `Updated ${res.updatedCount} product${res.updatedCount === 1 ? '' : 's'} to ${res.targetState}`,
          detail:
            res.skippedCount > 0
              ? `${res.skippedCount} item(s) were skipped because their current state was not eligible.`
              : 'All selected records updated and logged in compliance audit history.',
        });
        clearSelection();
      } else if (pendingAction.item) {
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
      }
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
                clearSelection();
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
              clearSelection();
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

      {canReview && selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-forest/30 bg-forest/8 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-charcoal">
              {selectAllMatching
                ? `All ${total} matching items selected`
                : `${selectedCount} item${selectedCount === 1 ? '' : 's'} selected`}
            </span>
            {!selectAllMatching && allOnPageChecked && total > items.length && (
              <button
                type="button"
                onClick={() => setSelectAllMatching(true)}
                className="font-semibold text-forest underline underline-offset-4 hover:text-forest-deep"
              >
                Select all {total} matching items
              </button>
            )}
            <button
              type="button"
              onClick={clearSelection}
              className="text-charcoal-muted underline underline-offset-4 hover:text-charcoal"
            >
              Clear selection
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPendingAction({
                  mode: 'bulk',
                  targetState: 'UNDER_REVIEW',
                  label: `Start Review (${selectedCount})`,
                  tone: 'primary',
                })
              }
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-charcoal/20 bg-white px-3 text-xs font-semibold text-charcoal hover:bg-cream-surface"
            >
              <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
              Start Review
            </button>

            <button
              type="button"
              onClick={() =>
                setPendingAction({
                  mode: 'bulk',
                  targetState: 'APPROVED',
                  autoStartReview: true,
                  label: `Start Review & Approve (${selectedCount})`,
                  tone: 'primary',
                })
              }
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-forest px-3.5 text-xs font-semibold text-cream hover:bg-forest-deep"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Approve Selected
            </button>

            {isOwnerAdmin && (
              <button
                type="button"
                onClick={() =>
                  setPendingAction({
                    mode: 'bulk',
                    targetState: 'PUBLISHED',
                    label: `Publish Approved (${selectedCount})`,
                    tone: 'primary',
                  })
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-forest/40 bg-white px-3 text-xs font-semibold text-forest hover:bg-forest/10"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                Publish Approved
              </button>
            )}
          </div>
        </div>
      )}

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
            <div className="flex items-center justify-between gap-2 border-b border-charcoal/12 bg-cream-surface/60 px-4 py-3 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
              <label className="inline-flex cursor-pointer items-center gap-2.5">
                {canReview && (
                  <input
                    type="checkbox"
                    checked={allOnPageChecked}
                    onChange={toggleSelectAllOnPage}
                    aria-label="Select all items on this page"
                    className="h-4 w-4 rounded border-charcoal/30 accent-forest"
                  />
                )}
                <span>Review Queue ({total})</span>
              </label>
              {canReview && total > 0 && !selectAllMatching && (
                <button
                  type="button"
                  onClick={() => setSelectAllMatching(true)}
                  className="text-[11px] font-semibold tracking-normal text-forest normal-case hover:underline"
                >
                  Select all {total}
                </button>
              )}
            </div>
            <ul className="divide-y divide-charcoal/10">
              {items.map((item) => {
                const isSelected = item.productId === selected?.productId;
                const isChecked = selectAllMatching || checkedIds.has(item.productId);
                return (
                  <li
                    key={item.productId}
                    className={`flex items-start gap-2.5 px-4 py-3.5 transition-colors ${
                      isSelected ? 'bg-forest/8 ring-1 ring-inset ring-forest/30' : 'hover:bg-cream'
                    }`}
                  >
                    {canReview && (
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleItemChecked(item.productId)}
                        aria-label={`Select ${item.name}`}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-charcoal/30 accent-forest"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.productId)}
                      className="min-w-0 flex-1 text-left"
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
                              mode: 'single',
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
                                mode: 'single',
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
                                mode: 'single',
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
                                mode: 'single',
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
                              mode: 'single',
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
                              mode: 'single',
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
          pendingAction?.mode === 'bulk'
            ? `Apply "${pendingAction.targetState}" to ${
                selectAllMatching
                  ? `all ${total} matching products`
                  : `${selectedCount} selected product${selectedCount === 1 ? '' : 's'}`
              }? Only items in an eligible state will be transitioned.`
            : pendingAction?.item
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
