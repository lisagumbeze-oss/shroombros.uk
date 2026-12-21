import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { useRouter } from '../context/RouterContext';
import { fetchPublishedCatalogueWithMeta } from '../services/catalogueClient';
import { SITE_CONFIG } from '../services/config';
import type { PublicProduct } from '../shared/types';
import {
  ACTIVE_SEASONAL_CAMPAIGN,
  getSeasonalCountdown,
  isSeasonalPromoActive,
} from '../shared/seasonalPromo';

const DEALS_FAQS = [
  {
    q: `How do I claim the ${ACTIVE_SEASONAL_CAMPAIGN.name} savings?`,
    a: 'No coupon code is required. Simply add £250+ to your bag to unlock £15 OFF automatically, or £400+ to unlock £35 OFF automatically at checkout.',
  },
  {
    q: 'Can I combine this seasonal offer with the 5% Crypto discount and Free UK Shipping?',
    a: 'Yes! Your seasonal Spend & Save discount combines with Free Tracked UK Shipping on orders over £500 and our automatic 5% Cryptocurrency payment discount. Wholesale bulk tiers (10+ units) use best-of pricing and do not double-stack with Spend & Save.',
  },
  {
    q: 'When does the Winter & Boxing Day Event end?',
    a: 'The offer runs through 3 January 2027 at 23:59 GMT (UK time). The countdown on this page reflects the exact real end time.',
  },
  {
    q: 'What is the minimum order value and delivery time?',
    a: `Minimum order value is £${SITE_CONFIG.minimumOrderGbp}.00 (GBP). Confirmed orders before 11am ship the same working day via discreet tracked UK (1–3 days), European (3–7 days), or International (5–12 days) delivery.`,
  },
] as const;

