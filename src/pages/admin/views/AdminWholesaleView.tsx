import React, { useCallback, useEffect, useState } from 'react';
import { Boxes, Mail, RefreshCw } from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from '../../../components/admin/AdminTableControls';
import { formatUtcTimestamp } from '../../../components/admin/StatusBadge';
import {
  fetchAdminWholesaleInquiries,
  type AdminWholesaleInquiriesResponse,
} from '../../../services/adminClient';
import { getTiers, WHOLESALE_CONFIG } from '../../../shared/wholesale';

export function AdminWholesaleView() {
  const [data, setData] = useState<AdminWholesaleInquiriesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminWholesaleInquiries();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load wholesale inquiries.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const tiers = getTiers();

  return (
    <div className="space-y-6">
      {/* Active Wholesale Tier Configuration */}
      <section className="rounded-lg border border-charcoal/12 bg-paper p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Boxes className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Active Wholesale Tier Rules
            </h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
            MOQ: {WHOLESALE_CONFIG.moq} units · Max/Line: {WHOLESALE_CONFIG.maxLineQty} · Stack with Sale:{' '}
            {WHOLESALE_CONFIG.stackWithSale ? 'ON' : 'OFF (Best-of)'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className="rounded-md border border-charcoal/12 bg-cream/60 p-4"
            >
              <p className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                {tier.label}
              </p>
              <p className="mt-1 font-mono text-xl font-semibold text-charcoal">
                {tier.maxQty ? `${tier.minQty}–${tier.maxQty}` : `${tier.minQty}+`} units
              </p>
              <p className="mt-1 text-xs font-semibold text-forest">
                {tier.discountPercent > 0 ? `${tier.discountPercent}% automatic discount` : 'Retail price (0%)'}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-charcoal-muted">
          To adjust default tiers, MOQ, or sale stacking, edit{' '}
          <code className="font-mono text-charcoal">WHOLESALE_CONFIG</code> in{' '}
          <code className="font-mono text-charcoal">src/shared/wholesale.ts</code>.
        </p>
      </section>

      {/* Wholesale & Large-Order Inquiries Table */}
      <section className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/12 px-5 py-4">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Large-Order Wholesale Inquiries ({data?.items.length ?? 0})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-charcoal/20 bg-cream px-3 text-xs font-medium text-charcoal hover:bg-cream-surface disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
        </div>

        {loading && !data ? (
          <div className="p-6">
            <AdminLoadingState label="Loading wholesale inquiries..." />
          </div>
        ) : error && !data ? (
          <div className="p-6">
            <AdminErrorState message={error} onRetry={load} />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState
              title="No wholesale inquiries yet"
              description="Custom 500+ unit quote requests submitted on /wholesale will appear here automatically."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Reference &amp; Date</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Inquiry Details</th>
                  <th className="px-4 py-3 text-right">Reply</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-cream/50">
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <span className="block font-mono text-xs font-bold text-charcoal">
                        {item.referenceCode}
                      </span>
                      <span className="font-mono text-[11px] text-charcoal-muted">
                        {formatUtcTimestamp(item.createdAt)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="block font-medium text-charcoal">{item.name}</span>
                      <span className="block text-xs text-charcoal-muted">{item.email}</span>
                    </td>
                    <td className="max-w-md px-4 py-3.5 align-top text-xs whitespace-pre-wrap text-charcoal-muted">
                      {item.message}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                      <a
                        href={`mailto:${item.email}?subject=${encodeURIComponent(
                          `Re: Wholesale Inquiry (${item.referenceCode}) — Shroom Bros UK`
                        )}`}
                        className="inline-flex min-h-[34px] items-center rounded-md border border-charcoal/20 bg-cream px-3 text-xs font-medium text-charcoal hover:border-forest hover:text-forest"
                      >
                        Email Customer
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
