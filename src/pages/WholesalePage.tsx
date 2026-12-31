import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Mail,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { ContactIconRow } from '../components/ui/ContactIcons';
import { useContactContext } from '../context/ContactContext';
import { serializeCartItemsParam } from '../shared/contactChannels';
import { useBag } from '../context/BagContext';
import { useRouter } from '../context/RouterContext';
import { fetchPublishedCatalogueWithMeta } from '../services/catalogueClient';
import { SITE_CONFIG } from '../services/config';
import { formatGbp } from '../shared/compliance';
import type { PublicProduct } from '../shared/types';
import {
  getLineTotalGbp,
  getNextTier,
  getTierForQty,
  getTiers,
  getTopTierDiscountPercent,
  WHOLESALE_CONFIG,
} from '../shared/wholesale';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose & Mix Products',
    desc: 'Pick any combination of strains, gummies, chocolates, or capsules — all units count together toward your bulk tier.',
  },
  {
    step: '02',
    title: 'Unlock Up to 30% OFF',
    desc: `Reach ${WHOLESALE_CONFIG.moq}+ total units to unlock 10% OFF and scale up to 30% OFF at 100+ units automatically.`,
  },
  {
    step: '03',
    title: 'Download Invoice or Checkout',
    desc: 'Download or email a PDF Proforma Invoice before paying, or proceed straight to Checkout with UK Bank Transfer or Crypto (extra 5% OFF).',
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
    a: `Mix-and-match wholesale discounts start automatically at just ${WHOLESALE_CONFIG.moq} total units across your cart (10% OFF for 6–11 units, 15% OFF for 12–24, 20% OFF for 25–49, 25% OFF for 50–99, and 30% OFF for 100+ units). No trade account or approval is required.`,
  },
  {
    q: 'Can I get an invoice before I pay?',
    a: 'Yes! Once you select your products and quantities in the Bulk Order Builder below (minimum 6 total units), click "Download your invoice" for an instant PDF Proforma Invoice or "Send invoice by email" to receive it with a 7-day Resume Order link.',
  },
  {
    q: 'Can I mix and match different products to reach a higher tier?',
    a: 'Yes — whole-cart mix-and-match counting is enabled by default. All eligible units in your selection count together toward the highest discount tier.',
  },
  {
    q: 'Can I combine Crypto 5% OFF with wholesale bulk tiers?',
    a: 'Yes! Your bulk quantity tier lowers every unit price in your bag, and selecting Cryptocurrency (BTC / ETH / LTC / Monero) at checkout applies an additional 5% payment discount to your order subtotal.',
  },
  {
    q: 'How is shipping handled for large UK, European, and International bulk orders?',
    a: 'All UK orders over £500 qualify for FREE tracked UK Priority delivery (1–3 business days). European tracked courier shipping is £19.99 (3–7 business days) and International tracked airmail is £29.99 (5–12 business days).',
  },
] as const;

