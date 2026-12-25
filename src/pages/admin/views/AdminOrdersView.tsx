import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  Package,
  Pencil,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from '../../../components/admin/AdminTableControls';
import { ConfirmDialog } from '../../../components/admin/ConfirmDialog';
import { OrderUpdateComposerModal } from '../../../components/admin/OrderUpdateComposerModal';
import { formatUtcTimestamp } from '../../../components/admin/StatusBadge';
import { useToast } from '../../../components/admin/ToastProvider';
import {
  deleteAdminOrderRequest,
  fetchAdminOrders,
  updateAdminOrderRequest,
  type AdminOrderItem,
  type AdminOrderStatus,
  type AdminOrdersResponse,
  type AdminPrincipal,
} from '../../../services/adminClient';
import { formatGbp } from '../../../shared/compliance';

const STATUS_OPTIONS: Array<{ value: AdminOrderStatus; label: string; badgeClass: string }> = [
  {
    value: 'PENDING_PAYMENT',
    label: 'Pending Payment',
    badgeClass: 'border-amber-300 bg-amber-50 text-amber-900',
  },
  {
    value: 'PAID',
    label: 'Paid',
    badgeClass: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  },
  {
    value: 'PROCESSING',
    label: 'Processing',
    badgeClass: 'border-sky-300 bg-sky-50 text-sky-900',
  },
  {
    value: 'SHIPPED',
    label: 'Shipped',
    badgeClass: 'border-indigo-300 bg-indigo-50 text-indigo-900',
  },
  {
    value: 'DELIVERED',
    label: 'Delivered',
    badgeClass: 'border-emerald-400 bg-emerald-100 text-emerald-950',
  },
  {
    value: 'CANCELLED',
    label: 'Cancelled',
    badgeClass: 'border-red-300 bg-red-50 text-red-900',
  },
];

function getStatusMeta(status: AdminOrderStatus) {
  return (
    STATUS_OPTIONS.find((s) => s.value === status) ?? {
      value: status,
      label: status,
      badgeClass: 'border-charcoal/20 bg-cream text-charcoal',
    }
  );
}

interface AdminOrdersViewProps {
  principal: AdminPrincipal;
}

