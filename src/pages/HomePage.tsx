import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Lock,
  Package,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { useRouter } from '../context/RouterContext';
import {
  fetchPublishedCatalogueWithMeta,
  submitNewsletterPlaceholder,
} from '../services/catalogueClient';
import { SITE_CONFIG } from '../services/config';
import { ACTIVE_SEASONAL_CAMPAIGN, isSeasonalPromoActive } from '../shared/seasonalPromo';
import type { PublicProduct } from '../shared/types';

interface HomeBlogPreview {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  featuredImageUrl: string;
  category: string;
  publishedAt: string;
}

const TRUST_FEATURES = [
  { icon: Truck, title: 'Free shipping' },
  { icon: Package, title: 'Discreet packing' },
  { icon: Clock, title: 'Daily Dispatch' },
  { icon: Lock, title: 'Secure payments' },
] as const;

const TESTIMONIALS = [
  {
    title: 'The tracking info provided was very useful.',
    quote:
      'Placed an order for the first time and got my package in only 2 days. The quality is outstanding, and the entire process was smooth. The tracking info provided was very useful. Would definitely recommend this company!',
    author: 'Honey',
    location: 'Verified UK Customer',
  },
  {
    title: 'Just received my order in London within 2 days',
    quote:
      'Everything arrived exactly as described and looks amazing. Fast shipping and reliable tracking information. I am very satisfied with my purchase and will be back for more!',
    author: 'Jayden Adams',
    location: 'London, UK',
  },
  {
    title: 'Arrived in Birmingham in just 2 days',
    quote:
      'Ordered recently and it arrived in Birmingham in just 2 days. The packaging was completely discreet, and the presentation looks great. Tracking updates were super helpful.',
    author: 'Sam Peters',
    location: 'Birmingham, UK',
  },
  {
    title: 'This was my first purchase',
    quote:
      'This was my first purchase, and I am beyond impressed. The package arrived in Liverpool within 2 days, and the quality is top-notch. Excellent service from start to finish.',
    author: 'Alex R.',
    location: 'Liverpool, UK',
  },
] as const;

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Choose your products',
    desc: `Browse our online shop and add your favourite items to your bag (£${SITE_CONFIG.minimumOrderGbp} minimum order).`,
  },
  {
    step: '02',
    title: 'Pay securely online',
    desc: 'Pay via UK Bank Transfer or Cryptocurrency (BTC / ETH / LTC / Monero) and receive an automatic 5% discount on Crypto orders.',
  },
  {
    step: '03',
    title: 'Discreet UK Priority Shipping',
    desc: 'Every order is sealed in unmarked tear-proof packaging and delivered in 1–3 business days.',
  },
  {
    step: '04',
    title: 'Same-Day Dispatch',
    desc: 'Orders confirmed before 11am ship the same working day with full courier tracking.',
  },
] as const;

const HOME_FAQS = [
  {
    q: '1. Do you have free shipping and what is the minimum order?',
    a: `The minimum order value on Shroom Bros UK is £${SITE_CONFIG.minimumOrderGbp}.00 (GBP). Spend over £500 and we dispatch your order UK-wide with complimentary tracked priority delivery.`,
  },
  {
    q: '2. Why choose Shroom Bros UK?',
    a: 'Shroom Bros United Kingdom started from two founders with a deep passion for mycology and botanical culture. We pair our wide curated UK catalogue with air-sealed protective packaging, responsive weekday & Saturday support, and reliable tracked UK dispatch.',
  },
  {
    q: '3. How fast is delivery across the United Kingdom?',
    a: 'We dispatch daily across England, Scotland, Wales, and Northern Ireland. Tracked UK delivery typically arrives within 1–3 business days in unmarked, air-sealed protective packaging.',
  },
  {
    q: '4. What makes ordering online from Shroom Bros UK simple and discreet?',
    a: '1. Express tracked delivery right to your doorstep (1–3 business days). 2. Air-sealed packages with protective lining so items arrive fresh and untampered. 3. Responsive customer support Monday–Saturday via email and WhatsApp. 4. Unmarked, discreet outer parcels. 5. Orders placed before 11am ship the same working day.',
  },
  {
    q: '5. How do I verify I am on the official website?',
    a: `Always confirm you are browsing ${SITE_CONFIG.domain} and communicating exclusively with ${SITE_CONFIG.supportEmail} or our official WhatsApp channel linked on the site.`,
  },
] as const;