export function WholesalePage() {
  const { navigate, searchParams } = useRouter();
  const { addBulkItems } = useBag();

  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Invoice download & email modal state
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [invEmail, setInvEmail] = useState('');
  const [invName, setInvName] = useState('');
  const [invNotes, setInvNotes] = useState('');
  const [invCopyToStore, setInvCopyToStore] = useState(false);
  const [invHoneypot, setInvHoneypot] = useState('');
  const [invSending, setInvSending] = useState(false);
  const [invFeedback, setInvFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  );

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
  const topDiscount = getTopTierDiscountPercent();

  // Dynamic SEO title & canonical (canonicalize ?invoice= back to /wholesale)
  useEffect(() => {
    const prevTitle = document.title;
    document.title = `Wholesale & Bulk Orders UK (Save Up to ${topDiscount}%) | Shroom Bros UK`;
    return () => {
      document.title = prevTitle;
    };
  }, [topDiscount]);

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

  // Restore selection from ?invoice=<token> resume link
  useEffect(() => {
    const token = searchParams.get('invoice');
    if (!token || products.length === 0) return;
    let active = true;
    fetch(`/api/wholesale/invoice/resume/${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            invoiceNumber: string;
            expired: boolean;
            items: Array<{ productId: string; quantity: number }>;
          } | null
        ) => {
          if (!active || !data) return;
          const restored: Record<string, number> = {};
          for (const item of data.items) {
            restored[item.productId] = item.quantity;
          }
          setQuantities(restored);
          setStatusMessage(
            data.expired
              ? `Restored selection from expired Proforma Invoice ${data.invoiceNumber} — recalculated at current live prices.`
              : `Restored your selection from Proforma Invoice ${data.invoiceNumber}.`
          );
        }
      )
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [searchParams, products.length]);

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

  // Mix-and-match whole-cart unit total
  const wholeCartSelectedUnits = useMemo(
    () => Object.values(quantities).reduce((sum, q) => sum + (q > 0 ? q : 0), 0),
    [quantities]
  );

  const activeCartTier = useMemo(
    () => getTierForQty(Math.max(1, wholeCartSelectedUnits)),
    [wholeCartSelectedUnits]
  );
  const nextCartTier = useMemo(
    () => getNextTier(wholeCartSelectedUnits),
    [wholeCartSelectedUnits]
  );

  const selectedEntries = useMemo(() => {
    const entries: Array<{
      product: PublicProduct;
      variant: PublicProduct['variants'][number];
      quantity: number;
      unitPriceGbp: number;
      lineTotalGbp: number;
      regularLineTotalGbp: number;
      savingsGbp: number;
      discountPercent: number;
      tierLabel: string;
    }> = [];
    const tierQty =
      WHOLESALE_CONFIG.tierCountingMode === 'wholeCart' ? wholeCartSelectedUnits : undefined;

    for (const product of products) {
      const qty = quantities[product.id] ?? 0;
      if (qty <= 0) continue;
      const variant = product.variants[0];
      if (!variant) continue;
      const base = variant.priceGbp ?? variant.salePriceGbp ?? product.priceGbp ?? 0;
      if (base <= 0) continue;
      const calc = getLineTotalGbp(base, variant.salePriceGbp, qty, tierQty);
      entries.push({
        product,
        variant,
        quantity: qty,
        unitPriceGbp: calc.unitPriceGbp,
        lineTotalGbp: calc.lineTotalGbp,
        regularLineTotalGbp: calc.regularLineTotalGbp,
        savingsGbp: calc.savingsGbp,
        discountPercent: calc.discountPercent,
        tierLabel: calc.tierLabel,
      });
    }
    return entries;
  }, [products, quantities, wholeCartSelectedUnits]);

  const wholesaleItemsParam = useMemo(
    () =>
      serializeCartItemsParam(
        selectedEntries.map((e) => ({
          sku: e.variant.sku,
          slug: e.product.slug,
          quantity: e.quantity,
        }))
      ),
    [selectedEntries]
  );

  const { setWholesaleContext } = useContactContext();
  useEffect(() => {
    setWholesaleContext({
      itemsParam: wholesaleItemsParam || undefined,
      category: category !== 'All' ? category : undefined,
    });
    return () => setWholesaleContext(null);
  }, [wholesaleItemsParam, category, setWholesaleContext]);

  const builderTotals = useMemo(() => {
    const totalUnits = selectedEntries.reduce((s, e) => s + e.quantity, 0);
    const totalGbp =
      Math.round(selectedEntries.reduce((s, e) => s + e.lineTotalGbp, 0) * 100) / 100;
    const totalSavingsGbp =
      Math.round(selectedEntries.reduce((s, e) => s + e.savingsGbp, 0) * 100) / 100;
    return { totalUnits, totalGbp, totalSavingsGbp };
  }, [selectedEntries]);

  const meetsInvoiceMoq = builderTotals.totalUnits >= WHOLESALE_CONFIG.moq;

  const handleSetQty = (productId: string, raw: number) => {
    const clean = Math.max(0, Math.min(WHOLESALE_CONFIG.maxLineQty, Math.floor(raw || 0)));
    setQuantities((prev) => ({ ...prev, [productId]: clean }));
  };

  const handleProceedToCheckout = () => {
    if (selectedEntries.length === 0) return;
    addBulkItems(
      selectedEntries.map((e) => ({
        product: e.product,
        variant: e.variant,
        quantity: e.quantity,
      }))
    );
    navigate('/checkout');
  };

  const handleDownloadInvoice = async () => {
    if (!meetsInvoiceMoq || downloadingPdf) return;
    setDownloadingPdf(true);
    setErrorBanner(null);
    setStatusMessage('Generating your server-verified Proforma Invoice PDF...');
    try {
      const res = await fetch('/api/wholesale/invoice/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selections: selectedEntries.map((e) => ({
            productId: e.product.id,
            variantId: e.variant.id,
            quantity: e.quantity,
          })),
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setErrorBanner(errData.error || 'Unable to generate invoice PDF. Please try again.');
        setStatusMessage(null);
        return;
      }
      const invoiceNum = res.headers.get('X-Invoice-Number') || 'PROFORMA';
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Invoice-ShroomBrosUK-${invoiceNum}-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 10000);
      setStatusMessage(`Proforma Invoice ${invoiceNum} downloaded.`);
    } catch {
      setErrorBanner('Network error while generating PDF invoice. Please retry.');
      setStatusMessage(null);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleExportCsv = () => {
    if (!meetsInvoiceMoq) return;
    const headers = ['SKU', 'Product', 'Category', 'Size/Variant', 'Qty', 'Tier Unit (GBP)', 'Discount %', 'Line Total (GBP)'];
    const rows = selectedEntries.map((e) => [
      e.variant.sku || e.product.sku,
      `"${e.product.name.replace(/"/g, '""')}"`,
      `"${e.product.category.replace(/"/g, '""')}"`,
      `"${e.variant.label.replace(/"/g, '""')}"`,
      String(e.quantity),
      e.unitPriceGbp.toFixed(2),
      String(e.discountPercent),
      e.lineTotalGbp.toFixed(2),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ShroomBrosUK-Wholesale-Selection-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 5000);
  };

  const handleSendInvoiceEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetsInvoiceMoq || invSending) return;
    setInvSending(true);
    setInvFeedback(null);
    try {
      const res = await fetch('/api/wholesale/invoice/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerEmail: invEmail.trim(),
          buyerName: invName.trim(),
          buyerNotes: invNotes.trim(),
          copyToStore: invCopyToStore,
          website: invHoneypot,
          selections: selectedEntries.map((entry) => ({
            productId: entry.product.id,
            variantId: entry.variant.id,
            quantity: entry.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.sent) {
        setInvFeedback({
          tone: 'error',
          text: data.error || 'Unable to email invoice. Please verify your email address.',
        });
        return;
      }
      setInvFeedback({
        tone: 'success',
        text: data.message || `Proforma invoice sent to ${invEmail.trim()}.`,
      });
    } catch {
      setInvFeedback({
        tone: 'error',
        text: 'Network error while emailing invoice. Please try again.',
      });
    } finally {
      setInvSending(false);
    }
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
            <span>Public Mix &amp; Match Wholesale · MOQ {WHOLESALE_CONFIG.moq} Units</span>
          </div>

          <h1 className="mt-4 font-display text-3xl leading-tight font-normal tracking-tight text-[#191919] sm:text-5xl">
            Wholesale &amp; Bulk Orders
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Save up to <strong className="text-forest">{topDiscount}% per unit</strong> with
            mix-and-match bulk tiers starting at just {WHOLESALE_CONFIG.moq} units — download or
            email a <strong className="text-[#191919]">PDF Proforma Invoice</strong> before
            checkout, plus get an extra <strong className="text-emerald-700">5% OFF Crypto</strong>{' '}
            and <strong className="text-[#191919]">Free UK Shipping over £500</strong>.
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

        {/* 2. 6-Tier Pricing Ladder */}
        <section data-reveal="fade-up" className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-forest uppercase">
                Mix &amp; Match Across Any Products
              </p>
              <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                Volume Tier Pricing (Save Up to {topDiscount}%)
              </h2>
            </div>
            <span className="text-xs text-charcoal-muted">
              Example shown on a £50.00 retail item · Verified server-side
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {tiers.map((tier) => {
              const exampleUnit = Math.round(50 * (100 - tier.discountPercent)) / 100;
              const exampleSaving = Math.round((50 - exampleUnit) * tier.minQty * 100) / 100;
              const isFeatured = Boolean(tier.badge);
              return (
                <div
                  key={tier.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 ${
                    isFeatured
                      ? 'border-forest/50 bg-[#fdf3f9]/70 shadow-2xs ring-1 ring-forest/20'
                      : 'border-[#eaeaec] bg-[#f8f7fa]'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-[11px] font-bold tracking-wider text-forest uppercase">
                        {tier.label}
                      </span>
                      {tier.badge && (
                        <span className="rounded-full bg-forest px-2 py-0.5 text-[9px] font-extrabold text-white uppercase">
                          {tier.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 font-display text-2xl text-[#191919]">
                      {tier.maxQty ? `${tier.minQty}–${tier.maxQty}` : `${tier.minQty}+`}{' '}
                      <span className="font-sans text-xs font-medium text-charcoal-muted">
                        units
                      </span>
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-emerald-700">
                      {tier.discountPercent > 0 ? `${tier.discountPercent}% OFF` : 'Retail Price'}
                    </p>
                  </div>

                  <div className="mt-3 border-t border-[#eaeaec] pt-2.5 text-[11px] text-charcoal-muted tabular-nums">
                    <span>£50 item → </span>
                    <strong className="text-[#191919]">{formatGbp(exampleUnit)}/unit</strong>
                    {exampleSaving > 0 && (
                      <span className="block font-semibold text-emerald-700">
                        Save {formatGbp(exampleSaving)}+
                      </span>
                    )}
                  </div>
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

        {/* 4. Interactive Bulk Order Builder + Proforma Invoice Actions */}
        <section
          id="bulk-order-builder"
          data-reveal="fade-up"
          className="mt-12 scroll-mt-24 rounded-3xl border border-[#eaeaec] bg-[#f8f7fa] p-5 sm:p-8"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-bold tracking-wider text-forest uppercase">
                Mix &amp; Match Bulk Builder
              </p>
              <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                Build Your Wholesale Order &amp; Proforma Invoice
              </h2>
              <p className="mt-1 text-xs text-charcoal-muted sm:text-sm">
                Enter quantities across any products. All units combine toward your active tier
                (MOQ {WHOLESALE_CONFIG.moq} units for wholesale pricing &amp; invoices).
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

          <div aria-live="polite" className="mt-4 space-y-2">
            {statusMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}
            {errorBanner && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800"
              >
                {errorBanner}
              </div>
            )}
          </div>

          {/* Running Order Summary + Required 3 Actions: Checkout, Download your invoice, Send invoice by email */}
          <div className="mt-5 rounded-2xl border border-[#eaeaec] bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eaeaec] pb-4 text-xs sm:text-sm tabular-nums">
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  Total Units:{' '}
                  <strong className="text-[#191919]">{builderTotals.totalUnits}</strong>
                </span>
                <span>
                  Active Tier:{' '}
                  <strong className="text-forest">
                    {activeCartTier.label} ({activeCartTier.discountPercent}% OFF)
                  </strong>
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

              {nextCartTier && (
                <span className="text-xs font-semibold text-forest">
                  Add {nextCartTier.needed} more unit{nextCartTier.needed === 1 ? '' : 's'} to
                  unlock {nextCartTier.nextTier.discountPercent}% OFF
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                disabled={selectedEntries.length === 0}
                onClick={handleProceedToCheckout}
                className="sb-btn-press inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-forest px-6 text-xs font-bold text-white shadow-xs hover:bg-forest-deep disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Checkout</span>
              </button>

              <button
                type="button"
                disabled={!meetsInvoiceMoq || downloadingPdf}
                onClick={() => void handleDownloadInvoice()}
                title={
                  meetsInvoiceMoq
                    ? 'Download a PDF Proforma Invoice of your selected items'
                    : `Select at least ${WHOLESALE_CONFIG.moq} total units to generate a Proforma Invoice`
                }
                className="sb-btn-press inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#d6d6dc] bg-white px-5 text-xs font-bold text-[#191919] hover:border-forest hover:text-forest disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{downloadingPdf ? 'Generating PDF...' : 'Download your invoice'}</span>
              </button>

              <button
                type="button"
                disabled={!meetsInvoiceMoq}
                onClick={() => {
                  setInvFeedback(null);
                  setEmailModalOpen(true);
                }}
                title={
                  meetsInvoiceMoq
                    ? 'Email a PDF Proforma Invoice to yourself'
                    : `Select at least ${WHOLESALE_CONFIG.moq} total units to email an invoice`
                }
                className="sb-btn-press inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#d6d6dc] bg-white px-5 text-xs font-bold text-[#191919] hover:border-forest hover:text-forest disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Send invoice by email</span>
              </button>

              {meetsInvoiceMoq && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 px-2 text-xs font-semibold text-charcoal-muted underline underline-offset-4 hover:text-forest sm:ml-auto"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export items as CSV</span>
                </button>
              )}
            </div>

            {!meetsInvoiceMoq && (
              <p className="mt-2.5 text-[11px] text-charcoal-muted">
                Select at least <strong>{WHOLESALE_CONFIG.moq} total units</strong> (mix &amp;
                match) to enable Proforma Invoice download &amp; email.
              </p>
            )}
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
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#eaeaec] bg-[#f8f7fa] text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">
                      <th className="px-4 py-3">Product &amp; Size</th>
                      <th className="hidden px-4 py-3 sm:table-cell">Retail</th>
                      <th className="px-4 py-3">Qty</th>
                      <th className="px-4 py-3">Tier Unit</th>
                      <th className="px-4 py-3 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eaeaec]">
                    {filteredProducts.map((product) => {
                      const variant = product.variants[0];
                      if (!variant) return null;
                      const base = variant.priceGbp ?? variant.salePriceGbp ?? product.priceGbp ?? 0;
                      const qty = quantities[product.id] ?? 0;
                      const effectiveTierQty =
                        wholeCartSelectedUnits > 0 ? wholeCartSelectedUnits : Math.max(1, qty);
                      const previewCalc = getLineTotalGbp(
                        base,
                        variant.salePriceGbp,
                        Math.max(1, qty),
                        effectiveTierQty
                      );
                      return (
                        <tr key={product.id} className="hover:bg-[#f8f7fa]/60">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={product.images[0]?.url || '/logo.png'}
                                alt={product.name}
                                loading="lazy"
                                width={40}
                                height={40}
                                className="h-10 w-10 shrink-0 rounded-lg border border-[#eaeaec] bg-[#f8f7fa] object-contain p-0.5"
                              />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => navigate(`/shop/${product.slug}`)}
                                  className="block max-w-[180px] truncate text-left font-bold text-[#191919] hover:text-forest sm:max-w-xs"
                                >
                                  {product.name}
                                </button>
                                <span className="block truncate text-[11px] text-charcoal-muted">
                                  {product.category} · {variant.label}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="hidden px-4 py-3 font-mono text-xs text-charcoal-muted tabular-nums sm:table-cell">
                            {formatGbp(variant.salePriceGbp ?? base)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={0}
                                max={WHOLESALE_CONFIG.maxLineQty}
                                value={qty}
                                onChange={(e) => handleSetQty(product.id, Number(e.target.value))}
                                aria-label={`Quantity for ${product.name}`}
                                className="min-h-[38px] w-16 rounded-lg border border-[#d6d6dc] bg-white px-2 text-center font-mono text-xs font-bold text-[#191919] focus:border-forest focus:outline-none sm:w-20"
                              />
                              {[6, 12, 25, 100].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => handleSetQty(product.id, preset)}
                                  className={`hidden rounded-md border px-2 py-1 text-[10px] font-bold md:inline-block ${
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
                          <td className="px-4 py-3 tabular-nums">
                            <span className="font-mono font-bold text-[#191919]">
                              {formatGbp(previewCalc.unitPriceGbp)}
                            </span>
                            {previewCalc.discountPercent > 0 && (
                              <span className="ml-1.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                -{previewCalc.discountPercent}%
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-[#191919] tabular-nums">
                            {qty > 0 ? formatGbp(previewCalc.lineTotalGbp) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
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
            <ContactIconRow
              variant="buttons"
              location="wholesale"
              pageType="wholesale"
              params={{
                ctx: 'wholesale',
                items: wholesaleItemsParam || undefined,
                cat: category !== 'All' ? category : undefined,
              }}
              whatsappLabel="Wholesale Desk on WhatsApp"
              telegramLabel="Wholesale Desk on Telegram"
              className="mt-6"
            />
          </div>

          <form
            onSubmit={handleInquirySubmit}
            className="light-card grid grid-cols-1 gap-4 rounded-2xl bg-white p-6 sm:grid-cols-2 lg:col-span-7"
          >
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
                <div key={item.q} className="rounded-2xl border border-[#eaeaec] bg-white">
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
            Mix &amp; match 6+ units to unlock up to {topDiscount}% OFF automatically — download
            your Proforma Invoice or check out immediately.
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

      {/* Send Proforma Invoice by Email Dialog */}
      {emailModalOpen && (
        <div
          className="sb-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="send-invoice-title"
        >
          <div className="sb-modal-in w-full max-w-md rounded-2xl border border-[#eaeaec] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wider text-forest uppercase">
                  Proforma Invoice · {builderTotals.totalUnits} Units
                </p>
                <h2 id="send-invoice-title" className="mt-0.5 font-display text-xl text-[#191919]">
                  Send Invoice by Email
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEmailModalOpen(false)}
                aria-label="Close dialog"
                className="rounded-full p-1.5 text-charcoal-muted hover:bg-[#f8f7fa] hover:text-[#191919]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
              We&apos;ll email a PDF Proforma Invoice ({formatGbp(builderTotals.totalGbp)}) of your
              selected items with a 7-day Resume Order link.
            </p>

            <form onSubmit={handleSendInvoiceEmail} className="mt-4 space-y-3.5">
              <input
                type="text"
                name="website"
                value={invHoneypot}
                onChange={(e) => setInvHoneypot(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              <div>
                <label htmlFor="inv-email" className="block text-xs font-bold text-charcoal">
                  Email Address *
                </label>
                <input
                  id="inv-email"
                  type="email"
                  required
                  value={invEmail}
                  onChange={(e) => setInvEmail(e.target.value)}
                  placeholder="you@example.co.uk"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-name" className="block text-xs font-bold text-charcoal">
                  Your Name (Optional)
                </label>
                <input
                  id="inv-name"
                  type="text"
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="Alex Taylor"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inv-notes" className="block text-xs font-bold text-charcoal">
                  PO Number / Notes (Optional)
                </label>
                <textarea
                  id="inv-notes"
                  rows={2}
                  value={invNotes}
                  onChange={(e) => setInvNotes(e.target.value)}
                  placeholder="Optional reference or delivery note..."
                  className="mt-1 w-full rounded-xl border border-[#d6d6dc] bg-white p-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#eaeaec] bg-[#f8f7fa] p-3 text-xs text-charcoal-muted">
                <input
                  type="checkbox"
                  checked={invCopyToStore}
                  onChange={(e) => setInvCopyToStore(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-forest"
                />
                <span>
                  Send a copy of this request to Shroom Bros UK so they can contact me about this
                  order.
                </span>
              </label>

              {invFeedback && (
                <div
                  role={invFeedback.tone === 'error' ? 'alert' : 'status'}
                  className={`rounded-xl p-3 text-xs font-medium ${
                    invFeedback.tone === 'success'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-red-50 text-red-800'
                  }`}
                >
                  {invFeedback.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEmailModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-[#eaeaec] bg-white px-4 text-xs font-bold text-charcoal"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={invSending}
                  className="sb-btn-press min-h-[42px] rounded-xl bg-forest px-5 text-xs font-bold text-white hover:bg-forest-deep disabled:opacity-60"
                >
                  {invSending ? 'Sending...' : 'Send Proforma Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
