import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  History,
  Package,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from '../../../components/admin/AdminTableControls';
import { formatUtcTimestamp, WorkflowStatusTag } from '../../../components/admin/StatusBadge';
import {
  fetchAdminOverview,
  type AdminOverviewResponse,
  type AdminPrincipal,
} from '../../../services/adminClient';

interface AdminOverviewViewProps {
  principal: AdminPrincipal;
  onNavigate: (path: string) => void;
}

export function AdminOverviewView({ principal, onNavigate }: AdminOverviewViewProps) {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminOverview();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return <AdminLoadingState label="Querying live database metrics..." />;
  }

  if (error && !data) {
    return <AdminErrorState message={error} onRetry={load} />;
  }

  if (!data) return null;

  const { metrics, recentActivities } = data;

  const kpis = [
    {
      label: 'Customer Orders',
      value: metrics.totalOrders ?? 0,
      note: `${metrics.pendingOrders ?? 0} active · £${(metrics.totalRevenueGbp ?? 0).toFixed(2)} value`,
      Icon: ShoppingBag,
      path: '/admin/orders',
    },
    {
      label: 'Published Products',
      value: metrics.totalPublishedProducts,
      note: 'Live on storefront',
      Icon: CheckCircle2,
      path: '/admin/products',
    },
    {
      label: 'Pending Compliance Review',
      value: metrics.pendingProductReviews,
      note: 'Awaiting reviewer intake',
      Icon: Clock,
      path:
        principal.role === 'CATALOGUE_MANAGER' ? '/admin/products' : '/admin/reviews',
    },
    {
      label: 'Under Human Review',
      value: metrics.productsUnderReview,
      note: 'Active compliance checks',
      Icon: ClipboardCheck,
      path:
        principal.role === 'CATALOGUE_MANAGER' ? '/admin/products' : '/admin/reviews',
    },
    {
      label: 'Approved Awaiting Publish',
      value: metrics.approvedAwaitingPublication,
      note: 'Cleared for release',
      Icon: Package,
      path: '/admin/products',
    },
    {
      label: 'Draft & Needs Info',
      value: metrics.draftProducts,
      note: 'Requires metadata updates',
      Icon: FileSpreadsheet,
      path: '/admin/products',
    },
    {
      label: 'Rejected / Suspended',
      value: metrics.rejectedProducts + metrics.suspendedProducts,
      note: `${metrics.rejectedProducts} rejected · ${metrics.suspendedProducts} suspended`,
      Icon: AlertTriangle,
      path: '/admin/products',
    },
    {
      label: 'Inventory Units On Hand',
      value: metrics.totalUnitsOnHand,
      note: `${metrics.totalInventoryItems} tracked variants`,
      Icon: Boxes,
      path:
        principal.role === 'COMPLIANCE_REVIEWER' ? '/admin/products' : '/admin/inventory',
    },
    {
      label: 'Low-Stock Alerts',
      value: metrics.lowStockProducts,
      note: 'At or below threshold',
      Icon: AlertTriangle,
      path:
        principal.role === 'COMPLIANCE_REVIEWER' ? '/admin/products' : '/admin/inventory',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-charcoal-muted">
          Live operational counts for orders, products, and inventory derived directly from Neon PostgreSQL.
        </p>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-charcoal/20 bg-paper px-3 text-xs font-medium text-charcoal hover:bg-cream-surface disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh Metrics
        </button>
      </div>

      <section aria-label="Operational KPI metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.Icon;
            return (
              <button
                key={kpi.label}
                type="button"
                onClick={() => onNavigate(kpi.path)}
                className="group flex flex-col justify-between rounded-lg border border-charcoal/12 bg-paper p-5 text-left transition-colors hover:border-forest/40 hover:bg-cream-surface/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                    {kpi.label}
                  </span>
                  <Icon className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-3xl font-semibold text-charcoal tabular-nums">
                    {kpi.value}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-charcoal-muted transition-transform group-hover:translate-x-0.5 group-hover:text-forest"
                    aria-hidden="true"
                  />
                </div>
                <span className="mt-2 text-xs text-charcoal-muted">{kpi.note}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section
        aria-label="Recent governance and inventory activity"
        className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/12 px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Recent Database Activity
            </h2>
          </div>
          {(principal.role === 'OWNER_ADMIN' || principal.role === 'COMPLIANCE_REVIEWER') && (
            <button
              type="button"
              onClick={() => onNavigate('/admin/audit')}
              className="text-xs font-semibold text-forest hover:underline"
            >
              Open Full Audit Log
            </button>
          )}
        </div>

        {recentActivities.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState
              title="No governance events logged yet"
              description="Database actions such as product creation, workflow transitions, and inventory adjustments will appear here automatically."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {recentActivities.map((item) => (
                  <tr key={item.id} className="hover:bg-cream/60">
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-muted whitespace-nowrap tabular-nums">
                      {formatUtcTimestamp(item.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-charcoal">{item.entityLabel}</span>
                      <span className="font-mono text-[11px] text-charcoal-muted">
                        {item.entityType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal whitespace-nowrap">
                      {item.action}
                    </td>
                    <td className="px-4 py-3">
                      {item.toState ? (
                        <WorkflowStatusTag state={item.toState} />
                      ) : (
                        <span className="font-mono text-xs text-charcoal-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="block font-medium text-charcoal">{item.actorEmail}</span>
                      <span className="font-mono text-[11px] text-charcoal-muted">
                        {item.actorRole}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs leading-relaxed text-charcoal-muted">
                      {item.reason}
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
