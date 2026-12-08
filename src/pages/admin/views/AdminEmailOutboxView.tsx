import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, RotateCw, Search } from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminPagination,
} from '../../../components/admin/AdminTableControls';
import { formatUtcTimestamp, OutboxStatusTag } from '../../../components/admin/StatusBadge';
import { useToast } from '../../../components/admin/ToastProvider';
import {
  fetchAdminEmailOutbox,
  retryEmailOutboxRequest,
  type AdminEmailOutboxItem,
  type AdminPrincipal,
} from '../../../services/adminClient';

export function AdminEmailOutboxView({ principal }: { principal: AdminPrincipal }) {
  const { notify } = useToast();
  const canRetry = principal.role === 'OWNER_ADMIN';

  const [items, setItems] = useState<AdminEmailOutboxItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminEmailOutbox({ q: query, status: statusFilter, page, limit: 20 });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load email outbox.');
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRetry = async (eventId?: string) => {
    setRetryingId(eventId ?? 'ALL');
    try {
      const res = await retryEmailOutboxRequest(eventId);
      notify({
        tone: res.retriedCount > 0 ? 'info' : 'success',
        title:
          res.retriedCount > 0
            ? `Processed ${res.retriedCount} failed email retry`
            : 'No FAILED messages awaiting retry',
        detail:
          res.results.length > 0
            ? res.results.map((r) => `${r.eventId}: ${r.status}`).join(', ')
            : 'QUEUED or SENT records are never erroneously marked as SENT.',
      });
      await load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Retry failed',
        detail: err instanceof Error ? err.message : 'Unable to retry failed delivery.',
      });
    } finally {
      setRetryingId(null);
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
              placeholder="Search recipient, subject, template..."
              aria-label="Search email outbox"
              className="min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream pr-3 pl-9 text-sm text-charcoal"
            />
          </div>

          <select
            aria-label="Filter outbox by delivery status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
          >
            <option value="ALL">All Delivery Statuses</option>
            <option value="SENT">Sent</option>
            <option value="QUEUED">Queued</option>
            <option value="FAILED">Failed</option>
            <option value="SKIPPED_UNCONFIGURED">Skipped (Unconfigured)</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-charcoal/20 bg-cream px-3 text-xs font-medium text-charcoal hover:bg-cream-surface"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>

          {canRetry && (
            <button
              type="button"
              onClick={() => void handleRetry()}
              disabled={retryingId !== null}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-forest px-3.5 text-xs font-medium text-cream whitespace-nowrap hover:bg-forest-deep disabled:opacity-60"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {retryingId === 'ALL' ? 'Retrying...' : 'Retry Failed Batch'}
            </button>
          )}
        </div>
      </div>

      {loading && items.length === 0 ? (
        <AdminLoadingState label="Loading Resend email outbox..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="Email outbox is empty"
          description="Transactional notifications (verification, newsletter confirmation, contact alerts, staff RBAC notices) are recorded here."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Recipient &amp; Subject</th>
                  <th className="px-4 py-3">Template</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Provider ID</th>
                  <th className="px-4 py-3">Created / Last Attempt</th>
                  <th className="px-4 py-3">Failure Note</th>
                  <th className="px-4 py-3 text-right">Retry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-cream/60">
                    <td className="px-4 py-3">
                      <p className="font-medium text-charcoal">{item.recipient}</p>
                      <p className="text-xs text-charcoal-muted">{item.subject}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal">{item.templateId}</td>
                    <td className="px-4 py-3">
                      <OutboxStatusTag status={item.deliveryStatus} />
                      <p className="mt-1 font-mono text-[11px] text-charcoal-muted">
                        Retries: {item.retryCount}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted">
                      {item.resendMessageId || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted whitespace-nowrap tabular-nums">
                      <p>{formatUtcTimestamp(item.createdAt)}</p>
                      {item.lastAttemptAt && (
                        <p className="text-[11px]">{formatUtcTimestamp(item.lastAttemptAt)}</p>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-red-900">
                      {item.failureReason || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canRetry && item.deliveryStatus === 'FAILED' ? (
                        <button
                          type="button"
                          onClick={() => void handleRetry(item.eventId)}
                          disabled={retryingId !== null}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded border border-charcoal/20 bg-cream px-2.5 text-xs font-medium text-charcoal hover:bg-cream-surface disabled:opacity-50"
                        >
                          <RotateCw className="h-3 w-3" aria-hidden="true" />
                          Retry
                        </button>
                      ) : (
                        <span className="font-mono text-xs text-charcoal-muted">—</span>
                      )}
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
