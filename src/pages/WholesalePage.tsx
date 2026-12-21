import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  ChevronDown,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { useBag } from '../context/BagContext';
import { useRouter } from '../context/RouterContext';
import { fetchPublishedCatalogueWithMeta } from '../services/catalogueClient';
import { SITE_CONFIG } from '../services/config';
import { formatGbp } from '../shared/compliance';
import type { PublicProduct } from '../shared/types';
import {
  getLineTotalGbp,
  getTiers,
  WHOLESALE_CONFIG,
} from '../shared/wholesale';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose Your Products',
    desc: 'Browse our live UK catalogue below or on the Shop page — every published item is open for public bulk ordering.',
  },
  {
    step: '02',
    title: 'Set Bulk Quantities',
    desc: `Order ${WHOLESALE_CONFIG.moq}+ units of any item to automatically unlock 5%, 10%, or 15% tiered wholesale savings.`,
  },
  {
    step: '03',
    title: 'Checkout as Usual',
    desc: 'Add everything to your bag in one click and complete checkout via UK Bank Transfer or Cryptocurrency (extra 5% OFF).',
  },
  {
    step: '04',
    title: 'Fast Discreet Delivery',
    desc: 'Air-tight sealed, unmarked parcels dispatched with tracking across the UK (Free over £500), Europe, and Worldwide.',
  },
] as const;

const WHOLESALE_FAQS = [
  {
    q: 'What is the minimum order quantity (MOQ) for wholesale discounts?',
    a: `Bulk tier discounts start automatically at ${WHOLESALE_CONFIG.moq} units per item (5% OFF for 10–49 units, 10% OFF for 50–99 units, and 15% OFF for 100+ units). No trade account or approval is required.`,
  },
  {
    q: 'Can I combine Crypto 5% OFF with wholesale bulk tiers?',
    a: 'Yes! Your bulk quantity tier lowers the unit price in your bag, and selecting Cryptocurrency (BTC / ETH / LTC / Monero) at checkout applies an additional 5% payment discount to your order subtotal.',
  },
  {
    q: 'How is shipping handled for large UK, European, and International bulk orders?',
    a: 'All UK orders over £500 qualify for FREE tracked UK Priority delivery (1–3 business days). European tracked courier shipping is £19.99 (3–7 business days) and International tracked airmail is £29.99 (5–12 business days).',
  },
  {
    q: 'Do you offer custom pricing for 500+ unit orders?',
    a: 'Yes — for 500+ units or bespoke recurring wholesale allocations, submit the Large-Order Inquiry form below or message us on WhatsApp for a tailored quote.',
  },
  {
    q: 'What payment methods are accepted for bulk orders?',
    a: 'We accept UK Bank Transfer (Faster Payments) and Cryptocurrency (BTC, ETH, LTC, and Monero).',
  },
] as const;

