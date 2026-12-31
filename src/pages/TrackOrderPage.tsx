import React, { useEffect, useState } from 'react';
import { CheckCircle2, PackageSearch, Truck } from 'lucide-react';
import { ContactIconRow } from '../components/ui/ContactIcons';
import { useContactContext } from '../context/ContactContext';
import { SITE_CONFIG } from '../services/config';
import { formatGbp } from '../shared/compliance';

interface TrackedOrder {
  orderReference: string;
  contactOrderToken?: string;
  status: string;
  shippingLabel: string;
  shippingGbp: number;
  subtotalGbp: number;
  totalGbp: number;
  trackingNumber: string;
  country: string;
  city: string;
  items: Array<{
    sku: string;
    name: string;
    variantLabel: string;
    quantity: number;
    unitPriceGbp: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: 'Pending Payment', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  PAID: { label: 'Payment Received', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  PROCESSING: { label: 'Processing & Packing', color: 'bg-sky-50 text-sky-800 border-sky-200' },
  SHIPPED: { label: 'Dispatched / Shipped', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  DELIVERED: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  CANCELLED: { label: 'Cancelled', color: 'bg-red-50 text-red-800 border-red-200' },
};

export function TrackOrderPage() {
  const { setOrderContext } = useContactContext();
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);

  useEffect(() => {
    setOrderContext(
      trackedOrder?.contactOrderToken
        ? { orderToken: trackedOrder.contactOrderToken }
        : null
    );
    return () => setOrderContext(null);
  }, [trackedOrder, setOrderContext]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim() || !email.trim()) return;
    setLoading(true);
    setError(null);
    setTrackedOrder(null);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderReference: orderId.trim(),
          email: email.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.found) {
        setError(data.error || 'No matching order found. Please check your reference and email.');
        return;
      }
      setTrackedOrder(data.order);
    } catch {
      setError('Unable to reach the tracking service. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const statusMeta = trackedOrder
    ? STATUS_LABELS[trackedOrder.status] ?? {
        label: trackedOrder.status,
        color: 'bg-[#f8f7fa] text-charcoal border-[#eaeaec]',
      }
    : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="light-card rounded-2xl p-6 sm:p-10">
        <div className="flex items-center gap-2.5 text-forest">
          <PackageSearch className="h-5 w-5" aria-hidden="true" />
          <span className="text-xs font-bold tracking-wider uppercase">Live Order Tracking</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-normal text-[#191919]">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
          Enter your Shroom Bros UK order reference and billing email below to check your live
          order status and courier tracking number.
        </p>

        <form onSubmit={handleTrack} className="mt-6 space-y-4">
          <div>
            <label htmlFor="track-order-id" className="block text-xs font-bold text-charcoal">
              Order Number / Reference
            </label>
            <input
              id="track-order-id"
              type="text"
              required
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="e.g. SB-UK-A1B2C3"
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal uppercase focus:border-forest focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="track-email" className="block text-xs font-bold text-charcoal">
              Billing Email
            </label>
            <input
              id="track-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.co.uk"
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] w-full rounded-md bg-forest px-6 text-sm font-bold text-white hover:bg-forest-deep disabled:opacity-60"
          >
            {loading ? 'Checking Order...' : 'Track Order'}
          </button>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-800"
          >
            {error}
          </div>
        )}

        {trackedOrder && statusMeta && (
          <div className="mt-6 rounded-xl border border-[#eaeaec] bg-[#f8f7fa] p-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eaeaec] pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-forest">
                  {trackedOrder.orderReference}
                </p>
                <p className="text-xs text-charcoal-muted">
                  Destination: {trackedOrder.city}, {trackedOrder.country} · {trackedOrder.shippingLabel}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.color}`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {statusMeta.label}
              </span>
            </div>

            {trackedOrder.trackingNumber ? (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-900">
                <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Courier Tracking Number:{' '}
                  <strong className="font-mono">{trackedOrder.trackingNumber}</strong>
                </span>
              </div>
            ) : (
              <p className="mt-3 text-xs text-charcoal-muted">
                Tracking number will appear here as soon as your parcel is dispatched.
              </p>
            )}

            <ul className="mt-4 divide-y divide-[#eaeaec] text-xs">
              {trackedOrder.items.map((item, idx) => (
                <li key={`${item.sku}-${idx}`} className="flex justify-between py-2">
                  <span>
                    <strong className="text-[#191919]">{item.name}</strong> ({item.variantLabel} ×{' '}
                    {item.quantity})
                  </span>
                  <span className="font-semibold text-[#191919] tabular-nums">
                    {formatGbp(item.unitPriceGbp * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex justify-between border-t border-[#eaeaec] pt-3 text-sm font-extrabold text-[#191919]">
              <span>Order Total</span>
              <span>{formatGbp(trackedOrder.totalGbp)}</span>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#eaeaec] pt-5 text-xs text-charcoal-muted">
          <span>Need tracking assistance? Email {SITE_CONFIG.supportEmail}</span>
          <ContactIconRow
            variant="compact-buttons"
            location="order"
            pageType="track_order"
            params={{
              ctx: 'order',
              ot: trackedOrder?.contactOrderToken,
            }}
          />
        </div>
      </div>
    </div>
  );
}
