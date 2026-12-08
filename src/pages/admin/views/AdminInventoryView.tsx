import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Boxes, History, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminPagination,
} from '../../../components/admin/AdminTableControls';
import {
  AvailabilityTag,
  formatUtcTimestamp,
  WorkflowStatusTag,
} from '../../../components/admin/StatusBadge';
import { useToast } from '../../../components/admin/ToastProvider';
import {
  adjustInventoryRequest,
  fetchAdminInventory,
  type AdminInventoryAdjustment,
  type AdminInventoryItem,
  type AdminPrincipal,
} from '../../../services/adminClient';
import type { ProductAvailability } from '../../../shared/types';

export function AdminInventoryView({ principal }: { principal: AdminPrincipal }) {
  const { notify } = useToast();
  const canAdjust = principal.role === 'OWNER_ADMIN' || principal.role === 'CATALOGUE_MANAGER';

  const [items, setItems] = useState<AdminInventoryItem[]>([]);
  const [adjustments, setAdjustments] = useState<AdminInventoryAdjustment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<AdminInventoryItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminInventory({ q: query, lowStockOnly, page, limit: 15 });
      setItems(res.items);
      setAdjustments(res.adjustments);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inventory records.');
    } finally {
      setLoading(false);
    }
  }, [query, lowStockOnly, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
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
              placeholder="Search SKU or product name..."
              aria-label="Search inventory"
              className="min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream pr-3 pl-9 text-sm text-charcoal"
            />
          </div>

          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-charcoal/15 bg-cream px-3 text-xs font-medium text-charcoal">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => {
                setLowStockOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 accent-forest"
            />
            Low-Stock Alerts Only
          </label>
        </div>

        <span className="font-mono text-xs text-charcoal-muted">
          Negative quantities blocked server-side
        </span>
      </div>

      {loading && items.length === 0 ? (
        <AdminLoadingState label="Loading inventory ledger..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No matching inventory items"
          description="Adjust your SKU filter or low-stock toggle to inspect variant stock levels."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">SKU &amp; Variant</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">On Hand</th>
                  <th className="px-4 py-3">Threshold</th>
                  <th className="px-4 py-3">Availability</th>
                  <th className="px-4 py-3">Workflow</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {items.map((item) => (
                  <tr key={item.variantId} className="hover:bg-cream/60">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-charcoal">{item.sku}</p>
                      <p className="text-xs text-charcoal-muted">{item.variantLabel}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-charcoal">{item.productName}</td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-charcoal tabular-nums">
                        <Boxes className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                        {item.quantity}
                        {item.isLowStock && (
                          <AlertTriangle
                            className="h-3.5 w-3.5 text-ochre-dark"
                            aria-label="Low stock warning"
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted tabular-nums">
                      ≤ {item.lowStockThreshold}
                    </td>
                    <td className="px-4 py-3">
                      <AvailabilityTag availability={item.availability} />
                    </td>
                    <td className="px-4 py-3">
                      <WorkflowStatusTag state={item.productState} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canAdjust && (
                        <button
                          type="button"
                          onClick={() => setAdjustTarget(item)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-charcoal/20 bg-cream px-3 text-xs font-medium text-charcoal whitespace-nowrap hover:bg-cream-surface"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                          Adjust Stock
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPagination page={page} limit={15} total={total} onPageChange={setPage} />
        </div>
      )}

      <section className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
        <div className="flex items-center gap-2 border-b border-charcoal/12 px-5 py-3.5">
          <History className="h-4 w-4 text-forest" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-charcoal">
            Inventory Adjustment Log
          </h2>
        </div>
        {adjustments.length === 0 ? (
          <div className="p-5 text-xs text-charcoal-muted">
            No stock adjustments recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">SKU</th>
                  <th className="px-4 py-2.5">Delta</th>
                  <th className="px-4 py-2.5">Quantity</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {adjustments.map((adj) => (
                  <tr key={adj.id}>
                    <td className="px-4 py-2.5 font-mono text-charcoal-muted whitespace-nowrap tabular-nums">
                      {formatUtcTimestamp(adj.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-charcoal">{adj.sku}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold tabular-nums">
                      <span className={adj.quantityDelta >= 0 ? 'text-forest' : 'text-red-800'}>
                        {adj.quantityDelta >= 0 ? `+${adj.quantityDelta}` : adj.quantityDelta}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-charcoal tabular-nums">
                      {adj.previousQuantity} → {adj.newQuantity}
                    </td>
                    <td className="px-4 py-2.5 text-charcoal">{adj.actorEmail}</td>
                    <td className="px-4 py-2.5 text-charcoal-muted">{adj.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {adjustTarget && (
        <AdjustStockModal
          item={adjustTarget}
          onClose={() => setAdjustTarget(null)}
          onSaved={async (newQty) => {
            notify({
              tone: 'success',
              title: 'Inventory adjusted',
              detail: `${adjustTarget.sku} updated to ${newQty} unit(s).`,
            });
            setAdjustTarget(null);
            await load();
          }}
        />
      )}
    </div>
  );
}

function AdjustStockModal({
  item,
  onClose,
  onSaved,
}: {
  item: AdminInventoryItem;
  onClose: () => void;
  onSaved: (newQty: number) => void;
}) {
  const [delta, setDelta] = useState('0');
  const [threshold, setThreshold] = useState(String(item.lowStockThreshold));
  const [availability, setAvailability] = useState<ProductAvailability>(item.availability);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numericDelta = Number.isInteger(Number(delta)) ? Number(delta) : 0;
  const projectedQty = item.quantity + numericDelta;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (projectedQty < 0) {
      setError(`Resulting stock cannot be negative (${projectedQty}).`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await adjustInventoryRequest(item.variantId, {
        quantityDelta: numericDelta,
        lowStockThreshold: Math.max(0, Math.floor(Number(threshold) || 0)),
        availability,
        reason: reason.trim(),
      });
      onSaved(res.newQuantity);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to adjust stock.');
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
        <div className="flex items-start justify-between gap-3 border-b border-charcoal/12 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Adjust Stock: {item.sku}
            </h2>
            <p className="text-xs text-charcoal-muted">
              {item.productName} · Current quantity:{' '}
              <strong className="font-mono">{item.quantity}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stock modal"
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="inv-delta">
                Quantity Delta (+ / -) *
              </label>
              <input
                id="inv-delta"
                type="number"
                required
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal"
              />
              <p className="mt-1 font-mono text-[11px] text-charcoal-muted">
                Projected total: {projectedQty}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-charcoal" htmlFor="inv-thresh">
                Low-Stock Threshold
              </label>
              <input
                id="inv-thresh"
                type="number"
                min="0"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 font-mono text-sm text-charcoal"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="inv-avail">
              Availability State
            </label>
            <select
              id="inv-avail"
              value={availability}
              onChange={(e) => setAvailability(e.target.value as ProductAvailability)}
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            >
              <option value="IN_STOCK">IN_STOCK</option>
              <option value="LOW_STOCK">LOW_STOCK</option>
              <option value="OUT_OF_STOCK">OUT_OF_STOCK</option>
              <option value="DEMO_ONLY">DEMO_ONLY</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-charcoal" htmlFor="inv-reason">
              Adjustment Reason (Min 5 chars) *
            </label>
            <textarea
              id="inv-reason"
              rows={2}
              required
              minLength={5}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Received physical studio stock count batch #14."
              className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream px-3 py-2 text-sm text-charcoal"
            />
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
            disabled={saving || projectedQty < 0}
            className="min-h-[40px] rounded-md bg-forest px-4 text-sm font-medium text-cream hover:bg-forest-deep disabled:opacity-60"
          >
            {saving ? 'Applying...' : 'Confirm Adjustment'}
          </button>
        </div>
      </form>
    </div>
  );
}