export function WholesalePage() {
  const { navigate } = useRouter();
  const { addBulkItems } = useBag();

  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [addedBanner, setAddedBanner] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Large-order inquiry form
  const [inqName, setInqName] = useState('');
  const [inqEmail, setInqEmail] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqProduct, setInqProduct] = useState('');
  const [inqQty, setInqQty] = useState('500+');
  const [inqMessage, setInqMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [inqStatus, setInqStatus] = useState<{
    state: 'idle' | 'submitting' | 'success' | 'error';
    message?: string;
  }>({ state: 'idle' });

  const tiers = getTiers();

  // Dynamic SEO title & meta description for /wholesale
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Wholesale & Bulk Magic Mushroom Orders UK (Save Up to 15%) | Shroom Bros UK';
    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') ?? '';
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Order magic mushrooms, gummies, chocolates, and microdose capsules in bulk from Shroom Bros UK. Public tiered wholesale discounts up to 15% OFF plus 5% OFF Crypto.'
      );
    }
    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchPublishedCatalogueWithMeta({ limit: 300 })
      .then((res) => {
        if (!active) return;
        setProducts(res.products.filter((p) => !p.enquiryOnly && p.variants.length > 0));
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) set.add(p.category);
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (category !== 'All' && p.category !== category) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [products, search, category]);

  const selectedEntries = useMemo(() => {
    const entries: Array<{
      product: PublicProduct;
      variant: PublicProduct['variants'][number];
      quantity: number;
      lineTotalGbp: number;
      savingsGbp: number;
      discountPercent: number;
    }> = [];
    for (const product of products) {
      const qty = quantities[product.id] ?? 0;
      if (qty <= 0) continue;
      const variant = product.variants[0];
      if (!variant) continue;
      const base = variant.priceGbp ?? variant.salePriceGbp ?? product.priceGbp ?? 0;
      if (base <= 0) continue;
      const calc = getLineTotalGbp(base, variant.salePriceGbp, qty);
      entries.push({
        product,
        variant,
        quantity: qty,
        lineTotalGbp: calc.lineTotalGbp,
        savingsGbp: calc.savingsGbp,
        discountPercent: calc.discountPercent,
      });
    }
    return entries;
  }, [products, quantities]);

  const builderTotals = useMemo(() => {
    const totalUnits = selectedEntries.reduce((s, e) => s + e.quantity, 0);
    const totalGbp =
      Math.round(selectedEntries.reduce((s, e) => s + e.lineTotalGbp, 0) * 100) / 100;
    const totalSavingsGbp =
      Math.round(selectedEntries.reduce((s, e) => s + e.savingsGbp, 0) * 100) / 100;
    return { totalUnits, totalGbp, totalSavingsGbp };
  }, [selectedEntries]);

  const handleSetQty = (productId: string, raw: number) => {
    const clean = Math.max(0, Math.min(WHOLESALE_CONFIG.maxLineQty, Math.floor(raw || 0)));
    setQuantities((prev) => ({ ...prev, [productId]: clean }));
  };

  const handleAddAllToCart = () => {
    if (selectedEntries.length === 0) return;
    addBulkItems(
      selectedEntries.map((e) => ({
        product: e.product,
        variant: e.variant,
        quantity: e.quantity,
      }))
    );
    setAddedBanner(
      `Added ${builderTotals.totalUnits} units across ${selectedEntries.length} product(s) to your bag.`
    );
    setQuantities({});
    window.setTimeout(() => setAddedBanner(null), 5000);
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInqStatus({ state: 'submitting' });
    try {
      const res = await fetch('/api/wholesale-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: inqName.trim(),
          email: inqEmail.trim(),
          phone: inqPhone.trim(),
          productInterest: inqProduct.trim(),
          estimatedQuantity: inqQty.trim(),
          message: inqMessage.trim(),
          website: honeypot,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.accepted) {
        setInqStatus({
          state: 'error',
          message: data.error || 'Please check your inquiry details and try again.',
        });
        return;
      }
      setInqStatus({ state: 'success', message: data.message });
      setInqName('');
      setInqEmail('');
      setInqPhone('');
      setInqProduct('');
      setInqMessage('');
    } catch {
      setInqStatus({
        state: 'error',
        message: 'Network error submitting inquiry. Please try again or message us on WhatsApp.',
      });
    }
  };

  // JSON-LD Structured Data (FAQPage + BreadcrumbList)
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: WHOLESALE_FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_CONFIG.domain },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Wholesale & Bulk Orders',
        item: `${SITE_CONFIG.domain}/wholesale`,
      },
    ],
  };

  return (
    <div className="bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* 1. Hero Section */}
        <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10 lg:p-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
            <Boxes className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Public Wholesale · No Account Approval Needed</span>
          </div>

          <h1 className="mt-4 font-display text-3xl leading-tight font-normal tracking-tight text-[#191919] sm:text-5xl">
            Wholesale &amp; Bulk Orders
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Save up to <strong className="text-forest">15% automatically</strong> with tiered bulk
            pricing starting at just {WHOLESALE_CONFIG.moq} units — plus an extra{' '}
            <strong className="text-emerald-700">5% OFF</strong> when paying with Cryptocurrency
            and <strong className="text-[#191919]">Free Tracked UK Shipping</strong> on orders over
            £500.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#bulk-order-builder"
              className="sb-btn-press inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-bold text-white shadow-sm hover:bg-forest-deep"
            >
              <span>Shop Wholesale Products</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#large-order-inquiry"
              className="sb-btn-press inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#eaeaec] bg-white px-5 text-sm font-bold text-[#191919] hover:border-forest hover:text-forest"
            >
              <span>Ask About 500+ Unit Orders</span>
            </a>
          </div>
        </section>

        {/* 2. Tier Pricing Table (pulled live from WHOLESALE_CONFIG) */}
        <section data-reveal="fade-up" className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-forest uppercase">
                Transparent Volume Discounts
              </p>
              <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                Automatic Quantity Tier Pricing
              </h2>
            </div>
            <span className="text-xs text-charcoal-muted">
              Applied automatically in bag &amp; verified server-side at checkout
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tiers.map((tier) => {
              const isHighlighted = tier.discountPercent >= 10;
              return (
                <div
                  key={tier.id}
                  className={`rounded-2xl border p-6 ${
                    isHighlighted
                      ? 'border-forest/40 bg-[#fdf3f9]/60 shadow-2xs'
                      : 'border-[#eaeaec] bg-[#f8f7fa]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-wider text-forest uppercase">
                      {tier.label}
                    </span>
                    {tier.discountPercent > 0 && (
                      <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                        SAVE {tier.discountPercent}%
                      </span>
                    )}
                  </div>
                  <p className="mt-3 font-display text-3xl text-[#191919]">
                    {tier.maxQty ? `${tier.minQty}–${tier.maxQty}` : `${tier.minQty}+`}{' '}
                    <span className="font-sans text-sm font-medium text-charcoal-muted">units</span>
                  </p>
                  <p className="mt-2 text-xs text-charcoal-muted">
                    {tier.discountPercent === 0
                      ? 'Standard retail GBP pricing'
                      : `${tier.discountPercent}% automatic discount per unit`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. How It Works */}
        <section data-reveal="fade-up" className="mt-12">
          <h2 className="font-display text-2xl font-normal text-[#191919] sm:text-3xl">
            How Bulk Ordering Works
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-2xs"
              >
                <span className="font-mono text-xs font-extrabold text-forest">{item.step}</span>
                <h3 className="mt-2 font-display text-lg text-[#191919]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Interactive Bulk Order Builder */}
        <section
          id="bulk-order-builder"
          data-reveal="fade-up"
          className="mt-12 scroll-mt-24 rounded-3xl border border-[#eaeaec] bg-[#f8f7fa] p-5 sm:p-8"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-bold tracking-wider text-forest uppercase">
                Quick Bulk Order Builder
              </p>
              <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                Build Your Wholesale Bag
              </h2>
              <p className="mt-1 text-xs text-charcoal-muted sm:text-sm">
                Enter quantities (10+ unlocks 5%, 50+ unlocks 10%, 100+ unlocks 15%) and click{' '}
                <strong>Add All to Bag</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[210px] flex-1 sm:flex-none">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product or SKU..."
                  aria-label="Search wholesale products"
                  className="min-h-[42px] w-full rounded-xl border border-[#d6d6dc] bg-white pr-3 pl-9 text-xs text-charcoal focus:border-forest focus:outline-none"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter wholesale products by category"
                className="min-h-[42px] rounded-xl border border-[#d6d6dc] bg-white px-3 text-xs font-medium text-charcoal focus:border-forest focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {addedBanner && (
            <div
              role="status"
              className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{addedBanner}</span>
            </div>
          )}

          {/* Running Order Summary Sticky Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#eaeaec] bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm tabular-nums">
              <span>
                Selected:{' '}
                <strong className="text-[#191919]">{builderTotals.totalUnits} units</strong>
              </span>
              <span>
                Estimated Total:{' '}
                <strong className="text-[#191919]">{formatGbp(builderTotals.totalGbp)}</strong>
              </span>
              {builderTotals.totalSavingsGbp > 0 && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                  You Save {formatGbp(builderTotals.totalSavingsGbp)}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={selectedEntries.length === 0}
              onClick={handleAddAllToCart}
              className="sb-btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-forest px-5 text-xs font-bold text-white shadow-xs hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Add All to Bag</span>
            </button>
          </div>

          {/* Product Rows */}
          {loading ? (
            <div className="mt-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-white" />
              ))}
            </div>
          ) : (
            <div className="mt-5 overflow-hidden rounded-2xl border border-[#eaeaec] bg-white">
              {/* Desktop / Tablet: fixed-layout table fits all 5 columns without horizontal scroll */}
              <div className="hidden md:block">
                <table className="w-full table-fixed border-collapse text-left text-xs lg:text-sm">
                  <colgroup>
                    <col />
                    <col className="w-[82px] lg:w-[96px]" />
                    <col className="w-[186px] lg:w-[216px]" />
                    <col className="w-[144px] lg:w-[162px]" />
                    <col className="w-[104px] lg:w-[120px]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b border-[#eaeaec] bg-[#f8f7fa] text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">
                      <th className="px-3 py-3 lg:px-4">Product</th>
                      <th className="px-3 py-3 whitespace-nowrap lg:px-4">Retail</th>
                      <th className="px-3 py-3 whitespace-nowrap lg:px-4">Bulk Qty</th>
                      <th className="px-3 py-3 whitespace-nowrap lg:px-4">Tier Unit Price</th>
                      <th className="px-3 py-3 text-right whitespace-nowrap lg:px-4">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eaeaec]">
                    {filteredProducts.map((product) => {
                      const variant = product.variants[0];
                      if (!variant) return null;
                      const base = variant.priceGbp ?? variant.salePriceGbp ?? product.priceGbp ?? 0;
                      const qty = quantities[product.id] ?? 0;
                      const previewCalc = getLineTotalGbp(base, variant.salePriceGbp, Math.max(1, qty));
                      return (
                        <tr key={product.id} className="hover:bg-[#f8f7fa]/60">
                          <td className="px-3 py-3 lg:px-4">
                            <div className="flex min-w-0 items-center gap-3">
                              <img
                                src={product.images[0]?.url || '/logo.png'}
                                alt={product.name}
                                loading="lazy"
                                width={40}
                                height={40}
                                className="h-10 w-10 shrink-0 rounded-lg border border-[#eaeaec] bg-[#f8f7fa] object-contain p-0.5"
                              />
                              <div className="min-w-0 flex-1">
                                <button
                                  type="button"
                                  title={product.name}
                                  onClick={() => navigate(`/shop/${product.slug}`)}
                                  className="block w-full truncate text-left font-bold text-[#191919] hover:text-forest"
                                >
                                  {product.name}
                                </button>
                                <span className="block truncate text-[11px] text-charcoal-muted">
                                  {product.category} · {variant.label}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 font-mono text-xs whitespace-nowrap text-charcoal-muted tabular-nums lg:px-4">
                            {formatGbp(variant.salePriceGbp ?? base)}
                          </td>
                          <td className="px-3 py-3 lg:px-4">
                            <div className="flex items-center gap-1 lg:gap-1.5">
                              <input
                                type="number"
                                min={0}
                                max={WHOLESALE_CONFIG.maxLineQty}
                                value={qty}
                                onChange={(e) => handleSetQty(product.id, Number(e.target.value))}
                                aria-label={`Quantity for ${product.name}`}
                                className="min-h-[36px] w-16 rounded-lg border border-[#d6d6dc] bg-white px-2 text-center font-mono text-xs font-bold text-[#191919] focus:border-forest focus:outline-none lg:w-20"
                              />
                              {[10, 50, 100].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => handleSetQty(product.id, preset)}
                                  className={`rounded-md border px-1.5 py-1 text-[10px] font-bold lg:px-2 ${
                                    qty === preset
                                      ? 'border-forest bg-forest text-white'
                                      : 'border-[#eaeaec] bg-[#f8f7fa] text-charcoal-muted hover:border-forest hover:text-forest'
                                  }`}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap tabular-nums lg:px-4">
                            <span className="font-mono font-bold text-[#191919]">
                              {formatGbp(previewCalc.unitPriceGbp)}
                            </span>
                            {qty >= WHOLESALE_CONFIG.moq && previewCalc.discountPercent > 0 && (
                              <span className="ml-1.5 inline-block rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                -{previewCalc.discountPercent}%
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold whitespace-nowrap text-[#191919] tabular-nums lg:px-4">
                            {qty > 0 ? formatGbp(previewCalc.lineTotalGbp) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile: stacked cards with zero horizontal scroll */}
              <div className="divide-y divide-[#eaeaec] md:hidden">
                {filteredProducts.map((product) => {
                  const variant = product.variants[0];
                  if (!variant) return null;
                  const base = variant.priceGbp ?? variant.salePriceGbp ?? product.priceGbp ?? 0;
                  const qty = quantities[product.id] ?? 0;
                  const previewCalc = getLineTotalGbp(base, variant.salePriceGbp, Math.max(1, qty));
                  return (
                    <div key={product.id} className="space-y-3 p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={product.images[0]?.url || '/logo.png'}
                          alt={product.name}
                          loading="lazy"
                          width={40}
                          height={40}
                          className="h-10 w-10 shrink-0 rounded-lg border border-[#eaeaec] bg-[#f8f7fa] object-contain p-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            title={product.name}
                            onClick={() => navigate(`/shop/${product.slug}`)}
                            className="block w-full truncate text-left text-sm font-bold text-[#191919] hover:text-forest"
                          >
                            {product.name}
                          </button>
                          <span className="block truncate text-[11px] text-charcoal-muted">
                            {product.category} · {variant.label}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">
                          Bulk Qty
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={WHOLESALE_CONFIG.maxLineQty}
                            value={qty}
                            onChange={(e) => handleSetQty(product.id, Number(e.target.value))}
                            aria-label={`Quantity for ${product.name}`}
                            className="min-h-[38px] w-20 rounded-lg border border-[#d6d6dc] bg-white px-2.5 text-center font-mono text-xs font-bold text-[#191919] focus:border-forest focus:outline-none"
                          />
                          {[10, 50, 100].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => handleSetQty(product.id, preset)}
                              className={`rounded-md border px-2 py-1.5 text-[10px] font-bold ${
                                qty === preset
                                  ? 'border-forest bg-forest text-white'
                                  : 'border-[#eaeaec] bg-[#f8f7fa] text-charcoal-muted hover:border-forest hover:text-forest'
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#f8f7fa] px-3 py-2 text-xs tabular-nums">
                        <div>
                          <span className="block text-[10px] font-bold tracking-wider text-charcoal-muted uppercase">
                            Retail
                          </span>
                          <span className="font-mono text-charcoal-muted">
                            {formatGbp(variant.salePriceGbp ?? base)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold tracking-wider text-charcoal-muted uppercase">
                            Tier Unit
                          </span>
                          <span className="font-mono font-bold text-[#191919]">
                            {formatGbp(previewCalc.unitPriceGbp)}
                          </span>
                          {qty >= WHOLESALE_CONFIG.moq && previewCalc.discountPercent > 0 && (
                            <span className="ml-1 inline-block rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">
                              -{previewCalc.discountPercent}%
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] font-bold tracking-wider text-charcoal-muted uppercase">
                            Line Total
                          </span>
                          <span className="font-mono font-bold text-[#191919]">
                            {qty > 0 ? formatGbp(previewCalc.lineTotalGbp) : '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 5. Benefits & Trust */}
        <section data-reveal="fade-up" className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="light-card rounded-2xl p-6">
            <ShieldCheck className="h-6 w-6 text-forest" aria-hidden="true" />
            <h3 className="mt-3 font-display text-lg text-[#191919]">
              UK Bank Transfer &amp; 5% OFF Crypto
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
              Pay securely via UK Faster Payments or Cryptocurrency (BTC / ETH / LTC / Monero) for
              an extra automatic 5% checkout discount.
            </p>
          </div>
          <div className="light-card rounded-2xl p-6">
            <Truck className="h-6 w-6 text-forest" aria-hidden="true" />
            <h3 className="mt-3 font-display text-lg text-[#191919]">
              Free UK Priority Over £500
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
              Tracked UK Priority shipping is free on orders above £500. European (£19.99) and
              International (£29.99) tracked delivery also available.
            </p>
          </div>
          <div className="light-card rounded-2xl p-6">
            <PackageCheck className="h-6 w-6 text-forest" aria-hidden="true" />
            <h3 className="mt-3 font-display text-lg text-[#191919]">
              Air-Tight Sealed &amp; Protected
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
              Every bulk allocation is sanitized, glove-handled, air-tight sealed, and backed by
              our{' '}
              <button
                type="button"
                onClick={() => navigate('/returns-and-refund')}
                className="font-bold text-forest underline"
              >
                Returns &amp; Refund Policy
              </button>
              .
            </p>
          </div>
        </section>

        {/* 6. Large-Order Inquiry Form */}
        <section
          id="large-order-inquiry"
          data-reveal="fade-up"
          className="mt-12 scroll-mt-24 grid grid-cols-1 gap-8 rounded-3xl border border-[#eaeaec] bg-[#f8f7fa] p-6 sm:p-10 lg:grid-cols-12"
        >
          <div className="lg:col-span-5">
            <p className="text-xs font-bold tracking-wider text-forest uppercase">
              500+ Units &amp; Custom Quotes
            </p>
            <h2 className="mt-2 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
              Request a Custom Wholesale Quote
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
              Planning a 500+ unit order, recurring allocation, or multi-strain bundle? Send us your
              requirements and our UK wholesale desk will reply promptly from{' '}
              <strong className="text-[#191919]">{SITE_CONFIG.supportEmail}</strong>.
            </p>
            <a
              href={`${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
                `Hi Shroom Bros UK, I'd like to enquire about a custom wholesale/bulk order on ${SITE_CONFIG.domain}/wholesale.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#25D366] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#1ebe5d]"
            >
              <WhatsAppIcon className="h-4 w-4 text-white" />
              <span>Chat Wholesale Desk on WhatsApp</span>
            </a>
          </div>

          <form
            onSubmit={handleInquirySubmit}
            className="light-card grid grid-cols-1 gap-4 rounded-2xl bg-white p-6 sm:grid-cols-2 lg:col-span-7"
          >
            {/* Hidden honeypot field */}
            <input
              type="text"
              name="website"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />

            <div>
              <label htmlFor="wh-name" className="block text-xs font-bold text-charcoal">
                Full Name *
              </label>
              <input
                id="wh-name"
                type="text"
                required
                value={inqName}
                onChange={(e) => setInqName(e.target.value)}
                placeholder="Alex Taylor"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3 text-sm text-charcoal focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="wh-email" className="block text-xs font-bold text-charcoal">
                Email Address *
              </label>
              <input
                id="wh-email"
                type="email"
                required
                value={inqEmail}
                onChange={(e) => setInqEmail(e.target.value)}
                placeholder="alex@example.co.uk"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3 text-sm text-charcoal focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="wh-phone" className="block text-xs font-bold text-charcoal">
                Phone / WhatsApp (Optional)
              </label>
              <input
                id="wh-phone"
                type="text"
                value={inqPhone}
                onChange={(e) => setInqPhone(e.target.value)}
                placeholder="Optional contact number"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3 text-sm text-charcoal focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="wh-qty" className="block text-xs font-bold text-charcoal">
                Estimated Quantity
              </label>
              <input
                id="wh-qty"
                type="text"
                value={inqQty}
                onChange={(e) => setInqQty(e.target.value)}
                placeholder="e.g. 500+ units"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3 text-sm text-charcoal focus:border-forest focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="wh-product" className="block text-xs font-bold text-charcoal">
                Products / Categories of Interest
              </label>
              <input
                id="wh-product"
                type="text"
                value={inqProduct}
                onChange={(e) => setInqProduct(e.target.value)}
                placeholder="e.g. Golden Teacher Mushrooms, Shroom Gummies, Microdose Capsules"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3 text-sm text-charcoal focus:border-forest focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="wh-msg" className="block text-xs font-bold text-charcoal">
                Order Details *
              </label>
              <textarea
                id="wh-msg"
                rows={3}
                required
                value={inqMessage}
                onChange={(e) => setInqMessage(e.target.value)}
                placeholder="Tell us your target strains, packaging preferences, and delivery country..."
                className="mt-1 w-full rounded-xl border border-[#d6d6dc] bg-white p-3 text-sm text-charcoal focus:border-forest focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={inqStatus.state === 'submitting'}
                className="sb-btn-press min-h-[46px] w-full rounded-xl bg-forest px-6 text-sm font-bold text-white hover:bg-forest-deep disabled:opacity-60"
              >
                {inqStatus.state === 'submitting' ? 'Sending Inquiry...' : 'Submit Wholesale Inquiry'}
              </button>

              {inqStatus.state === 'success' && (
                <p role="status" className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                  {inqStatus.message}
                </p>
              )}
              {inqStatus.state === 'error' && (
                <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-800">
                  {inqStatus.message}
                </p>
              )}
            </div>
          </form>
        </section>

        {/* 7. Wholesale FAQ */}
        <section data-reveal="fade-up" className="mt-12">
          <h2 className="font-display text-2xl font-normal text-[#191919] sm:text-3xl">
            Wholesale Frequently Asked Questions
          </h2>
          <div className="mt-5 space-y-3">
            {WHOLESALE_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#eaeaec] bg-white"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-display text-base text-[#191919]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-forest transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div className="sb-accordion-content" data-open={isOpen ? 'true' : 'false'}>
                    <div className="sb-accordion-inner">
                      <p className="px-5 pb-4 text-sm leading-relaxed text-charcoal-muted">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 8. Final CTA Band */}
        <section
          data-reveal="fade-up"
          className="mt-12 rounded-3xl border border-[#eaeaec] bg-[#fdf3f9] p-6 text-center sm:p-10"
        >
          <Sparkles className="mx-auto h-6 w-6 text-forest" aria-hidden="true" />
          <h2 className="mt-2 font-display text-2xl text-[#191919] sm:text-3xl">
            Ready to Order in Bulk?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-charcoal-muted">
            Every tier discount calculates automatically in your bag — zero gatekeeping, instant
            checkout.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a
              href="#bulk-order-builder"
              className="sb-btn-press inline-flex min-h-[44px] items-center rounded-xl bg-forest px-6 text-sm font-bold text-white hover:bg-forest-deep"
            >
              Start Bulk Order
            </a>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="sb-btn-press min-h-[44px] rounded-xl border border-[#eaeaec] bg-white px-6 text-sm font-bold text-[#191919] hover:border-forest hover:text-forest"
            >
              Browse Full Shop
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
