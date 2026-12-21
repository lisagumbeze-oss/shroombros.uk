import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Eye,
  FileSearch,
  Pencil,
  Plus,
  Power,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminPagination,
} from '../../../components/admin/AdminTableControls';
import { ConfirmDialog } from '../../../components/admin/ConfirmDialog';
import {
  AvailabilityTag,
  formatGbp,
  formatUtcTimestamp,
  WorkflowStatusTag,
} from '../../../components/admin/StatusBadge';
import { useToast } from '../../../components/admin/ToastProvider';
import {
  archiveAdminProductRequest,
  bulkTransitionAdminReviewsRequest,
  createAdminProductRequest,
  deleteAdminProductRequest,
  fetchAdminCategories,
  fetchAdminProducts,
  toggleAdminProductStatusRequest,
  transitionAdminProductRequest,
  updateAdminProductRequest,
  type AdminCategoryItem,
  type AdminPrincipal,
  type AdminProductInput,
  type AdminProductItem,
  type AdminProductVariant,
} from '../../../services/adminClient';
import type { GovernanceWorkflowState, ProductAvailability } from '../../../shared/types';

const IMAGE_PRESETS = [
  {
    label: 'Canvas Tote Photo',
    url: '/src/assets/images/merch_canvas_tote_1796660643895.jpg',
    alt: 'Unbleached organic cotton canvas tote bag',
  },
  {
    label: 'Stoneware Mug Photo',
    url: '/src/assets/images/merch_stoneware_mug_1796660643507.jpg',
    alt: 'Speckled cream and forest green stoneware mug',
  },
  {
    label: 'Field Notebook Photo',
    url: '/src/assets/images/merch_field_notebook_1796660644748.jpg',
    alt: 'Forest green linen-bound hardcover field notebook',
  },
  {
    label: 'Botanical Tee Photo',
    url: '/src/assets/images/merch_botanical_tee_1796660644754.jpg',
    alt: 'Heavyweight muted sage organic cotton t-shirt',
  },
  {
    label: 'Kraft Gift Set Photo',
    url: '/src/assets/images/editorial_studio_craft_1796660645131.jpg',
    alt: 'Recycled kraft gift presentation set and twine',
  },
];

function slugifyName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 100);
}

interface AdminProductsViewProps {
  principal: AdminPrincipal;
  onNavigate?: (path: string) => void;
}