export function AdminOrdersView({ principal }: AdminOrdersViewProps) {
  const { notify } = useToast();
  const canEdit = principal.role === 'OWNER_ADMIN' || principal.role === 'CATALOGUE_MANAGER';
  const canDelete = principal.role === 'OWNER_ADMIN';

  const [data, setData] = useState<AdminOrdersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  const [editingOrder, setEditingOrder] = useState<AdminOrderItem | null>(null);
  const [emailingOrder, setEmailingOrder] = useState<AdminOrderItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingOrder, setDeletingOrder] = useState<AdminOrderItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Edit modal form state
  const [editStatus, setEditStatus] = useState<AdminOrderStatus>('PENDING_PAYMENT');
  const [editTracking, setEditTracking] = useState('');
  const [editShippingMethod, setEditShippingMethod] = useState<'uk' | 'europe' | 'international'>('uk');
  const [editShippingGbp, setEditShippingGbp] = useState('0.00');
  const [editPaymentMethod, setEditPaymentMethod] = useState<'bank_transfer' | 'crypto'>('bank_transfer');
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editPostcode, setEditPostcode] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editCustomerNotes, setEditCustomerNotes] = useState('');
  const [editAdminNotes, setEditAdminNotes] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminOrders({
        q: query.trim() || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        page,
        limit: 30,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customer orders.');
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openEditModal = (order: AdminOrderItem) => {
    setEditingOrder(order);
    setEditStatus(order.status);
    setEditTracking(order.trackingNumber);
    setEditShippingMethod(order.shippingMethod);
    setEditShippingGbp(order.shippingGbp.toFixed(2));
    setEditPaymentMethod(order.paymentMethod);
    setEditName(order.customerName);
    setEditEmail(order.customerEmail);
    setEditPhone(order.customerPhone ?? '');
    setEditAddress(order.addressLine1);
    setEditCity(order.city);
    setEditPostcode(order.postcode);
    setEditCountry(order.country);
    setEditCustomerNotes(order.customerNotes);
    setEditAdminNotes(order.adminNotes);
  };

  const handleQuickStatusChange = async (order: AdminOrderItem, nextStatus: AdminOrderStatus) => {
    if (!canEdit || order.status === nextStatus) return;
    try {
      const res = await updateAdminOrderRequest(order.id, { status: nextStatus });
      const emailNote =
        res.statusEmailStatus === 'SENT'
          ? ` Customer notified at ${order.customerEmail}.`
          : res.statusEmailStatus === 'SKIPPED_UNCONFIGURED'
            ? ' (Email logged in Outbox — configure Resend to send live.)'
            : res.statusEmailStatus === 'FAILED'
              ? ' (Email failed — retry in Email Outbox.)'
              : '';
      notify({
        tone: 'success',
        title: `Order ${order.orderReference} updated`,
        detail: `Marked as ${getStatusMeta(nextStatus).label}.${emailNote}`,
      });
      void load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Status update failed',
        detail: err instanceof Error ? err.message : 'Unable to update order status.',
      });
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder || !canEdit || saving) return;
    setSaving(true);
    try {
      const parsedShipping = Number(editShippingGbp);
      const res = await updateAdminOrderRequest(editingOrder.id, {
        status: editStatus,
        trackingNumber: editTracking.trim(),
        shippingMethod: editShippingMethod,
        shippingGbp: Number.isFinite(parsedShipping) && parsedShipping >= 0 ? parsedShipping : editingOrder.shippingGbp,
        paymentMethod: editPaymentMethod,
        customerName: editName.trim(),
        customerEmail: editEmail.trim(),
        customerPhone: editPhone.trim(),
        addressLine1: editAddress.trim(),
        city: editCity.trim(),
        postcode: editPostcode.trim(),
        country: editCountry.trim(),
        customerNotes: editCustomerNotes.trim(),
        adminNotes: editAdminNotes.trim(),
      });
      notify({
        tone: 'success',
        title: `Order ${editingOrder.orderReference} saved`,
        detail:
          res.statusEmailStatus === 'SENT'
            ? `Status update email sent to ${editEmail.trim()}.`
            : res.statusEmailStatus === 'SKIPPED_UNCONFIGURED'
              ? 'Status email logged in Email Outbox (configure Resend to send live).'
              : undefined,
      });
      setEditingOrder(null);
      void load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Save failed',
        detail: err instanceof Error ? err.message : 'Unable to save order changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async () => {
    if (!deletingOrder || !canDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteAdminOrderRequest(deletingOrder.id);
      notify({
        tone: 'success',
        title: `Order ${deletingOrder.orderReference} deleted`,
      });
      setDeletingOrder(null);
      void load();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Delete failed',
        detail: err instanceof Error ? err.message : 'Unable to delete order.',
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading && !data) {
    return <AdminLoadingState label="Loading customer orders from Neon PostgreSQL..." />;
  }

  if (error && !data) {
    return <AdminErrorState message={error} onRetry={load} />;
  }

  const summary = data?.summary ?? {
    totalOrders: 0,
    pendingPayment: 0,
    processing: 0,
    fulfilled: 0,
    cancelled: 0,
    totalRevenueGbp: 0,
  };
  const items = data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 30));

  return (
    <div className="space-y-6">
      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-charcoal/12 bg-paper p-4">
          <div className="flex items-center justify-between text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
            <span>Total Orders</span>
            <ShoppingBag className="h-4 w-4 text-forest" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-charcoal tabular-nums">
            {summary.totalOrders}
          </p>
          <p className="mt-1 text-xs text-charcoal-muted">
            {formatGbp(summary.totalRevenueGbp)} active value
          </p>
        </div>

        <div className="rounded-lg border border-charcoal/12 bg-paper p-4">
          <div className="flex items-center justify-between text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
            <span>Pending Payment</span>
            <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-charcoal tabular-nums">
            {summary.pendingPayment}
          </p>
          <p className="mt-1 text-xs text-charcoal-muted">Awaiting Bank / Crypto confirmation</p>
        </div>

        <div className="rounded-lg border border-charcoal/12 bg-paper p-4">
          <div className="flex items-center justify-between text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
            <span>Paid &amp; Processing</span>
            <Package className="h-4 w-4 text-sky-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-charcoal tabular-nums">
            {summary.processing}
          </p>
          <p className="mt-1 text-xs text-charcoal-muted">Ready for dispatch</p>
        </div>

        <div className="rounded-lg border border-charcoal/12 bg-paper p-4">
          <div className="flex items-center justify-between text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
            <span>Shipped &amp; Delivered</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-charcoal tabular-nums">
            {summary.fulfilled}
          </p>
          <p className="mt-1 text-xs text-charcoal-muted">{summary.cancelled} cancelled</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-paper p-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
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
              placeholder="Search ref, customer, email, postcode, tracking..."
              className="min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream pr-3 pl-9 text-sm text-charcoal focus:border-forest focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by order status"
            className="min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal focus:border-forest focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-charcoal/20 bg-cream px-3.5 text-xs font-medium text-charcoal hover:bg-cream-surface disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-lg border border-charcoal/12 bg-paper">
        {items.length === 0 ? (
          <div className="p-8">
            <AdminEmptyState
              title="No customer orders found"
              description="Orders placed at /checkout will appear here immediately so you can manage status, add tracking numbers, and edit delivery details."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-charcoal/12 bg-cream-surface/60 text-xs font-semibold tracking-wide text-charcoal-muted uppercase">
                  <th className="px-4 py-3">Order Ref</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Shipping</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/10">
                {items.map((order) => {
                  const statusMeta = getStatusMeta(order.status);
                  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
                  return (
                    <tr key={order.id} className="hover:bg-cream/50">
                      <td className="px-4 py-3.5 align-top">
                        <span className="block font-mono text-xs font-bold text-charcoal">
                          {order.orderReference}
                        </span>
                        <span className="mt-0.5 block font-mono text-[11px] text-charcoal-muted">
                          {formatUtcTimestamp(order.createdAt)}
                        </span>
                        {order.trackingNumber && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-800">
                            <Truck className="h-3 w-3" aria-hidden="true" />
                            {order.trackingNumber}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span className="block font-medium text-charcoal">{order.customerName}</span>
                        <span className="block text-xs text-charcoal-muted">{order.customerEmail}</span>
                        {order.customerPhone && (
                          <span className="block font-mono text-[11px] text-charcoal">
                            {order.customerPhone}
                          </span>
                        )}
                        <span className="mt-0.5 block text-[11px] text-charcoal-muted">
                          {order.city}, {order.postcode} · {order.country}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs text-charcoal">
                        <span className="font-semibold">{itemCount} item{itemCount === 1 ? '' : 's'}</span>
                        {order.items.slice(0, 2).map((line, i) => (
                          <span key={`${line.sku}-${i}`} className="block max-w-[200px] truncate text-[11px] text-charcoal-muted">
                            {line.quantity}× {line.name}
                          </span>
                        ))}
                        {order.items.length > 2 && (
                          <span className="text-[11px] text-forest">
                            +{order.items.length - 2} more
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs">
                        <span className="block font-medium text-charcoal">{order.shippingLabel}</span>
                        <span className="font-mono text-[11px] text-charcoal-muted">
                          {order.shippingGbp === 0 ? 'Free' : formatGbp(order.shippingGbp)}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs text-charcoal">
                        {order.paymentMethod === 'crypto' ? 'Cryptocurrency' : 'UK Bank Transfer'}
                      </td>

                      <td className="px-4 py-3.5 align-top font-mono text-sm font-bold text-charcoal tabular-nums">
                        {formatGbp(order.totalGbp)}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        {canEdit ? (
                          <select
                            value={order.status}
                            onChange={(e) =>
                              void handleQuickStatusChange(order, e.target.value as AdminOrderStatus)
                            }
                            aria-label={`Order status for ${order.orderReference}`}
                            className={`rounded-md border px-2 py-1 text-xs font-semibold focus:outline-none ${statusMeta.badgeClass}`}
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEmailingOrder(order)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-forest/30 bg-[#fdf3f9] px-2.5 text-xs font-semibold text-forest hover:bg-forest hover:text-white"
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Email</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(order)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-charcoal/20 bg-cream px-2.5 text-xs font-medium text-charcoal hover:border-forest hover:text-forest"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeletingOrder(order)}
                              aria-label={`Delete order ${order.orderReference}`}
                              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-charcoal/12 px-4 py-3 text-xs text-charcoal-muted">
            <span>
              Page {page} of {totalPages} ({data?.total ?? 0} orders)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-charcoal/20 bg-cream px-3 py-1.5 font-medium text-charcoal disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded border border-charcoal/20 bg-cream px-3 py-1.5 font-medium text-charcoal disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Edit & Manage Order Modal */}
      {editingOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-order-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-charcoal/15 bg-paper p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-charcoal/12 pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-forest">
                  {editingOrder.orderReference}
                </p>
                <h2 id="edit-order-title" className="mt-0.5 font-display text-xl font-semibold text-charcoal">
                  Manage &amp; Edit Order
                </h2>
                <p className="text-xs text-charcoal-muted">
                  Placed {formatUtcTimestamp(editingOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                aria-label="Close modal"
                className="rounded-md p-1.5 text-charcoal-muted hover:bg-cream hover:text-charcoal"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Ordered Line Items */}
            <div className="mt-4 rounded-lg border border-charcoal/12 bg-cream/60 p-4">
              <p className="text-xs font-bold tracking-wide text-charcoal-muted uppercase">
                Ordered Items
              </p>
              <ul className="mt-2 divide-y divide-charcoal/10 text-xs">
                {editingOrder.items.map((line, idx) => (
                  <li key={`${line.sku}-${idx}`} className="flex items-center justify-between gap-3 py-2">
                    <div>
                      <p className="font-semibold text-charcoal">{line.name}</p>
                      <p className="text-charcoal-muted">
                        {line.variantLabel} · SKU: {line.sku} · Qty {line.quantity} × {formatGbp(line.unitPriceGbp)}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-charcoal tabular-nums">
                      {formatGbp(line.unitPriceGbp * line.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex justify-between border-t border-charcoal/12 pt-2 text-xs font-bold text-charcoal">
                <span>Subtotal: {formatGbp(editingOrder.subtotalGbp)}</span>
                <span>
                  Updated Total:{' '}
                  {formatGbp(
                    editingOrder.subtotalGbp +
                      (Number.isFinite(Number(editShippingGbp)) ? Math.max(0, Number(editShippingGbp)) : 0)
                  )}
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-status">
                    Order Status
                  </label>
                  <select
                    id="ord-status"
                    value={editStatus}
                    disabled={!canEdit}
                    onChange={(e) => setEditStatus(e.target.value as AdminOrderStatus)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-tracking">
                    Tracking Number
                  </label>
                  <input
                    id="ord-tracking"
                    type="text"
                    disabled={!canEdit}
                    value={editTracking}
                    onChange={(e) => setEditTracking(e.target.value)}
                    placeholder="e.g. RM123456789GB"
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-ship-method">
                    Shipping Method
                  </label>
                  <select
                    id="ord-ship-method"
                    value={editShippingMethod}
                    disabled={!canEdit}
                    onChange={(e) => {
                      const next = e.target.value as 'uk' | 'europe' | 'international';
                      setEditShippingMethod(next);
                      if (next === 'uk') {
                        setEditShippingGbp(editingOrder.subtotalGbp > 500 ? '0.00' : '9.99');
                      } else if (next === 'europe') {
                        setEditShippingGbp('19.99');
                      } else {
                        setEditShippingGbp('29.99');
                      }
                    }}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  >
                    <option value="uk">UK Shipping</option>
                    <option value="europe">European Shipping</option>
                    <option value="international">International Shipping</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-ship-fee">
                    Shipping Cost (GBP)
                  </label>
                  <input
                    id="ord-ship-fee"
                    type="number"
                    step="0.01"
                    min="0"
                    disabled={!canEdit}
                    value={editShippingGbp}
                    onChange={(e) => setEditShippingGbp(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-payment">
                    Payment Method
                  </label>
                  <select
                    id="ord-payment"
                    value={editPaymentMethod}
                    disabled={!canEdit}
                    onChange={(e) => setEditPaymentMethod(e.target.value as 'bank_transfer' | 'crypto')}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  >
                    <option value="bank_transfer">UK Bank Transfer</option>
                    <option value="crypto">Cryptocurrency</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-country">
                    Country
                  </label>
                  <input
                    id="ord-country"
                    type="text"
                    disabled={!canEdit}
                    value={editCountry}
                    onChange={(e) => setEditCountry(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-name">
                    Customer Name
                  </label>
                  <input
                    id="ord-name"
                    type="text"
                    required
                    disabled={!canEdit}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-email">
                    Customer Email
                  </label>
                  <input
                    id="ord-email"
                    type="email"
                    required
                    disabled={!canEdit}
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-phone">
                    Customer Phone
                  </label>
                  <input
                    id="ord-phone"
                    type="tel"
                    disabled={!canEdit}
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+44 7700 900000"
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-addr">
                    Street Address
                  </label>
                  <input
                    id="ord-addr"
                    type="text"
                    required
                    disabled={!canEdit}
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-city">
                    Town / City
                  </label>
                  <input
                    id="ord-city"
                    type="text"
                    required
                    disabled={!canEdit}
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-postcode">
                    Postcode / ZIP
                  </label>
                  <input
                    id="ord-postcode"
                    type="text"
                    required
                    disabled={!canEdit}
                    value={editPostcode}
                    onChange={(e) => setEditPostcode(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-cream px-3 text-sm text-charcoal uppercase"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-cnotes">
                    Customer Delivery Notes
                  </label>
                  <textarea
                    id="ord-cnotes"
                    rows={2}
                    disabled={!canEdit}
                    value={editCustomerNotes}
                    onChange={(e) => setEditCustomerNotes(e.target.value)}
                    className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream p-2.5 text-sm text-charcoal"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-charcoal" htmlFor="ord-anotes">
                    Internal Admin Notes
                  </label>
                  <textarea
                    id="ord-anotes"
                    rows={2}
                    disabled={!canEdit}
                    value={editAdminNotes}
                    onChange={(e) => setEditAdminNotes(e.target.value)}
                    placeholder="Payment verification notes, courier dispatch reference..."
                    className="mt-1 w-full rounded-md border border-charcoal/20 bg-cream p-2.5 text-sm text-charcoal"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-charcoal/12 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="min-h-[40px] rounded-md border border-charcoal/20 bg-cream px-4 text-xs font-medium text-charcoal hover:bg-cream-surface"
                >
                  Cancel
                </button>
                {canEdit && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[40px] rounded-md bg-forest px-5 text-xs font-semibold text-cream hover:bg-forest-deep disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save Order Changes'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {emailingOrder && (
        <OrderUpdateComposerModal
          order={emailingOrder}
          canSend={canEdit}
          onClose={() => setEmailingOrder(null)}
          onOrderUpdated={() => void load()}
        />
      )}

      {deletingOrder && (
        <ConfirmDialog
          isOpen
          title={`Delete Order ${deletingOrder.orderReference}?`}
          description={`This permanently removes order ${deletingOrder.orderReference} for ${deletingOrder.customerName} (${formatGbp(deletingOrder.totalGbp)}) from Neon PostgreSQL.`}
          confirmLabel={deleting ? 'Deleting...' : 'Delete Order'}
          tone="danger"
          busy={deleting}
          onConfirm={() => void handleDeleteOrder()}
          onCancel={() => setDeletingOrder(null)}
        />
      )}
    </div>
  );
}