const PREFERRED_CATEGORY_ORDER = [
  'MAGIC MUSHROOMS',
  'SHROOM CHOCOLATES',
  'SHROOM GUMMIES',
  'SHROOM TEA',
  'SHROOM CAPSULES',
  'FREEZE DRIED MUSHROOMS',
  'CONNOISSEUR BOX',
  'SHROOM SYRUP',
  'MERCH',
];

export function HomePage() {
  const { navigate } = useRouter();
  const [allProducts, setAllProducts] = useState<PublicProduct[]>([]);
  const [latestPosts, setLatestPosts] = useState<HomeBlogPreview[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [activeCategoryTab, setActiveCategoryTab] = useState<string>('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [email, setEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<{
    status: 'idle' | 'submitting' | 'success' | 'error';
    message?: string;
  }>({ status: 'idle' });

  useEffect(() => {
    let active = true;
    fetchPublishedCatalogueWithMeta({ limit: 300 })
      .then((res) => {
        if (!active) return;
        setAllProducts(res.products);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    fetch('/api/blog?limit=4&page=1')
      .then((r) => r.json())
      .then((data) => {
        if (active && Array.isArray(data.posts)) {
          setLatestPosts(data.posts);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Build ordered category showcase cards from live DB products
  const categoryShowcase = useMemo(() => {
    const map = new Map<string, { name: string; count: number; imageUrl: string; items: PublicProduct[] }>();
    for (const p of allProducts) {
      if (!p.category) continue;
      const existing = map.get(p.category);
      if (existing) {
        existing.count++;
        existing.items.push(p);
        if (!existing.imageUrl && p.images[0]?.url) {
          existing.imageUrl = p.images[0].url;
        }
      } else {
        map.set(p.category, {
          name: p.category,
          count: 1,
          imageUrl: p.images[0]?.url ?? '',
          items: [p],
        });
      }
    }
    const list = Array.from(map.values());
    list.sort((a, b) => {
      const ia = PREFERRED_CATEGORY_ORDER.indexOf(a.name.toUpperCase());
      const ib = PREFERRED_CATEGORY_ORDER.indexOf(b.name.toUpperCase());
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return b.count - a.count;
    });
    return list;
  }, [allProducts]);

  useEffect(() => {
    if (!activeCategoryTab && categoryShowcase.length > 0) {
      setActiveCategoryTab(categoryShowcase[0].name);
    }
  }, [activeCategoryTab, categoryShowcase]);

  const activeCategoryItems = useMemo(() => {
    const match = categoryShowcase.find((c) => c.name === activeCategoryTab);
    return (match?.items ?? allProducts).slice(0, 8);
  }, [activeCategoryTab, categoryShowcase, allProducts]);

  const bestSellers = useMemo(() => {
    const preferred = allProducts.filter((p) => p.category.toUpperCase() === 'MAGIC MUSHROOMS');
    const source = preferred.length >= 8 ? preferred : allProducts;
    return source.slice(0, 8);
  }, [allProducts]);

  const popularNow = useMemo(() => {
    const usedIds = new Set(bestSellers.map((p) => p.id));
    const remaining = allProducts.filter((p) => !usedIds.has(p.id));
    return (remaining.length >= 4 ? remaining : allProducts).slice(0, 8);
  }, [allProducts, bestSellers]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterState({ status: 'submitting' });
    try {
      const res = await submitNewsletterPlaceholder(email);
      if (res.accepted) {
        setNewsletterState({
          status: 'success',
          message: res.message ?? 'Subscribed to Shroom Bros UK updates.',
        });
        setEmail('');
      } else {
        setNewsletterState({
          status: 'error',
          message: res.errors?.[0] ?? 'Please enter a valid email address.',
        });
      }
    } catch {
      setNewsletterState({
        status: 'error',
        message: 'Could not reach server validation endpoint.',
      });
    }
  };

  return (
    <div className="bg-white text-charcoal">
      {/* 1. Twilight Neon Rounded Hero Banner + Clean White Trust Strip */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
          <div className="relative flex min-h-[340px] flex-col items-center justify-center overflow-hidden rounded-2xl bg-[#110a1e] px-6 py-14 text-center shadow-md sm:min-h-[420px] lg:min-h-[470px]">
            <img
              src="/hero-banner.jpg"
              alt="Shroom Bros UK twilight neon hero banner"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-black/35 to-black/25"
              aria-hidden="true"
            />

            <div className="relative z-10 mx-auto -mt-8 max-w-3xl sm:-mt-14">
              <h1 className="font-sans text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)] sm:text-5xl">
                Shop Best Shroom Bros UK
              </h1>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/85 bg-black/45 px-9 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-all hover:border-forest hover:bg-forest"
                >
                  Shop Now
                </button>
              </div>
            </div>
          </div>

          {/* 4-Pillar Trust Bar on White (Cyan Icons matching reference) */}
          <div className="grid grid-cols-2 gap-4 border-b border-[#eaeaec] py-5 lg:grid-cols-4">
            {TRUST_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center justify-center gap-2.5 text-center"
                >
                  <Icon className="h-5 w-5 shrink-0 text-[#2aded7]" aria-hidden="true" />
                  <span className="text-sm font-medium text-[#24272d]">{item.title}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Auto-Scheduled Seasonal Promo Strip */}
      {isSeasonalPromoActive() && (
        <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-forest/25 bg-gradient-to-r from-[#fdf3f9] via-white to-[#effbfa] px-5 py-4 shadow-2xs sm:flex-row sm:items-center sm:px-7">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
              <span className="rounded-full bg-forest px-3 py-1 text-[11px] font-extrabold tracking-wider text-white uppercase">
                {ACTIVE_SEASONAL_CAMPAIGN.shortBadge}
              </span>
              <span className="font-bold text-[#191919]">
                {ACTIVE_SEASONAL_CAMPAIGN.headline}
              </span>
              <span className="text-charcoal-muted">
                · £15 OFF £250+ · £35 OFF £400+ · Ends 3 Jan 2027 GMT
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/deals')}
              className="sb-btn-press inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-forest px-4 text-xs font-bold text-white hover:bg-forest-deep"
            >
              <span>View Deals</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* 2. Shop by Category Visual Showcase */}
      {categoryShowcase.length > 0 && (
        <section data-reveal="fade-up" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-forest uppercase">
                Browse Categories
              </p>
              <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                Shop by Category
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:underline"
            >
              <span>All Categories ({categoryShowcase.length})</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {categoryShowcase.slice(0, 6).map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => navigate(`/shop?category=${encodeURIComponent(cat.name)}`)}
                className="group overflow-hidden rounded-xl border border-[#eaeaec] bg-white p-3 text-left transition-all hover:border-forest hover:shadow-md"
              >
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-[#f8f7fa] p-2">
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span className="text-xs font-bold text-charcoal-muted">{cat.name}</span>
                  )}
                </div>
                <p className="mt-2.5 truncate text-xs font-bold text-[#191919] group-hover:text-forest">
                  {cat.name}
                </p>
                <p className="text-[11px] text-charcoal-muted">
                  {cat.count} {cat.count === 1 ? 'product' : 'products'}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. Interactive Category Product Explorer (Matching shroombros.co.uk category tabs) */}
      <section data-reveal="fade-up" className="border-y border-[#eaeaec] bg-[#f8f7fa] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-wider text-forest uppercase">
                Explore Our Catalogue
              </p>
              <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                Featured by Category
              </h2>
            </div>

            {categoryShowcase.length > 0 && (
              <div className="flex items-center gap-2">
                <label htmlFor="home-category-select" className="sr-only">
                  Select category
                </label>
                <select
                  id="home-category-select"
                  value={activeCategoryTab}
                  onChange={(e) => setActiveCategoryTab(e.target.value)}
                  className="min-h-[42px] rounded-lg border border-[#d6d6dc] bg-white px-4 text-sm font-semibold text-[#191919] focus:border-forest focus:outline-none"
                >
                  {categoryShowcase.map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name} ({cat.count})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/shop?category=${encodeURIComponent(activeCategoryTab)}`)
                  }
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-lg bg-forest px-4 text-xs font-bold text-white hover:bg-forest-deep"
                >
                  <span>View All</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {loadingProducts ? (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-80 animate-pulse rounded-xl border border-[#eaeaec] bg-white" />
              ))}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {activeCategoryItems.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. We are SHROOM BROS UK — Editorial Section */}
      <section data-reveal="fade-up" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-bold tracking-wider text-forest uppercase">
              We are SHROOM BROS
            </p>
            <h2 className="mt-2 font-display text-3xl font-normal text-[#191919] sm:text-4xl">
              Shroom Bros UK — Quality, Discretion &amp; Nationwide Delivery
            </h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-charcoal-muted">
              <p>
                Shroom Bros United Kingdom started from two founders with a strong passion for
                mycology and botanical craft. What began as sharing knowledge and products with
                friends grew into our dedicated UK online storefront at{' '}
                <strong className="text-charcoal">{SITE_CONFIG.domain}</strong>.
              </p>
              <p>
                We pair our curated UK catalogue with an ever-growing library of educational
                articles covering botanical history, mindfulness, integration, and research — backed
                by air-sealed protective packaging and tracked UK Priority shipping.
              </p>
              <p>
                Need assistance with an order? Email our support team at{' '}
                <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="font-bold text-forest underline">
                  {SITE_CONFIG.supportEmail}
                </a>{' '}
                Monday to Saturday, 9:00 am to 5:00 pm, or reach us directly on WhatsApp.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="rounded-md bg-forest px-6 py-2.5 text-sm font-bold text-white hover:bg-forest-deep"
              >
                Explore Full Shop
              </button>
              <a
                href={SITE_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#25D366]/50 bg-white px-5 py-2.5 text-sm font-bold text-[#128C7E] hover:bg-[#25D366]/10"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="light-card overflow-hidden rounded-2xl p-6">
              <h3 className="font-display text-xl text-[#191919]">How it works</h3>
              <div className="mt-5 space-y-4">
                {HOW_IT_WORKS.map((item) => (
                  <div key={item.step} className="flex items-start gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#191919]">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-charcoal-muted">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. What Our Customers Say */}
      <section data-reveal="fade-up" className="border-y border-[#eaeaec] bg-[#f8f7fa] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold tracking-wider text-forest uppercase">1.5k+ Reviews</p>
            <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
              What our customers say
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TESTIMONIALS.map((item) => (
              <article key={item.author} className="light-card flex flex-col justify-between rounded-xl p-5">
                <div>
                  <div className="flex items-center gap-0.5 text-[#f1b51e]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <h3 className="mt-3 font-display text-base text-[#191919]">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">{item.quote}</p>
                </div>
                <div className="mt-4 border-t border-[#eaeaec] pt-3">
                  <p className="text-xs font-bold text-[#191919]">{item.author}</p>
                  <p className="text-[11px] text-charcoal-muted">{item.location}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Popular in Our Store Now */}
      <section data-reveal="fade-up" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-forest uppercase">
              Trending in UK
            </p>
            <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
              Popular in our store now
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:underline"
          >
            <span>Shop All {allProducts.length > 0 ? `${allProducts.length} Products` : 'Products'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {loadingProducts ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-80 animate-pulse rounded-xl border border-[#eaeaec] bg-[#f8f7fa]" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {popularNow.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 7. Frequently Asked Questions */}
      <section data-reveal="fade-up" className="border-y border-[#eaeaec] bg-[#f8f7fa] py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold tracking-wider text-forest uppercase">Help &amp; Info</p>
            <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-8 divide-y divide-[#eaeaec] rounded-xl border border-[#eaeaec] bg-white px-6">
            {HOME_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className="font-display text-base text-[#191919] sm:text-lg">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-charcoal-muted transition-transform ${
                        isOpen ? 'rotate-180 text-forest' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 pr-6 text-sm leading-relaxed text-charcoal-muted">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Learn on Our Blog */}
      {latestPosts.length > 0 && (
        <section data-reveal="fade-up" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-forest uppercase">Journal</p>
              <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                Learn on Our Blog
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/blog-news')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:underline"
            >
              <span>View All Articles</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {latestPosts.map((post) => (
              <article
                key={post.id}
                onClick={() => navigate(`/blog/${post.slug}`)}
                className="light-card group cursor-pointer overflow-hidden rounded-xl transition-all hover:border-forest/40"
              >
                {post.featuredImageUrl && (
                  <div className="aspect-[16/10] overflow-hidden border-b border-[#eaeaec] bg-[#f8f7fa]">
                    <img
                      src={post.featuredImageUrl}
                      alt={post.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-center justify-between text-[11px] text-charcoal-muted">
                    <span className="font-bold text-forest uppercase">{post.category}</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {new Date(post.publishedAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <h3 className="mt-2 line-clamp-2 font-display text-base text-[#191919] group-hover:text-forest">
                    {post.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-charcoal-muted">{post.excerpt}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Wholesale & Bulk Savings Banner */}
      <section data-reveal="fade-up" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="hero-light-banner flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#eaeaec] p-6 sm:flex-row sm:items-center sm:p-10">
          <div>
            <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold tracking-wider text-emerald-800 uppercase">
              Public Wholesale · Save Up to 30%
            </span>
            <h2 className="mt-3 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
              Buying in Bulk? Unlock Mix &amp; Match Wholesale Pricing
            </h2>
            <p className="mt-2 max-w-xl text-sm text-charcoal-muted">
              Mix &amp; match 6+ units for 10% OFF up to 30% OFF at 100+ units — plus download or
              email a PDF Proforma Invoice before checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/wholesale')}
            className="sb-btn-press inline-flex min-h-[46px] shrink-0 items-center gap-2 rounded-xl bg-forest px-6 text-sm font-bold text-white shadow-sm hover:bg-forest-deep"
          >
            <span>Open Wholesale Builder</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 9. Official Verification & Newsletter */}
      <section data-reveal="fade-up" className="border-t border-[#eaeaec] bg-[#f8f7fa] py-14">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="light-card rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-2 text-forest">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-bold tracking-wider uppercase">Official Verification</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-normal text-[#191919]">
              Only Trust {SITE_CONFIG.domain}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">
              Protect yourself against imposter domains. Our official UK storefront is{' '}
              <strong className="text-charcoal">{SITE_CONFIG.domain}</strong> and official customer
              support is <strong className="text-forest">{SITE_CONFIG.supportEmail}</strong>.
            </p>
            <button
              type="button"
              onClick={() => navigate('/official-website')}
              className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-forest hover:underline"
            >
              <span>Official Website &amp; Scam Warning</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="light-card rounded-2xl p-6 sm:p-8">
            <p className="text-xs font-bold tracking-wider text-forest uppercase">
              Join Our Community
            </p>
            <h2 className="mt-2 font-display text-2xl font-normal text-[#191919]">
              Stay Updated with Shroom Bros UK
            </h2>
            <p className="mt-2 text-sm text-charcoal-muted">
              Receive new journal articles, catalogue drops, and exclusive UK updates.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.co.uk"
                className="flex-1 rounded-md border border-[#d6d6dc] bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted focus:border-forest focus:outline-none"
              />
              <button
                type="submit"
                disabled={newsletterState.status === 'submitting'}
                className="min-h-[44px] rounded-md bg-forest px-6 text-sm font-bold text-white hover:bg-forest-deep disabled:opacity-60"
              >
                {newsletterState.status === 'submitting' ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
            {newsletterState.status === 'success' && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {newsletterState.message}
              </p>
            )}
            {newsletterState.status === 'error' && (
              <p className="mt-3 text-xs text-red-700">{newsletterState.message}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
