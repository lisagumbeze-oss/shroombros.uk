import React, { useCallback, useEffect, useState } from 'react';
import { Boxes, FileText, Mail, RefreshCw } from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from '../../../components/admin/AdminTableControls';
import { formatUtcTimestamp } from '../../../components/admin/StatusBadge';
import {
  fetchAdminWholesaleInquiries,
  fetchAdminWholesaleInvoices,
  type AdminWholesaleInquiriesResponse,
  type AdminWholesaleInvoicesResponse,
} from '../../../services/adminClient';
import { getTiers, WHOLESALE_CONFIG } from '../../../shared/wholesale';

export function AdminWholesaleView() {
  const [data, setData] = useState<AdminWholesaleInquiriesResponse | null>(null);
  const [invoices, setInvoices] = useState<AdminWholesaleInvoicesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [inquiriesRes, invoicesRes] = await Promise.all([
        fetchAdminWholesaleInquiries(),
        fetchAdminWholesaleInvoices(),
      ]);
      setData(inquiriesRes);
      setInvoices(invoicesRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load wholesale data.');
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
              Active Wholesale Tier Rules (6 Tiers)
            </h2>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-800">
            MOQ: {WHOLESALE_CONFIG.moq} units · Counting: {WHOLESALE_CONFIG.tierCountingMode} (Mix &amp; Match) · Max/Line: {WHOLESALE_CONFIG.maxLineQty} · Stack with Sale:{' '}
            {WHOLESALE_CONFIG.stackWithSale ? 'ON' : 'OFF (Best-of)'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className="rounded-md border border-charcoal/12 bg-cream/60 p-4"
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  {tier.label}
                </p>
                {tier.badge && (
                  <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[10px] font-bold text-forest">
                    {tier.badge}
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-charcoal">
                {tier.maxQty ? `${tier.minQty}–${tier.maxQty}` : `${tier.minQty}+`} units
              </p>
              <p className="mt-1 text-xs font-semibold text-forest">
                {tier.discountPercent > 0 ? `${tier.discountPercent}% automatic discount` : 'Retail price (0%)'}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-charcoal-muted">
          To adjust default tiers, MOQ, mix-and-match counting, or sale stacking, edit{' '}
          <code className="font-mono text-charcoal">WHOLESALE_CONFIG</code> in{' '}
          <code className="font-mono text-charcoal">src/shared/wholesale.ts</code>.
        </p>
      </section>

      {/* Proforma Invoices Table */}
      <section className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/12 px-5 py-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Wholesale Proforma Invoices ({invoices?.items.length ?? 0})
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

        {loading && !invoices ? (
          <div className="p-6">
            <AdminLoadingState label="Loading proforma invoices..." />
          </div>
        ) : error && !invoices ? (
          <div className="p-6">
            <AdminErrorState message={error} onRetry={load} />
          </div>
        ) : !invoices || invoices.items.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState
              title="No proforma invoices yet"
              description="PDF downloads and emailed proforma quotes generated on /wholesale will appear here automatically."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Invoice # &amp; Date</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Units &amp; Tier</th>
                  <th className="px-4 py-3 text-right">Total (GBP)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Resume Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {invoices.items.map((inv) => (
                  <tr key={inv.id} className="hover:bg-cream/50">
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <span className="block font-mono text-xs font-bold text-charcoal">
                        {inv.invoiceNumber}
                      </span>
                      <span className="font-mono text-[11px] text-charcoal-muted">
                        {formatUtcTimestamp(inv.createdAt)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="block font-medium text-charcoal">
                        {inv.buyerName || 'Anonymous PDF download'}
                      </span>
                      <span className="block text-xs text-charcoal-muted">
                        {inv.buyerEmail || 'No email provided'}
                      </span>
                      {inv.buyerNotes && (
                        <span className="mt-1 block max-w-xs truncate text-[11px] text-charcoal-muted">
                          Note: {inv.buyerNotes}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <span className="block font-mono text-xs font-bold text-charcoal">
                        {inv.totalUnits} units
                      </span>
                      <span className="text-[11px] text-emerald-700">
                        {inv.appliedTierLabel} ({inv.appliedDiscountPercent}% OFF)
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top text-right font-mono whitespace-nowrap">
                      <span className="block text-sm font-bold text-charcoal">
                        £{inv.grandTotalGbp.toFixed(2)}
                      </span>
                      {inv.bulkSavingsGbp > 0 && (
                        <span className="block text-[11px] text-emerald-700">
                          Saved £{inv.bulkSavingsGbp.toFixed(2)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          inv.status === 'EMAILED'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-charcoal/8 text-charcoal'
                        }`}
                      >
                        {inv.status}
                      </span>
                      {inv.sentCopyToStore && (
                        <span className="mt-1 block text-[10px] font-semibold text-forest">
                          Copy sent to store
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                      <a
                        href={`/wholesale?invoice=${encodeURIComponent(inv.resumeToken)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[32px] items-center rounded-md border border-charcoal/20 bg-cream px-2.5 text-xs font-medium text-charcoal hover:border-forest hover:text-forest"
                      >
                        Open Quote
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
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
