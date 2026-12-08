import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from '../../../components/admin/AdminTableControls';
import { formatUtcTimestamp } from '../../../components/admin/StatusBadge';
import { useToast } from '../../../components/admin/ToastProvider';
import {
  createAdminCategoryRequest,
  deleteAdminCategoryRequest,
  fetchAdminCategories,
  updateAdminCategoryRequest,
  type AdminCategoryItem,
  type AdminPrincipal,
} from '../../../services/adminClient';

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function AdminCategoriesView({ principal }: { principal: AdminPrincipal }) {
  const { notify } = useToast();
  const canEdit = principal.role === 'OWNER_ADMIN' || principal.role === 'CATALOGUE_MANAGER';

  const [categories, setCategories] = useState<AdminCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<AdminCategoryItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<AdminCategoryItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminCategories();
      setCategories(res.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleToggleActive = async (cat: AdminCategoryItem) => {
    try {
      await updateAdminCategoryRequest(cat.id, {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        sortOrder: cat.sortOrder,
        active: !cat.active,
      });
      notify({
        tone: 'success',
        title: !cat.active ? 'Category activated' : 'Category deactivated',
        detail: `${cat.name} visibility updated.`,
      });
      await load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Category update failed',
        detail: err instanceof Error ? err.message : 'Unable to update category.',
      });
    }
  };

  if (loading && categories.length === 0) {
    return <AdminLoadingState label="Loading product categories..." />;
  }

  if (error && categories.length === 0) {
    return <AdminErrorState message={error} onRetry={load} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4">
        <p className="text-xs text-charcoal-muted">
          Categories containing existing products cannot be deleted unless products are reassigned
          to another active category.
        </p>
        {canEdit && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-forest px-4 text-sm font-medium text-cream whitespace-nowrap hover:bg-forest-deep"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Category
          </button>
        )}
      </div>

      {categories.length === 0 ? (
        <AdminEmptyState
          title="No categories configured"
          description="Create product categories to organise storefront merchandise."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Category Name</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-cream/60">
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted tabular-nums">
                      {cat.sortOrder}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-charcoal">{cat.name}</p>
                      {cat.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-charcoal-muted">
                          {cat.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted">{cat.slug}</td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-charcoal tabular-nums">
                      {cat.productCount}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => handleToggleActive(cat)}
                        className={`rounded border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                          cat.active
                            ? 'border-forest/30 bg-forest/10 text-forest-deep'
                            : 'border-charcoal/20 bg-cream-surface text-charcoal-muted'
                        }`}
                      >
                        {cat.active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted whitespace-nowrap tabular-nums">
                      {formatUtcTimestamp(cat.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canEdit && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditing(cat)}
                            aria-label={`Edit ${cat.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-charcoal/15 bg-cream text-charcoal hover:bg-cream-surface"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(cat)}
                            aria-label={`Delete ${cat.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded border border-red-800/25 bg-cream text-red-800 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(creating || editing) && (
        <CategoryFormModal
          initial={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={async (msg) => {
            setCreating(false);
            setEditing(null);
            notify({ tone: 'success', title: msg });
            await load();
          }}
        />
      )}

      {deleting && (
        <CategoryDeleteModal
          target={deleting}
          allCategories={categories.filter((c) => c.id !== deleting.id)}
          onClose={() => setDeleting(null)}
          onDeleted={async (msg) => {
            setDeleting(null);
            notify({ tone: 'success', title: msg });
            await load();
          }}
        />
      )}
    </div>
  );
}

function CategoryFormModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: AdminCategoryItem | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugEdited, setSlugEdited] = useState(Boolean(initial));
  const [description, setDescription] = useState(initial?.description ?? '');
  const [sortOrder, setSortOrder] = useState(String(initial?.sortOrder ?? 10));
  const [active, setActive] = useState(initial?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        description: description.trim(),
        sortOrder: Math.max(0, Math.floor(Number(sortOrder) || 0)),
        active,
      };
      if (initial) {
        await updateAdminCategoryRequest(initial.id, payload);
        onSaved(`Category "${payload.name}" updated.`);
      } else {
        await createAdminCategoryRequest(payload);
        onSaved(`Category "${payload.name}" created.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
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
        className="w-full max-w-md rounded-lg border border-charcoal/15 bg-paper p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-charcoal/12 pb-3">
          <h2 className="font-display text-lg font-semibold text-charcoal">
            {initial ? `Edit Category: ${initial.name}` : 'Create Product Category'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded text-charcoal-muted hover:bg-cream-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          {error && (
            <p className="rounded border border-red-800/30 bg-red-50 p-2.5 text-xs text-red-900">
              {error}
            </p>
          )}
          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="cat-name">
              Name *
            </label>
            <input
              id="cat-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugEdited) setSlug(slugify(e.target.value));
              }}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="cat-slug">
              Slug *
            </label>
            <input
              id="cat-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(e.target.value);
              }}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="cat-desc">
              Description
            </label>
            <textarea
              id="cat-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="cat-order">
                Sort Order
              </label>
              <input
                id="cat-order"
                type="number"
                min="0"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal"
              />
            </div>
            <label className="mt-6 flex items-center gap-2 text-xs font-medium text-charcoal">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 accent-forest"
              />
              Category Active
            </label>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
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
            {saving ? 'Saving...' : 'Save Category'}
          </button>
        </div>
      </form>
    </div>
  );
}

function CategoryDeleteModal({
  target,
  allCategories,
  onClose,
  onDeleted,
}: {
  target: AdminCategoryItem;
  allCategories: AdminCategoryItem[];
  onClose: () => void;
  onDeleted: (msg: string) => void;
}) {
  const [reassignTo, setReassignTo] = useState(allCategories[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsReassignment = target.productCount > 0;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await deleteAdminCategoryRequest(
        target.id,
        needsReassignment ? reassignTo : undefined
      );
      onDeleted(
        res.reassignedCount > 0
          ? `Deleted "${target.name}" after reassigning ${res.reassignedCount} product(s).`
          : `Deleted category "${target.name}".`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleConfirm}
        className="w-full max-w-md rounded-lg border border-charcoal/15 bg-paper p-6 shadow-2xl"
      >
        <h2 className="font-display text-lg font-semibold text-charcoal">
          Delete Category: {target.name}
        </h2>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          {needsReassignment
            ? `This category currently has ${target.productCount} assigned product(s). Select a target category to reassign them before deletion.`
            : 'This category is currently empty and can be safely deleted.'}
        </p>

        {error && (
          <p className="mt-3 rounded border border-red-800/30 bg-red-50 p-2.5 text-xs text-red-900">
            {error}
          </p>
        )}

        {needsReassignment && (
          <div className="mt-4">
            <label
              htmlFor="reassign-cat"
              className="block text-xs font-semibold text-charcoal uppercase"
            >
              Reassign Products To *
            </label>
            <select
              id="reassign-cat"
              required
              value={reassignTo}
              onChange={(e) => setReassignTo(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            >
              {allCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.productCount} items)
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-paper px-4 text-sm font-medium text-charcoal hover:bg-cream-surface"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || (needsReassignment && !reassignTo)}
            className="min-h-[40px] rounded-md bg-red-800 px-4 text-sm font-medium text-cream hover:bg-red-900 disabled:opacity-60"
          >
            {busy ? 'Deleting...' : 'Delete Category'}
          </button>
        </div>
      </form>
    </div>
  );
}
