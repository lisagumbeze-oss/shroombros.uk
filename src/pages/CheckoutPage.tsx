import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Globe,
  Landmark,
  Lock,
  Plane,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { ContactIconRow } from '../components/ui/ContactIcons';
import { useContactContext } from '../context/ContactContext';
import { useBag } from '../context/BagContext';
import { useRouter } from '../context/RouterContext';
import { SITE_CONFIG } from '../services/config';
import { formatGbp } from '../shared/compliance';
import { calculateSeasonalPromoDiscount } from '../shared/seasonalPromo';

type PaymentMethod = 'bank_transfer' | 'crypto';
type ShippingMethod = 'uk' | 'europe' | 'international';

const EUROPEAN_COUNTRIES = [
  'Austria',
  'Belgium',
  'Bulgaria',
  'Croatia',
  'Cyprus',
  'Czech Republic',
  'Denmark',
  'Estonia',
  'Finland',
  'France',
  'Germany',
  'Greece',
  'Hungary',
  'Iceland',
  'Ireland',
  'Italy',
  'Latvia',
  'Lithuania',
  'Luxembourg',
  'Malta',
  'Netherlands',
  'Norway',
  'Poland',
  'Portugal',
  'Romania',
  'Slovakia',
  'Slovenia',
  'Spain',
  'Sweden',
  'Switzerland',
] as const;

const INTERNATIONAL_COUNTRIES = [
  'United States',
  'Canada',
  'Australia',
  'New Zealand',
  'Japan',
  'Singapore',
  'South Africa',
  'United Arab Emirates',
  'Brazil',
  'Mexico',
  'Other International',
] as const;

const EUROPEAN_COUNTRY_SET = new Set<string>(EUROPEAN_COUNTRIES);

function resolveShippingMethodForCountry(country: string): ShippingMethod {
  if (country === 'United Kingdom') return 'uk';
  if (EUROPEAN_COUNTRY_SET.has(country)) return 'europe';
  return 'international';
}

const SHIPPING_OPTIONS: Record<
  ShippingMethod,
  {
    id: ShippingMethod;
    title: string;
    shortLabel: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    getCostGbp: (subtotalGbp: number) => number;
  }
> = {
  uk: {
    id: 'uk',
    title: 'UK Shipping (Tracked Priority)',
    shortLabel: 'UK Shipping',
    subtitle: 'Discreet tracked delivery across the United Kingdom (1–3 business days). Free on orders over £500.',
    icon: Truck,
    getCostGbp: (subtotal) => (subtotal > 500 ? 0 : 9.99),
  },
  europe: {
    id: 'europe',
    title: 'European Shipping (Tracked EU Delivery)',
    shortLabel: 'European Shipping',
    subtitle: 'Discreet tracked courier delivery across Europe (3–7 business days).',
    icon: Globe,
    getCostGbp: () => 19.99,
  },
  international: {
    id: 'international',
    title: 'International Shipping (Worldwide Tracked)',
    shortLabel: 'International Shipping',
    subtitle: 'Discreet worldwide tracked airmail delivery (5–12 business days).',
    icon: Plane,
    getCostGbp: () => 29.99,
  },
};

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  title: string;
  subtitle: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
    {
      id: 'bank_transfer',
      title: 'UK Bank Transfer (Faster Payments)',
      subtitle: 'Receive UK banking details & your unique order reference immediately after placing your order.',
      icon: Landmark,
    },
    {
      id: 'crypto',
      title: 'Cryptocurrency (BTC / ETH / LTC / Monero)',
      subtitle: 'Instant 5% discount applied automatically at checkout. Fast, discreet settlement with wallet details provided upon confirmation.',
      badge: '5% OFF',
      icon: ShieldCheck,
    },
  ];