export function AdminProductsView({ principal, onNavigate }: AdminProductsViewProps) {
  const { notify } = useToast();
  const canManageCatalogue =
    principal.role === 'OWNER_ADMIN' || principal.role === 'CATALOGUE_MANAGER';
  const canReview =
    principal.role === 'OWNER_ADMIN' || principal.role === 'COMPLIANCE_REVIEWER';
  const isOwnerAdmin = principal.role === 'OWNER_ADMIN';

  const [items, setItems] = useState<AdminProductItem[]>([]);
  const [categories, setCategories] = useState<AdminCategoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [includeArchived, setIncludeArchived] = useState(false);

  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [selectAllMatching, setSelectAllMatching] = useState(false);
  const [bulkAction, setBulkAction] = useState<{
    targetState: GovernanceWorkflowState;
    autoStartReview?: boolean;
    label: string;
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editorMode, setEditorMode] = useState<'create' | 'edit' | null>(null);
  const [editingProduct, setEditingProduct] = useState<AdminProductItem | null>(null);
  const [previewProduct, setPreviewProduct] = useState<AdminProductItem | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<AdminProductItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminProductItem | null>(null);
  const [publishTarget, setPublishTarget] = useState<AdminProductItem | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetchAdminProducts({
          q: query,
          categoryId: categoryFilter,
          status: statusFilter,
          includeArchived,
          page,
          limit: 15,
        }),
        fetchAdminCategories(),
      ]);
      setItems(prodRes.items);
      setTotal(prodRes.total);
      setCategories(catRes.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch products.');
    } finally {
      setLoading(false);
    }
  }, [query, categoryFilter, statusFilter, includeArchived, page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setEditorMode('create');
  };

  const openEditModal = (product: AdminProductItem) => {
    setEditingProduct(product);
    setEditorMode('edit');
  };

  const pageIds = items.filter((i) => !i.archived).map((i) => i.id);
  const allOnPageChecked =
    pageIds.length > 0 && pageIds.every((id) => selectAllMatching || checkedIds.has(id));
  const selectedCount = selectAllMatching ? total : checkedIds.size;

  const toggleItemChecked = (id: string) => {
    setSelectAllMatching(false);
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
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

  const handleBulkConfirm = async (reason: string) => {
    if (!bulkAction) return;
    setActionBusy(true);
    try {
      const res = await bulkTransitionAdminReviewsRequest({
        ...(selectAllMatching
          ? {
              selectAllMatching: {
                q: query,
                status: statusFilter,
                categoryId: categoryFilter,
              },
            }
          : { productIds: Array.from(checkedIds) }),
        targetState: bulkAction.targetState,
        autoStartReview: bulkAction.autoStartReview,
        reason,
      });
      notify({
        tone: 'success',
        title: `Updated ${res.updatedCount} product${res.updatedCount === 1 ? '' : 's'} to ${res.targetState}`,
        detail:
          res.skippedCount > 0
            ? `${res.skippedCount} item(s) were skipped because their current state was not eligible.`
            : 'All selected products updated and recorded in audit history.',
      });
      setBulkAction(null);
      clearSelection();
      await loadData();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Bulk action failed',
        detail: err instanceof Error ? err.message : 'Unable to apply bulk transition.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handlePublishConfirm = async (reason: string) => {
    if (!publishTarget) return;
    setActionBusy(true);
    try {
      await transitionAdminProductRequest(publishTarget.id, 'PUBLISHED', reason);
      notify({
        tone: 'success',
        title: 'Product published to storefront',
        detail: `${publishTarget.name} is now live in the public GBP catalogue.`,
      });
      setPublishTarget(null);
      await loadData();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Publication blocked',
        detail: err instanceof Error ? err.message : 'Failed to publish product.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleArchiveConfirm = async (reason: string) => {
    if (!archiveTarget) return;
    setActionBusy(true);
    try {
      await archiveAdminProductRequest(archiveTarget.id, reason);
      notify({
        tone: 'success',
        title: 'Product archived',
        detail: `${archiveTarget.name} has been archived and excluded from public listings.`,
      });
      setArchiveTarget(null);
      await loadData();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Archive failed',
        detail: err instanceof Error ? err.message : 'Failed to archive product.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleActiveStatus = async (item: AdminProductItem) => {
    const activate = item.workflowState !== 'PUBLISHED';
    setActionBusy(true);
    try {
      const res = await toggleAdminProductStatusRequest(
        item.id,
        activate,
        activate
          ? `Reactivated ${item.name} onto public storefront.`
          : `Deactivated ${item.name} from public storefront.`
      );
      notify({
        tone: 'success',
        title: res.workflowState === 'PUBLISHED' ? 'Product active on storefront' : 'Product suspended',
        detail: `${item.name} workflow state is now ${res.workflowState}.`,
      });
      await loadData();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Status change failed',
        detail: err instanceof Error ? err.message : 'Unable to update product active status.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteConfirm = async (reason: string) => {
    if (!deleteTarget) return;
    setActionBusy(true);
    try {
      await deleteAdminProductRequest(deleteTarget.id, reason);
      notify({
        tone: 'success',
        title: 'Product permanently deleted',
        detail: `${deleteTarget.name} (${deleteTarget.sku}) has been deleted from the catalogue.`,
      });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Delete failed',
        detail: err instanceof Error ? err.message : 'Failed to delete product.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-lg border border-charcoal/12 bg-paper p-4 lg:flex-row lg:items-center lg:justify-between">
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
              placeholder="Search name or SKU..."
              aria-label="Search products"
              className="min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream pr-3 pl-9 text-sm text-charcoal placeholder:text-charcoal-muted"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
              clearSelection();
            }}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
          >
            <option value="ALL">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by workflow status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
              clearSelection();
            }}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
          >
            <option value="ALL">All Workflow States</option>
            {(
              [
                'PENDING_REVIEW',
                'UNDER_REVIEW',
                'NEEDS_MORE_INFORMATION',
                'APPROVED',
                'PUBLISHED',
                'REJECTED',
                'SUSPENDED',
              ] as GovernanceWorkflowState[]
            ).map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>

          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-charcoal/15 bg-cream px-3 text-xs font-medium text-charcoal">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => {
                setIncludeArchived(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 accent-forest"
            />
            Show Archived
          </label>
        </div>

        {canManageCatalogue && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/admin/acquisition')}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-forest/35 bg-cream px-4 text-sm font-medium text-forest-deep whitespace-nowrap hover:bg-cream-surface"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Import Products
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-forest px-4 text-sm font-medium text-cream whitespace-nowrap hover:bg-forest-deep"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Product Draft
            </button>
          </div>
        )}
      </div>

      {canReview && selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-forest/30 bg-forest/8 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold text-charcoal">
              {selectAllMatching
                ? `All ${total} matching products selected`
                : `${selectedCount} product${selectedCount === 1 ? '' : 's'} selected`}
            </span>
            {!selectAllMatching && allOnPageChecked && total > items.length && (
              <button
                type="button"
                onClick={() => setSelectAllMatching(true)}
                className="font-semibold text-forest underline underline-offset-4 hover:text-forest-deep"
              >
                Select all {total} matching products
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
                setBulkAction({
                  targetState: 'UNDER_REVIEW',
                  label: `Start Review (${selectedCount})`,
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
                setBulkAction({
                  targetState: 'APPROVED',
                  autoStartReview: true,
                  label: `Approve Selected (${selectedCount})`,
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
                  setBulkAction({
                    targetState: 'PUBLISHED',
                    label: `Publish Approved (${selectedCount})`,
                  })
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-forest/40 bg-white px-3 text-xs font-semibold text-forest hover:bg-forest/10"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Publish Approved
              </button>
            )}
          </div>
        </div>
      )}

      {loading && items.length === 0 ? (
        <AdminLoadingState label="Loading product catalogue..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState message={error} onRetry={loadData} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No matching products found"
          description="Try clearing your search filters or create a new draft product in PENDING_REVIEW."
          action={
            canManageCatalogue ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="min-h-[40px] rounded-md bg-forest px-4 text-xs font-medium text-cream hover:bg-forest-deep"
              >
                Create Product Draft
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  {canReview && (
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={allOnPageChecked}
                        onChange={toggleSelectAllOnPage}
                        aria-label="Select all products on this page"
                        className="h-4 w-4 cursor-pointer rounded border-charcoal/30 accent-forest"
                      />
                    </th>
                  )}
                  <th className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span>Product &amp; SKU</span>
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
                  </th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">GBP Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Governance State</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {items.map((item) => {
                  const primaryAvail = item.variants[0]?.availability ?? 'OUT_OF_STOCK';
                  const isChecked = selectAllMatching || checkedIds.has(item.id);
                  return (
                    <tr key={item.id} className="hover:bg-cream/60">
                      {canReview && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            disabled={item.archived}
                            checked={!item.archived && isChecked}
                            onChange={() => toggleItemChecked(item.id)}
                            aria-label={`Select ${item.name}`}
                            className="h-4 w-4 cursor-pointer rounded border-charcoal/30 accent-forest disabled:opacity-40"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {item.images[0] ? (
                            <img
                              src={item.images[0].url}
                              alt={item.images[0].alt}
                              className="h-11 w-11 shrink-0 rounded border border-charcoal/15 object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-charcoal/15 bg-cream-surface font-mono text-[10px] text-charcoal-muted">
                              NO IMG
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-charcoal">{item.name}</p>
                            <p className="font-mono text-xs text-charcoal-muted">{item.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-charcoal">
                        {item.categoryName}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-charcoal">
                          {formatGbp(item.salePriceGbp ?? item.priceGbp)}
                        </span>
                        {item.salePriceGbp !== null && (
                          <span className="ml-1.5 text-charcoal-muted line-through">
                            {formatGbp(item.priceGbp)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span className="font-mono text-xs font-semibold text-charcoal tabular-nums">
                            {item.totalStock} units
                          </span>
                          <AvailabilityTag availability={primaryAvail} archived={item.archived} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <WorkflowStatusTag state={item.workflowState} />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-charcoal-muted whitespace-nowrap tabular-nums">
                        {formatUtcTimestamp(item.updatedAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewProduct(item)}
                            title="Preview product details"
                            aria-label={`Preview ${item.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-charcoal/15 bg-cream text-charcoal hover:bg-cream-surface"
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </button>

                          {canManageCatalogue && !item.archived && (
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              title="Edit product"
                              aria-label={`Edit ${item.name}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded border border-charcoal/15 bg-cream text-charcoal hover:bg-cream-surface"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}

                          {isOwnerAdmin &&
                            !item.archived &&
                            item.workflowState === 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => setPublishTarget(item)}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded bg-forest px-2.5 text-xs font-medium text-cream whitespace-nowrap hover:bg-forest-deep"
                              >
                                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                                Publish
                              </button>
                            )}

                          {!isOwnerAdmin &&
                            canManageCatalogue &&
                            !item.archived &&
                            item.workflowState === 'APPROVED' && (
                              <span
                                title="Only OWNER_ADMIN can publish approved products"
                                className="inline-flex min-h-[36px] items-center rounded border border-charcoal/15 bg-cream-surface px-2 text-[11px] font-medium text-charcoal-muted whitespace-nowrap"
                              >
                                Owner Publish
                              </span>
                            )}

                          {canManageCatalogue &&
                            !item.archived &&
                            (item.workflowState === 'PUBLISHED' || item.workflowState === 'SUSPENDED') && (
                              <button
                                type="button"
                                disabled={actionBusy}
                                onClick={() => void handleToggleActiveStatus(item)}
                                title={
                                  item.workflowState === 'PUBLISHED'
                                    ? 'Deactivate (suspend from storefront)'
                                    : 'Reactivate product'
                                }
                                aria-label={
                                  item.workflowState === 'PUBLISHED'
                                    ? `Suspend ${item.name}`
                                    : `Activate ${item.name}`
                                }
                                className={`inline-flex min-h-[36px] items-center gap-1 rounded border px-2 text-xs font-medium whitespace-nowrap ${
                                  item.workflowState === 'PUBLISHED'
                                    ? 'border-ochre-dark/40 bg-ochre/15 text-charcoal hover:bg-ochre/25'
                                    : 'border-forest/35 bg-cream text-forest-deep hover:bg-cream-surface'
                                }`}
                              >
                                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                                {item.workflowState === 'PUBLISHED' ? 'Suspend' : 'Activate'}
                              </button>
                            )}

                          {canManageCatalogue &&
                            !item.archived &&
                            item.workflowState !== 'PUBLISHED' && (
                              <button
                                type="button"
                                onClick={() => setArchiveTarget(item)}
                                title="Archive product"
                                aria-label={`Archive ${item.name}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded border border-red-800/25 bg-cream text-red-800 hover:bg-red-50"
                              >
                                <Archive className="h-4 w-4" aria-hidden="true" />
                              </button>
                            )}

                          {isOwnerAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              title="Delete product"
                              aria-label={`Delete ${item.name}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded border border-red-800/35 bg-red-50 text-red-900 hover:bg-red-100"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <AdminPagination page={page} limit={15} total={total} onPageChange={setPage} />
        </div>
      )}

      {editorMode && (
        <ProductEditorModal
          mode={editorMode}
          isOwnerAdmin={isOwnerAdmin}
          initialProduct={editingProduct}
          categories={categories}
          onClose={() => {
            setEditorMode(null);
            setEditingProduct(null);
          }}
          onSaved={async (msg) => {
            setEditorMode(null);
            setEditingProduct(null);
            notify({ tone: 'success', title: msg.title, detail: msg.detail });
            await loadData();
          }}
        />
      )}

      {previewProduct && (
        <ProductPreviewModal
          product={previewProduct}
          onClose={() => setPreviewProduct(null)}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(bulkAction)}
        title={bulkAction ? bulkAction.label : 'Confirm Bulk Action'}
        description={
          bulkAction
            ? `Apply "${bulkAction.targetState}" to ${
                selectAllMatching
                  ? `all ${total} matching products`
                  : `${selectedCount} selected product${selectedCount === 1 ? '' : 's'}`
              }? Only items in an eligible workflow state will be transitioned.`
            : ''
        }
        confirmLabel={bulkAction?.label ?? 'Confirm'}
        requireReason
        reasonLabel="Compliance Audit Reason"
        reasonPlaceholder="Document review verification or publication rationale (min 8 chars)..."
        busy={actionBusy}
        onCancel={() => setBulkAction(null)}
        onConfirm={handleBulkConfirm}
      />

      <ConfirmDialog
        isOpen={Boolean(publishTarget)}
        title="Publish Approved Product"
        description={
          publishTarget
            ? `Publish "${publishTarget.name}" (${publishTarget.sku}) to the public UK storefront catalogue? Only manually approved products can be published.`
            : ''
        }
        confirmLabel="Confirm Publish"
        requireReason
        reasonLabel="Publication Note"
        reasonPlaceholder="e.g. Verified UK retail copy, stock count, and imagery ready for launch."
        busy={actionBusy}
        onCancel={() => setPublishTarget(null)}
        onConfirm={handlePublishConfirm}
      />

      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        title="Archive Product Listing"
        description={
          archiveTarget
            ? `Archive "${archiveTarget.name}" (${archiveTarget.sku})? Archived items are excluded from the active storefront and catalogue.`
            : ''
        }
        confirmLabel="Archive Product"
        tone="danger"
        requireReason
        reasonMinLength={5}
        reasonLabel="Archive Reason"
        reasonPlaceholder="e.g. Discontinued seasonal merchandise batch."
        busy={actionBusy}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={handleArchiveConfirm}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Permanently Delete Product"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}" (${deleteTarget.sku}) permanently from the product catalogue? This removes its variants, images, and inventory rows and writes an immutable deletion audit entry.`
            : ''
        }
        confirmLabel="Delete Product"
        tone="danger"
        requireReason
        reasonMinLength={5}
        reasonLabel="Deletion Reason"
        reasonPlaceholder="e.g. Duplicate listing or withdrawn test item."
        busy={actionBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}

interface VariantDraftRow {
  id?: string;
  sku: string;
  label: string;
  optionName: string;
  optionValue: string;
  priceGbp: string;
  salePriceGbp: string;
  quantity: string;
  lowStockThreshold: string;
  availability: ProductAvailability;
}

function makeDefaultVariantDraft(baseSku: string): VariantDraftRow {
  const cleanSku = (baseSku || 'SB-ITEM').trim().toUpperCase();
  return {
    sku: `${cleanSku}-STD`,
    label: 'Standard',
    optionName: 'Edition',
    optionValue: 'Standard',
    priceGbp: '',
    salePriceGbp: '',
    quantity: '10',
    lowStockThreshold: '5',
    availability: 'IN_STOCK',
  };
}

function ProductEditorModal({
  mode,
  isOwnerAdmin,
  initialProduct,
  categories,
  onClose,
  onSaved,
}: {
  mode: 'create' | 'edit';
  isOwnerAdmin: boolean;
  initialProduct: AdminProductItem | null;
  categories: AdminCategoryItem[];
  onClose: () => void;
  onSaved: (msg: { title: string; detail: string }) => void;
}) {
  const [name, setName] = useState(initialProduct?.name ?? '');
  const [slug, setSlug] = useState(initialProduct?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [sku, setSku] = useState(initialProduct?.sku ?? '');
  const [categoryId, setCategoryId] = useState(
    initialProduct?.categoryId ?? categories[0]?.id ?? ''
  );
  const [subtitle, setSubtitle] = useState(initialProduct?.subtitle ?? '');
  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [materials, setMaterials] = useState(initialProduct?.materialsAndComposition ?? '');
  const [enquiryOnly, setEnquiryOnly] = useState(
    initialProduct ? Boolean(initialProduct.enquiryOnly || initialProduct.priceGbp === null) : false
  );
  const [priceGbp, setPriceGbp] = useState(
    initialProduct
      ? initialProduct.priceGbp !== null
        ? String(initialProduct.priceGbp)
        : ''
      : '24.00'
  );
  const [salePriceGbp, setSalePriceGbp] = useState(
    initialProduct?.salePriceGbp !== null && initialProduct?.salePriceGbp !== undefined
      ? String(initialProduct.salePriceGbp)
      : ''
  );
  const [imageUrl, setImageUrl] = useState(
    initialProduct?.images[0]?.url ?? IMAGE_PRESETS[0].url
  );
  const [imageAlt, setImageAlt] = useState(
    initialProduct?.images[0]?.alt ?? IMAGE_PRESETS[0].alt
  );
  const [variantsDraft, setVariantsDraft] = useState<VariantDraftRow[]>(() => {
    if (initialProduct) {
      return initialProduct.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        label: v.label,
        optionName: v.optionName,
        optionValue: v.optionValue,
        priceGbp: v.priceGbp !== null ? String(v.priceGbp) : '',
        salePriceGbp: v.salePriceGbp !== null && v.salePriceGbp !== undefined ? String(v.salePriceGbp) : '',
        quantity: String(v.quantity),
        lowStockThreshold: String(v.lowStockThreshold),
        availability: v.availability,
      }));
    }
    return [makeDefaultVariantDraft('')];
  });
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(initialProduct?.seoDescription ?? '');
  const [featured, setFeatured] = useState(initialProduct?.featured ?? false);
  const [publishNow, setPublishNow] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, onClose]);

  const willResetReview =
    mode === 'edit' &&
    initialProduct &&
    (initialProduct.workflowState === 'APPROVED' ||
      initialProduct.workflowState === 'PUBLISHED') &&
    (name.trim() !== initialProduct.name ||
      sku.trim().toUpperCase() !== initialProduct.sku ||
      categoryId !== initialProduct.categoryId ||
      description.trim() !== initialProduct.description ||
      materials.trim() !== initialProduct.materialsAndComposition);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugTouched) {
      setSlug(slugifyName(val));
    }
  };

  const handleAddVariant = () => {
    const index = variantsDraft.length + 1;
    const baseSku = sku.trim().toUpperCase() || 'SB-ITEM';
    setVariantsDraft((prev) => [
      ...prev,
      {
        sku: `${baseSku}-V${index}`,
        label: `Option ${index}`,
        optionName: prev[0]?.optionName ?? 'Size',
        optionValue: `Option ${index}`,
        priceGbp: enquiryOnly ? '' : priceGbp,
        salePriceGbp: '',
        quantity: '10',
        lowStockThreshold: '5',
        availability: 'IN_STOCK',
      },
    ]);
  };

  const handleUpdateVariant = (index: number, patch: Partial<VariantDraftRow>) => {
    setVariantsDraft((prev) => prev.map((v, idx) => (idx === index ? { ...v, ...patch } : v)));
  };

  const handleRemoveVariant = (index: number) => {
    setVariantsDraft((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    const parsedParentPrice = enquiryOnly || priceGbp.trim() === '' ? null : Number(priceGbp);
    const parsedParentSale =
      enquiryOnly || salePriceGbp.trim() === '' ? null : Number(salePriceGbp);

    const mappedVariants: AdminProductVariant[] = variantsDraft.map((v, idx) => {
      const normalizedSku =
        v.sku.trim().toUpperCase() || `${sku.trim().toUpperCase()}-V${idx + 1}`;
      const vPrice = enquiryOnly
        ? null
        : v.priceGbp.trim() === ''
          ? parsedParentPrice
          : Number(v.priceGbp);
      const vSale = enquiryOnly
        ? null
        : v.salePriceGbp.trim() === ''
          ? parsedParentSale
          : Number(v.salePriceGbp);
      return {
        id: v.id,
        sku: normalizedSku,
        label: v.label.trim() || v.optionValue.trim() || 'Standard',
        optionName: v.optionName.trim() || 'Edition',
        optionValue: v.optionValue.trim() || v.label.trim() || 'Standard',
        priceGbp: vPrice,
        salePriceGbp: vSale,
        quantity: Math.max(0, Math.floor(Number(v.quantity) || 0)),
        lowStockThreshold: Math.max(0, Math.floor(Number(v.lowStockThreshold) || 5)),
        availability: v.availability,
      };
    });

    const payload: AdminProductInput = {
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      sku: sku.trim().toUpperCase(),
      categoryId,
      subtitle: subtitle.trim(),
      description: description.trim(),
      materialsAndComposition: materials.trim(),
      priceGbp: parsedParentPrice,
      salePriceGbp: parsedParentSale,
      enquiryOnly,
      publishNow: mode === 'create' && isOwnerAdmin && publishNow,
      seoTitle: seoTitle.trim() || `${name.trim()} | Shroom Bros UK`,
      seoDescription: seoDescription.trim() || subtitle.trim(),
      featured,
      images: imageUrl.trim()
        ? [{ url: imageUrl.trim(), alt: imageAlt.trim() || name.trim(), isPrimary: true }]
        : [],
      variants: mappedVariants,
      reason: reason.trim() || undefined,
    };

    try {
      if (mode === 'create') {
        await createAdminProductRequest(payload);
        onSaved({
          title: payload.publishNow ? 'Product published to storefront' : 'Draft product created',
          detail: payload.publishNow
            ? `${payload.name} is now live on the storefront.`
            : `${payload.name} entered PENDING_REVIEW. Human compliance approval is required before publication.`,
        });
      } else if (initialProduct) {
        const res = await updateAdminProductRequest(initialProduct.id, payload);
        onSaved({
          title: res.resetToPending
            ? 'Updated — returned to PENDING_REVIEW'
            : 'Product updated',
          detail: res.resetToPending
            ? 'Material compliance fields changed; re-review is required prior to publishing.'
            : `${payload.name} changes saved to Neon PostgreSQL.`,
        });
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-3 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-editor-title"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-charcoal/15 bg-paper shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-charcoal/12 px-6 py-4">
          <div>
            <h2
              id="product-editor-title"
              className="font-display text-xl font-semibold text-charcoal"
            >
              {mode === 'create' ? 'Create New Product Draft' : `Edit ${initialProduct?.name}`}
            </h2>
            <p className="text-xs text-charcoal-muted">
              Update metadata, multi-option variants, stock levels, GBP pricing, or storefront imagery.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded text-charcoal-muted hover:bg-cream-surface hover:text-charcoal"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm">
          {willResetReview && (
            <div className="flex items-start gap-2.5 rounded-md border border-ochre-dark/45 bg-ochre/15 p-3 text-xs text-charcoal">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-ochre-dark" aria-hidden="true" />
              <p>
                Editing material compliance fields (name, SKU, category, description, or
                materials/composition) on an Approved or Published product automatically returns it
                to <strong>PENDING_REVIEW</strong> for fresh reviewer verification.
              </p>
            </div>
          )}

          {formError && (
            <div role="alert" className="rounded-md border border-red-800/30 bg-red-50 p-3 text-xs text-red-900">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-name">
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-slug">
                URL Slug *
              </label>
              <input
                id="prod-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-sku">
                Primary SKU *
              </label>
              <input
                id="prod-sku"
                type="text"
                required
                placeholder="SB-MERCH-ITEM-001"
                value={sku}
                onChange={(e) => {
                  const nextSku = e.target.value.toUpperCase();
                  setSku(nextSku);
                  if (mode === 'create' && variantsDraft.length === 1 && !variantsDraft[0].id) {
                    handleUpdateVariant(0, { sku: `${nextSku || 'SB-ITEM'}-STD` });
                  }
                }}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-cat">
                Category *
              </label>
              <select
                id="prod-cat"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-subtitle">
              Short Summary / Subtitle *
            </label>
            <input
              id="prod-subtitle"
              type="text"
              required
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-desc">
              Full Retail Description *
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-materials">
              Materials, Ingredients &amp; Composition Disclosure *
            </label>
            <textarea
              id="prod-materials"
              rows={2}
              required
              value={materials}
              onChange={(e) => setMaterials(e.target.value)}
              placeholder="e.g. 100% unbleached GOTS-certified organic cotton canvas; non-ingestible lifestyle merchandise."
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>

          <div className="rounded-md border border-charcoal/12 bg-cream/60 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-charcoal uppercase tracking-wide">
                UK Retail Pricing
              </span>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-charcoal">
                <input
                  type="checkbox"
                  checked={enquiryOnly}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEnquiryOnly(checked);
                    if (checked) {
                      setPriceGbp('');
                      setSalePriceGbp('');
                    }
                  }}
                  className="h-4 w-4 accent-forest"
                />
                Price on Enquiry (hide checkout price until verified)
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-price">
                  GBP Price (£) {enquiryOnly ? '(Optional / Enquiry)' : '*'}
                </label>
                <input
                  id="prod-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required={!enquiryOnly}
                  disabled={enquiryOnly}
                  value={priceGbp}
                  onChange={(e) => setPriceGbp(e.target.value)}
                  placeholder={enquiryOnly ? 'Price on Enquiry' : '24.00'}
                  className="mt-1 w-full rounded-md border border-charcoal/20 bg-paper px-3 py-2 font-mono text-sm text-charcoal disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-sale">
                  Sale Price (£)
                </label>
                <input
                  id="prod-sale"
                  type="number"
                  step="0.01"
                  min="0"
                  disabled={enquiryOnly}
                  value={salePriceGbp}
                  onChange={(e) => setSalePriceGbp(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-md border border-charcoal/20 bg-paper px-3 py-2 font-mono text-sm text-charcoal disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* Multi-Variant & Inventory Editor */}
          <div className="rounded-md border border-charcoal/12 bg-cream/60 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-charcoal uppercase tracking-wide">
                  Product Variants &amp; Stock ({variantsDraft.length})
                </span>
                <p className="text-[11px] text-charcoal-muted">
                  Add size/colour options or leave 0 variants for archival enquiry prints.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddVariant}
                className="inline-flex min-h-[34px] items-center gap-1 rounded border border-forest/35 bg-paper px-2.5 text-xs font-medium text-forest-deep hover:bg-cream-surface"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Variant
              </button>
            </div>

            {variantsDraft.length === 0 ? (
              <p className="text-xs text-charcoal-muted">
                No child variants configured — storefront displays this as a single-item listing.
              </p>
            ) : (
              <div className="space-y-2.5">
                {variantsDraft.map((variant, idx) => (
                  <div
                    key={variant.id ?? `new-var-${idx}`}
                    className="grid grid-cols-1 gap-2.5 rounded border border-charcoal/12 bg-paper p-3 sm:grid-cols-6"
                  >
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-charcoal-muted">
                        Variant SKU *
                      </label>
                      <input
                        type="text"
                        required
                        value={variant.sku}
                        onChange={(e) =>
                          handleUpdateVariant(idx, { sku: e.target.value.toUpperCase() })
                        }
                        className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-2 py-1.5 font-mono text-xs text-charcoal uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-charcoal-muted">
                        Option Name
                      </label>
                      <input
                        type="text"
                        value={variant.optionName}
                        onChange={(e) =>
                          handleUpdateVariant(idx, { optionName: e.target.value })
                        }
                        placeholder="Size"
                        className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-2 py-1.5 text-xs text-charcoal"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-charcoal-muted">
                        Label / Value
                      </label>
                      <input
                        type="text"
                        value={variant.label}
                        onChange={(e) =>
                          handleUpdateVariant(idx, {
                            label: e.target.value,
                            optionValue: e.target.value,
                          })
                        }
                        placeholder="Medium"
                        className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-2 py-1.5 text-xs text-charcoal"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-charcoal-muted">
                        GBP (£)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        disabled={enquiryOnly}
                        value={variant.priceGbp}
                        onChange={(e) =>
                          handleUpdateVariant(idx, { priceGbp: e.target.value })
                        }
                        placeholder={enquiryOnly ? 'Enquiry' : priceGbp || 'Inherit'}
                        className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-2 py-1.5 font-mono text-xs text-charcoal disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-charcoal-muted">
                        Stock Qty
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={variant.quantity}
                        onChange={(e) =>
                          handleUpdateVariant(idx, { quantity: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-2 py-1.5 font-mono text-xs text-charcoal"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold text-charcoal-muted">
                        Availability
                      </label>
                      <select
                        value={variant.availability}
                        onChange={(e) =>
                          handleUpdateVariant(idx, {
                            availability: e.target.value as ProductAvailability,
                          })
                        }
                        className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-2 py-1.5 text-xs text-charcoal"
                      >
                        <option value="IN_STOCK">IN_STOCK</option>
                        <option value="LOW_STOCK">LOW_STOCK</option>
                        <option value="OUT_OF_STOCK">OUT_OF_STOCK</option>
                        <option value="DEMO_ONLY">DEMO_ONLY</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-charcoal-muted">
                        Low-Stock Alert
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={variant.lowStockThreshold}
                        onChange={(e) =>
                          handleUpdateVariant(idx, { lowStockThreshold: e.target.value })
                        }
                        className="mt-1 w-full rounded border border-charcoal/20 bg-cream px-2 py-1.5 font-mono text-xs text-charcoal"
                      />
                    </div>
                    <div className="flex items-end justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(idx)}
                        className="inline-flex h-[32px] items-center gap-1 rounded border border-red-800/30 bg-red-50 px-2.5 text-[11px] font-medium text-red-900 hover:bg-red-100"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-img">
                Primary Image URL / Asset Path
              </label>
              <div className="mt-1 flex items-center gap-2.5">
                {imageUrl.trim() ? (
                  <img
                    src={imageUrl.trim()}
                    alt={imageAlt || name || 'Preview'}
                    className="h-11 w-11 shrink-0 rounded border border-charcoal/15 object-cover"
                  />
                ) : null}
                <input
                  id="prod-img"
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-xs text-charcoal"
                />
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setImageUrl(preset.url);
                      setImageAlt(preset.alt);
                    }}
                    className="rounded border border-charcoal/15 bg-cream-surface px-2 py-0.5 text-[11px] text-charcoal hover:border-forest"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-img-alt">
                Image Alt Text
              </label>
              <input
                id="prod-img-alt"
                type="text"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
              <div className="mt-3 flex flex-col gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-charcoal">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-forest"
                  />
                  Mark as Featured Storefront Listing
                </label>

                {mode === 'create' && isOwnerAdmin && (
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-forest-deep">
                    <input
                      type="checkbox"
                      checked={publishNow}
                      onChange={(e) => setPublishNow(e.target.checked)}
                      className="h-4 w-4 accent-forest"
                    />
                    Publish immediately to live storefront (OWNER_ADMIN)
                  </label>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-seo-title">
                SEO Title
              </label>
              <input
                id="prod-seo-title"
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Defaults to Product Name | Shroom Bros UK"
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-seo-desc">
                SEO Meta Description
              </label>
              <input
                id="prod-seo-desc"
                type="text"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Defaults to short summary"
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="prod-reason">
              Audit / Change Note
            </label>
            <input
              id="prod-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional summary recorded in the governance audit log"
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-charcoal/12 bg-cream-surface/40 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-[42px] rounded-md border border-charcoal/20 bg-paper px-4 text-sm font-medium text-charcoal hover:bg-cream-surface"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-forest px-5 text-sm font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {saving
              ? 'Saving...'
              : mode === 'create'
                ? publishNow && isOwnerAdmin
                  ? 'Create & Publish Product'
                  : 'Save Draft (PENDING_REVIEW)'
                : 'Save Product Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}

function ProductPreviewModal({
  product,
  onClose,
}: {
  product: AdminProductItem;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-preview-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-charcoal/15 bg-paper p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-charcoal/12 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <WorkflowStatusTag state={product.workflowState} />
              <span className="font-mono text-xs text-charcoal-muted">{product.sku}</span>
            </div>
            <h2
              id="product-preview-title"
              className="mt-2 font-display text-2xl font-semibold text-charcoal"
            >
              {product.name}
            </h2>
            <p className="mt-0.5 text-sm text-charcoal-muted">{product.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product preview"
            className="inline-flex h-10 w-10 items-center justify-center rounded text-charcoal-muted hover:bg-cream-surface hover:text-charcoal"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            {product.images[0] ? (
              <img
                src={product.images[0].url}
                alt={product.images[0].alt}
                className="aspect-[4/3] w-full rounded border border-charcoal/15 object-cover"
              />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center rounded border border-charcoal/15 bg-cream-surface font-mono text-xs text-charcoal-muted">
                No Image
              </div>
            )}
            <dl className="mt-3 space-y-1.5 rounded border border-charcoal/12 bg-cream p-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-charcoal-muted">Retail GBP</dt>
                <dd className="font-mono font-semibold text-charcoal">
                  {formatGbp(product.priceGbp)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-charcoal-muted">Total Stock</dt>
                <dd className="font-mono font-semibold text-charcoal">{product.totalStock}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-charcoal-muted">SEO Indexing</dt>
                <dd className="font-mono text-charcoal">
                  {product.seoNoIndex ? 'noindex' : 'indexable'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="space-y-4 sm:col-span-2">
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Description
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-charcoal">{product.description}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                Materials &amp; Composition
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-charcoal">
                {product.materialsAndComposition}
              </p>
            </div>
            {product.review && (
              <div className="rounded border border-charcoal/12 bg-cream p-3 text-xs">
                <p className="font-semibold text-charcoal">Latest Compliance Review Record</p>
                <p className="mt-1 text-charcoal-muted">
                  Eligibility Verified: {product.review.legalEligibilityVerified ? 'Yes' : 'No'} ·
                  Controlled Substance Cleared:{' '}
                  {product.review.controlledSubstanceCleared ? 'Yes' : 'No'}
                </p>
                {product.review.reviewNotes && (
                  <p className="mt-1 text-charcoal">{product.review.reviewNotes}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
