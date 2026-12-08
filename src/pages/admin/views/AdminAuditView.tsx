import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminPagination,
} from '../../../components/admin/AdminTableControls';
import { formatUtcTimestamp, WorkflowStatusTag } from '../../../components/admin/StatusBadge';
import { fetchAdminAudit, type AdminAuditEvent } from '../../../services/adminClient';

export function AdminAuditView() {
  const [items, setItems] = useState<AdminAuditEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<AdminAuditEvent | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminAudit({
        q: query,
        actorRole: roleFilter,
        entityType: entityFilter,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page,
        limit: 20,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch audit log.');
    } finally {
      setLoading(false);
    }
  }, [query, roleFilter, entityFilter, fromDate, toDate, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-charcoal/12 bg-paper p-4">
        <div className="min-w-[200px] flex-1">
          <label className="block text-[11px] font-semibold text-charcoal-muted uppercase">
            Search Entity / Actor / Reason
          </label>
          <div className="relative mt-1">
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
              placeholder="Search audit records..."
              className="min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream pr-3 pl-9 text-sm text-charcoal"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-charcoal-muted uppercase">
            Entity Type
          </label>
          <select
            value={entityFilter}
            onChange={(e) => {
              setEntityFilter(e.target.value);
              setPage(1);
            }}
            className="mt-1 min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
          >
            <option value="ALL">All Entities</option>
            <option value="PRODUCT">Product</option>
            <option value="CATEGORY">Category</option>
            <option value="INVENTORY">Inventory</option>
            <option value="STAGING">Staging</option>
            <option value="STAFF">Staff</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-charcoal-muted uppercase">
            Actor Role
          </label>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="mt-1 min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
          >
            <option value="ALL">All Roles</option>
            <option value="OWNER_ADMIN">OWNER_ADMIN</option>
            <option value="COMPLIANCE_REVIEWER">COMPLIANCE_REVIEWER</option>
            <option value="CATALOGUE_MANAGER">CATALOGUE_MANAGER</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-charcoal-muted uppercase">
            From Date
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="mt-1 min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-2.5 font-mono text-xs text-charcoal"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-charcoal-muted uppercase">
            To Date
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="mt-1 min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-2.5 font-mono text-xs text-charcoal"
          />
        </div>
      </div>

      {loading && items.length === 0 ? (
        <AdminLoadingState label="Reading append-only audit log..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <AdminEmptyState
          title="No audit events match your filters"
          description="Audit records are strictly append-only; no edit or delete endpoints exist."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Actor &amp; Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Transition</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3 text-right">Snapshot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {items.map((ev) => (
                  <tr key={ev.eventId} className="hover:bg-cream/60">
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted whitespace-nowrap tabular-nums">
                      {formatUtcTimestamp(ev.timestamp)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-charcoal">{ev.entityLabel}</p>
                      <p className="font-mono text-[11px] text-charcoal-muted">{ev.entityType}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-charcoal">{ev.actorEmail}</p>
                      <p className="font-mono text-[11px] text-forest">{ev.actorRole}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-charcoal whitespace-nowrap">
                      {ev.action}
                    </td>
                    <td className="px-4 py-3">
                      {ev.toState ? (
                        <WorkflowStatusTag state={ev.toState} />
                      ) : (
                        <span className="font-mono text-xs text-charcoal-muted">—</span>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-charcoal-muted">{ev.reason}</td>
                    <td className="px-4 py-3 text-right">
                      {ev.revisionSnapshot ? (
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          aria-label="View revision snapshot"
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-charcoal/15 bg-cream text-charcoal hover:bg-cream-surface"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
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

      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-lg border border-charcoal/15 bg-paper p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-charcoal/12 pb-3">
              <h2 className="font-display text-lg font-semibold text-charcoal">
                Audit Revision Snapshot
              </h2>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close snapshot modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded text-charcoal-muted hover:bg-cream-surface"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-3 font-mono text-xs text-charcoal-muted">
              {selectedEvent.action} · {formatUtcTimestamp(selectedEvent.timestamp)}
            </p>
            <pre className="mt-3 max-h-72 overflow-auto rounded border border-charcoal/15 bg-cream p-3 font-mono text-xs text-charcoal">
              {JSON.stringify(selectedEvent.revisionSnapshot, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