export function CheckoutPage() {
  const { navigate } = useRouter();
  const { setOrderContext } = useContactContext();
  const {
    items,
    subtotalGbp,
    totalBulkSavingsGbp,
    minimumOrderGbp,
    meetsMinimumOrder,
    remainingForMinimumOrderGbp,
    clearBag,
  } = useBag();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('United Kingdom');
  const [customCountry, setCustomCountry] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [postcode, setPostcode] = useState('');
  const [notes, setNotes] = useState('');
  const [excludeFromSocialProof, setExcludeFromSocialProof] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderReference: string;
    contactOrderToken?: string;
    totalGbp: number;
    shippingGbp: number;
    cryptoDiscountGbp: number;
    shippingLabel: string;
    paymentMethod: PaymentMethod;
    email: string;
  } | null>(null);

  const shippingMethod = resolveShippingMethodForCountry(selectedCountry);
  const selectedShipping = SHIPPING_OPTIONS[shippingMethod];
  const shippingGbp = selectedShipping.getCostGbp(subtotalGbp);
  const seasonalPromo = calculateSeasonalPromoDiscount(subtotalGbp, {
    hasBulkTierDiscount: totalBulkSavingsGbp > 0,
  });
  const seasonalDiscountGbp = seasonalPromo.discountGbp;
  const discountedSubtotalGbp = Math.max(0, subtotalGbp - seasonalDiscountGbp);
  const cryptoDiscountGbp =
    paymentMethod === 'crypto' ? Math.round(discountedSubtotalGbp * 0.05 * 100) / 100 : 0;
  const potentialCryptoSavingsGbp = Math.round(discountedSubtotalGbp * 0.05 * 100) / 100;
  const totalGbp =
    Math.round((discountedSubtotalGbp - cryptoDiscountGbp + shippingGbp) * 100) / 100;
  const resolvedCountry =
    selectedCountry === 'Other International' ? customCountry.trim() : selectedCountry;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetsMinimumOrder) {
      setError(`Minimum order is ${formatGbp(minimumOrderGbp)}.`);
      return;
    }
    if (!resolvedCountry) {
      setError('Please enter your destination country.');
      return;
    }
    if (phone.trim().length < 6) {
      setError('Please enter a valid contact phone number.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          country: resolvedCountry,
          addressLine1: addressLine1.trim(),
          city: city.trim(),
          postcode: postcode.trim(),
          notes: notes.trim(),
          excludeFromSocialProof,
          shippingMethod,
          paymentMethod,
          items: items.map((item) => ({
            sku: item.sku,
            name: item.name,
            variantLabel:
              item.discountPercent > 0
                ? `${item.variantLabel} (${item.tierLabel} -${item.discountPercent}%)`
                : item.variantLabel,
            quantity: item.quantity,
            basePriceGbp: item.basePriceGbp,
            salePriceGbp: item.salePriceGbp,
            unitPriceGbp: item.unitPriceGbp,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.accepted) {
        setError(data.error || 'Unable to submit order. Please check your details.');
        return;
      }
      const nextConfirmed = {
        orderReference: data.orderReference,
        contactOrderToken:
          typeof data.contactOrderToken === 'string' ? data.contactOrderToken : undefined,
        totalGbp: data.totalGbp,
        shippingGbp: data.shippingGbp,
        cryptoDiscountGbp: Number(data.cryptoDiscountGbp ?? 0),
        shippingLabel: data.shippingLabel || selectedShipping.shortLabel,
        paymentMethod,
        email: email.trim(),
      };
      setConfirmedOrder(nextConfirmed);
      setOrderContext(
        nextConfirmed.contactOrderToken
          ? { orderToken: nextConfirmed.contactOrderToken }
          : null
      );
      clearBag();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError('Network error while submitting order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="light-card rounded-2xl p-6 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="mt-4 text-xs font-bold tracking-wider text-forest uppercase">
            Order Received
          </p>
          <h1 className="mt-1 font-display text-3xl text-[#191919]">
            Thank You for Your Order!
          </h1>
          <p className="mt-3 text-sm text-charcoal-muted">
            Your order reference is{' '}
            <strong className="font-mono text-[#191919]">{confirmedOrder.orderReference}</strong>.
            A confirmation has been logged for{' '}
            <strong className="text-[#191919]">{confirmedOrder.email}</strong>.
          </p>

          <div className="mt-6 rounded-xl border border-[#eaeaec] bg-[#f8f7fa] p-5 text-left text-sm">
            {confirmedOrder.cryptoDiscountGbp > 0 && (
              <div className="flex justify-between py-1 text-emerald-700">
                <span className="font-semibold">5% Crypto Payment Discount</span>
                <span className="font-bold">-{formatGbp(confirmedOrder.cryptoDiscountGbp)}</span>
              </div>
            )}
            <div className="flex justify-between py-1">
              <span className="text-charcoal-muted">{confirmedOrder.shippingLabel}</span>
              <span className="font-semibold text-[#191919]">
                {confirmedOrder.shippingGbp === 0 ? 'Free' : formatGbp(confirmedOrder.shippingGbp)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#eaeaec] pt-2 text-base font-extrabold text-[#191919]">
              <span>Order Total</span>
              <span>{formatGbp(confirmedOrder.totalGbp)}</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-charcoal-muted">
              Our dispatch team will send your payment instructions via email (
              {SITE_CONFIG.supportEmail}). For instant payment instructions and same-day dispatch,
              tap WhatsApp below and quote{' '}
              <strong className="font-mono text-[#191919]">{confirmedOrder.orderReference}</strong>.
            </p>
          </div>

          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <ContactIconRow
              variant="buttons"
              location="order"
              pageType="order_confirmation"
              params={{
                ctx: 'order',
                ot: confirmedOrder.contactOrderToken,
              }}
              whatsappLabel="Complete Payment via WhatsApp"
              telegramLabel="Message on Telegram"
              className="justify-center"
            />
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="min-h-[44px] rounded-xl border border-[#eaeaec] bg-white px-6 text-sm font-bold text-charcoal hover:border-forest hover:text-forest"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <ShoppingBag className="mx-auto h-10 w-10 text-charcoal-muted" aria-hidden="true" />
        <h1 className="mt-4 font-display text-3xl text-[#191919]">Your Bag Is Empty</h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          Add at least {formatGbp(minimumOrderGbp)} of products to proceed to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 min-h-[44px] rounded-xl bg-forest px-6 text-sm font-bold text-white hover:bg-forest-deep"
        >
          Browse Shop
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-forest hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Shop
      </button>

      <h1 className="mt-3 font-display text-3xl font-normal text-[#191919] sm:text-4xl">
        Checkout
      </h1>
      <p className="mt-1.5 text-sm text-charcoal-muted">
        Discreet tracked UK, European &amp; International delivery · Minimum order{' '}
        {formatGbp(minimumOrderGbp)}.
      </p>

      {!meetsMinimumOrder && (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Add <strong>{formatGbp(remainingForMinimumOrderGbp)}</strong> more to your bag to reach
          the <strong>{formatGbp(minimumOrderGbp)}</strong> minimum order before placing your order.
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Delivery, Shipping & Payment Form */}
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
          <div className="light-card rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-xl text-[#191919]">1. Delivery Details</h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="chk-name" className="block text-xs font-bold text-charcoal">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Taylor"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="chk-email" className="block text-xs font-bold text-charcoal">
                  Email Address *
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.co.uk"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs font-bold text-charcoal">
                  Phone Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+44 7700 900000"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-country" className="block text-xs font-bold text-charcoal">
                  Country / Region *
                </label>
                <select
                  id="chk-country"
                  required
                  value={selectedCountry}
                  onChange={(e) => setSelectedCountry(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                >
                  <optgroup label="United Kingdom">
                    <option value="United Kingdom">United Kingdom</option>
                  </optgroup>
                  <optgroup label="Europe">
                    {EUROPEAN_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="International">
                    {INTERNATIONAL_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <p className="mt-1 text-[11px] text-charcoal-muted">
                  Your selected country automatically sets the available shipping method below.
                </p>
              </div>

              {selectedCountry === 'Other International' && (
                <div className="sm:col-span-2">
                  <label htmlFor="chk-custom-country" className="block text-xs font-bold text-charcoal">
                    Enter Your Country *
                  </label>
                  <input
                    id="chk-custom-country"
                    type="text"
                    required
                    value={customCountry}
                    onChange={(e) => setCustomCountry(e.target.value)}
                    placeholder="Enter destination country"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label htmlFor="chk-addr" className="block text-xs font-bold text-charcoal">
                  Street Address *
                </label>
                <input
                  id="chk-addr"
                  type="text"
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="Flat 4, 22 High Street"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="chk-city" className="block text-xs font-bold text-charcoal">
                  Town / City *
                </label>
                <input
                  id="chk-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder={shippingMethod === 'uk' ? 'London' : 'City'}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="chk-postcode" className="block text-xs font-bold text-charcoal">
                  {shippingMethod === 'uk' ? 'UK Postcode *' : 'Postal / ZIP Code *'}
                </label>
                <input
                  id="chk-postcode"
                  type="text"
                  required
                  value={postcode}
                  onChange={(e) => setPostcode(e.target.value)}
                  placeholder={shippingMethod === 'uk' ? 'SW1A 1AA' : 'Postal / ZIP code'}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal uppercase focus:border-forest focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-notes" className="block text-xs font-bold text-charcoal">
                  Delivery Notes (Optional)
                </label>
                <textarea
                  id="chk-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Safe place instructions or order notes..."
                  className="mt-1.5 w-full rounded-xl border border-[#d6d6dc] bg-white p-3 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="light-card rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-xl text-[#191919]">2. Shipping Method</h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              Showing shipping option for{' '}
              <strong className="text-[#191919]">
                {resolvedCountry || selectedCountry}
              </strong>
              .
            </p>
            <div className="mt-4">
              {(() => {
                const Icon = selectedShipping.icon;
                return (
                  <div className="flex items-start justify-between gap-3.5 rounded-xl border border-forest bg-[#fdf3f9]/60 p-4 ring-1 ring-forest/25">
                    <div className="flex items-start gap-3.5">
                      <input
                        type="radio"
                        name="shippingMethod"
                        value={selectedShipping.id}
                        checked
                        readOnly
                        className="mt-1 h-4 w-4 accent-forest"
                      />
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-bold text-[#191919]">{selectedShipping.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-charcoal-muted">
                          {selectedShipping.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#191919] shadow-2xs tabular-nums">
                      {shippingGbp === 0 ? 'Free' : formatGbp(shippingGbp)}
                    </span>
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="light-card rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-xl text-[#191919]">3. Payment Method</h2>
            <div className="mt-4 space-y-3">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const selected = paymentMethod === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-all ${selected
                      ? 'border-forest bg-[#fdf3f9]/60 ring-1 ring-forest/25'
                      : 'border-[#eaeaec] bg-white hover:border-forest/40'
                      }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={opt.id}
                      checked={selected}
                      onChange={() => setPaymentMethod(opt.id)}
                      className="mt-1 h-4 w-4 accent-forest"
                    />
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#191919]">{opt.title}</p>
                        {opt.badge && (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-emerald-800">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-charcoal-muted">
                        {opt.subtitle}
                      </p>
                      {opt.id === 'crypto' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate('/how-to-pay-with-crypto');
                          }}
                          className="mt-1.5 inline-flex items-center text-[11px] font-bold text-forest underline underline-offset-2 hover:text-forest-deep"
                        >
                          New to Crypto? View MoonPay / Coinbase payment guide →
                        </button>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
              {error}
            </div>
          )}

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#eaeaec] bg-[#f8f7fa] p-3.5 text-xs text-charcoal-muted">
            <input
              type="checkbox"
              checked={excludeFromSocialProof}
              onChange={(e) => setExcludeFromSocialProof(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-forest"
            />
            <span>
              Do not include my purchase in anonymized recent-order notices (only product name and
              general city/country are ever shown; no personal details).
            </span>
          </label>

          <button
            type="submit"
            disabled={!meetsMinimumOrder || submitting}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-forest px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? 'Placing Order...'
                : `Place Order — ${formatGbp(totalGbp)}`}
            </span>
          </button>
        </form>

        {/* Right: Sticky Order Summary */}
        <aside className="lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
          <div className="light-card rounded-2xl p-6">
            <h2 className="font-display text-xl text-[#191919]">Order Summary</h2>
            <ul className="mt-4 divide-y divide-[#eaeaec]">
              {items.map((item) => (
                <li key={item.sku} className="flex items-center gap-3 py-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#eaeaec] bg-[#f8f7fa] p-1">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.imageAlt}
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#191919]">{item.name}</p>
                    <p className="text-xs text-charcoal-muted">
                      {item.variantLabel} × {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-[#191919] tabular-nums">
                    {formatGbp(item.unitPriceGbp * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-[#eaeaec] pt-4 text-sm tabular-nums">
              <div className="flex justify-between text-charcoal-muted">
                <span>Subtotal</span>
                <span className="font-semibold text-[#191919]">{formatGbp(subtotalGbp)}</span>
              </div>
              {totalBulkSavingsGbp > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span className="font-semibold">Wholesale Tier Savings Included</span>
                  <span className="font-bold">-{formatGbp(totalBulkSavingsGbp)}</span>
                </div>
              )}
              {seasonalDiscountGbp > 0 && seasonalPromo.appliedLabel && (
                <div className="flex justify-between text-forest">
                  <span className="font-semibold">{seasonalPromo.appliedLabel}</span>
                  <span className="font-bold">-{formatGbp(seasonalDiscountGbp)}</span>
                </div>
              )}
              {cryptoDiscountGbp > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span className="font-semibold">5% Crypto Discount</span>
                  <span className="font-bold">-{formatGbp(cryptoDiscountGbp)}</span>
                </div>
              )}
              <div className="flex justify-between text-charcoal-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[#2aded7]" aria-hidden="true" />
                  {selectedShipping.shortLabel}
                </span>
                <span className="font-semibold text-[#191919]">
                  {shippingGbp === 0 ? 'Free' : formatGbp(shippingGbp)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#eaeaec] pt-3 text-base font-extrabold text-[#191919]">
                <span>Total (GBP)</span>
                <span>{formatGbp(totalGbp)}</span>
              </div>
              {paymentMethod !== 'crypto' && potentialCryptoSavingsGbp > 0 && (
                <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  Pay with <strong>Cryptocurrency</strong> to save{' '}
                  <strong>5% ({formatGbp(potentialCryptoSavingsGbp)})</strong> on this order.
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