export function DealsPage() {
  const { navigate } = useRouter();
  const [countdown, setCountdown] = useState(() => getSeasonalCountdown());
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const promoActive = isSeasonalPromoActive();

  useEffect(() => {
    const prevTitle = document.title;
    document.title = promoActive
      ? `${ACTIVE_SEASONAL_CAMPAIGN.name}: Save Up to £35 | Shroom Bros UK`
      : 'Seasonal Deals & Offers | Shroom Bros UK';
    return () => {
      document.title = prevTitle;
    };
  }, [promoActive]);

  useEffect(() => {
    if (!promoActive) return;
    const id = window.setInterval(() => {
      setCountdown(getSeasonalCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, [promoActive]);

  useEffect(() => {
    let active = true;
    fetchPublishedCatalogueWithMeta({ limit: 300 })
      .then((res) => {
        if (!active) return;
        // Prioritize genuine on-sale items first, then featured items
        const sorted = [...res.products].sort((a, b) => {
          const aSale = a.salePriceGbp !== null ? 1 : 0;
          const bSale = b.salePriceGbp !== null ? 1 : 0;
          return bSale - aSale;
        });
        setProducts(sorted.slice(0, 12));
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: DEALS_FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <div className="bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* Hero Banner */}
        <section className="hero-light-banner overflow-hidden rounded-3xl border border-[#eaeaec] p-6 sm:p-10 lg:p-12">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {promoActive ? ACTIVE_SEASONAL_CAMPAIGN.name : 'Seasonal Offers'}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl leading-tight font-normal tracking-tight text-[#191919] sm:text-5xl">
                {promoActive
                  ? ACTIVE_SEASONAL_CAMPAIGN.headline
                  : 'Current Event Ended — Next Offers Coming Soon'}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
                {promoActive
                  ? ACTIVE_SEASONAL_CAMPAIGN.subheadline
                  : ACTIVE_SEASONAL_CAMPAIGN.nextCampaignTeaser}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="sb-btn-press inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-bold text-white shadow-sm hover:bg-forest-deep"
                >
                  <span>Shop Eligible Products</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/wholesale')}
                  className="sb-btn-press inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#eaeaec] bg-white px-5 text-sm font-bold text-[#191919] hover:border-forest hover:text-forest"
                >
                  <span>Bulk Orders (Up to 15% OFF)</span>
                </button>
              </div>
            </div>

            {/* Real Countdown Timer */}
            {promoActive && countdown.active && (
              <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-xs sm:p-6">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-forest uppercase">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  <span>Ends 3 Jan 2027 · 23:59 GMT</span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2.5 text-center tabular-nums">
                  {[
                    { label: 'Days', value: countdown.days },
                    { label: 'Hrs', value: countdown.hours },
                    { label: 'Min', value: countdown.minutes },
                    { label: 'Sec', value: countdown.seconds },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="rounded-xl border border-[#eaeaec] bg-[#f8f7fa] px-3 py-2.5"
                    >
                      <span className="block font-mono text-2xl font-extrabold text-[#191919]">
                        {String(unit.value).padStart(2, '0')}
                      </span>
                      <span className="text-[10px] font-bold text-charcoal-muted uppercase">
                        {unit.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Active Offer Cards */}
        <section data-reveal="fade-up" className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-forest/30 bg-[#fdf3f9]/60 p-6">
            <Tag className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="mt-3 font-display text-xl text-[#191919]">
              Spend &amp; Save (Automatic)
            </h2>
            <p className="mt-2 text-sm text-charcoal-muted">
              Spend <strong className="text-[#191919]">£250+</strong> →{' '}
              <strong className="text-forest">£15 OFF</strong>
              <br />
              Spend <strong className="text-[#191919]">£400+</strong> →{' '}
              <strong className="text-forest">£35 OFF</strong>
            </p>
            <p className="mt-2 text-xs text-charcoal-muted">No code needed · Applied in bag.</p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6">
            <ShieldCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <h2 className="mt-3 font-display text-xl text-[#191919]">Extra 5% OFF Crypto</h2>
            <p className="mt-2 text-sm text-charcoal-muted">
              Select <strong className="text-[#191919]">Cryptocurrency</strong> (BTC / ETH / LTC /
              Monero) at checkout for an extra automatic 5% discount.
            </p>
            <button
              type="button"
              onClick={() => navigate('/how-to-pay-with-crypto')}
              className="mt-2 text-xs font-bold text-emerald-800 underline"
            >
              View Crypto Payment Guide →
            </button>
          </div>

          <div className="rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6">
            <Truck className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="mt-3 font-display text-xl text-[#191919]">Free UK Shipping (£500+)</h2>
            <p className="mt-2 text-sm text-charcoal-muted">
              Spend over <strong className="text-[#191919]">£500</strong> for complimentary tracked
              UK Priority delivery (1–3 business days).
            </p>
            <button
              type="button"
              onClick={() => navigate('/shipping-policy')}
              className="mt-2 text-xs font-bold text-forest underline"
            >
              View UK, EU &amp; Worldwide Rates →
            </button>
          </div>
        </section>

        {/* Curated Deals Product Grid */}
        <section data-reveal="fade-up" className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-forest uppercase">
                Featured Eligible Picks
              </p>
              <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                Shop Winter Event Highlights
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="text-xs font-bold text-forest hover:underline"
            >
              View All 228 Products →
            </button>
          </div>

          {loading ? (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-72 animate-pulse rounded-2xl bg-[#f8f7fa]" />
              ))}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Plain-Language Terms & FAQ */}
        <section data-reveal="fade-up" className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6 lg:col-span-5">
            <h2 className="font-display text-xl text-[#191919]">Offer Terms &amp; Conditions</h2>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-charcoal-muted">
              <li>• Valid from 21 Dec 2026 to 3 Jan 2027 (23:59 GMT).</li>
              <li>• Minimum store order value of £{SITE_CONFIG.minimumOrderGbp}.00 (GBP) applies.</li>
              <li>• Automatic £15 OFF at £250+ subtotal; £35 OFF at £400+ subtotal.</li>
              <li>
                • Combines with 5% Crypto discount and Free UK Shipping over £500. Does not
                double-stack on top of 10+ unit wholesale bulk tier discounts.
              </li>
              <li>• Promoter: Shroom Bros UK ({SITE_CONFIG.domain}).</li>
            </ul>
            <a
              href={SITE_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#25D366] px-4 text-xs font-bold text-white hover:bg-[#1ebe5d]"
            >
              <WhatsAppIcon className="h-4 w-4 text-white" />
              <span>Questions? Chat on WhatsApp</span>
            </a>
          </div>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-xl text-[#191919]">Frequently Asked Questions</h2>
            {DEALS_FAQS.map((item, idx) => {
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
      </div>
    </div>
  );
}
