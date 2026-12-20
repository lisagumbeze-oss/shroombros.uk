import React, { useEffect, useState } from 'react';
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
  {
    icon: Truck,
    title: 'Free shipping',
    subtitle: 'Free UK delivery on qualifying orders',
  },
  {
    icon: Package,
    title: 'Discreet packing',
    subtitle: 'Unmarked tear-proof sealed parcels',
  },
  {
    icon: Clock,
    title: 'Daily Dispatch',
    subtitle: 'Orders before 11am ship same day',
  },
  {
    icon: Lock,
    title: 'Secure payments',
    subtitle: 'Card, Bank Transfer & Apple Pay',
  },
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
    desc: 'Browse our online storefront and add your favourite merchandise & goods to your bag (£100 minimum order).',
  },
  {
    step: '02',
    title: 'Secure Payment',
    desc: 'Complete checkout safely via Bank Transfer, Visa/Mastercard, Apple Pay, or supported payment methods.',
  },
  {
    step: '03',
    title: 'Discreet UK Shipping',
    desc: 'Every order is sealed in unmarked protective packaging and sent via tracked UK Priority delivery (1–3 business days).',
  },
  {
    step: '04',
    title: 'Same-Day Dispatch',
    desc: 'Orders confirmed before 11am are dispatched the same working day with full tracking notifications.',
  },
] as const;

const HOME_FAQS = [
  {
    q: '1. Do you have free shipping and what is the minimum order?',
    a: `The minimum order value on Shroom Bros UK is £${SITE_CONFIG.minimumOrderGbp}.00 (GBP). Spend over £150 and we dispatch your order UK-wide with complimentary tracked priority delivery.`,
  },
  {
    q: '2. What makes Shroom Bros UK different?',
    a: 'Shroom Bros United Kingdom started from two enthusiasts with a deep appreciation for mycology and botanical culture. We pair our 320+ strain Shroomdex encyclopedia and educational journal with compliance-verified UK merchandise and reliable nationwide fulfilment.',
  },
  {
    q: '3. How fast is UK delivery?',
    a: 'We dispatch daily across England, Scotland, Wales, and Northern Ireland. Tracked UK delivery typically arrives within 1–3 business days in unmarked, air-sealed protective packaging.',
  },
  {
    q: '4. Why order online from Shroom Bros UK?',
    a: '1. Tracked UK delivery right to your doorstep (1–3 business days). 2. Air-sealed protective packaging so goods arrive fresh and untampered. 3. Responsive customer support Monday–Saturday via email and WhatsApp. 4. Unmarked, discreet outer parcels. 5. Orders completed before 11am ship the same working day.',
  },
  {
    q: '5. How do I verify I am on the official website?',
    a: `Always confirm you are browsing ${SITE_CONFIG.domain} and communicating exclusively with ${SITE_CONFIG.supportEmail} or our official WhatsApp channel linked on the site.`,
  },
] as const;

export function HomePage() {
  const { navigate } = useRouter();
  const [featuredProducts, setFeaturedProducts] = useState<PublicProduct[]>([]);
  const [latestPosts, setLatestPosts] = useState<HomeBlogPreview[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [email, setEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<{
    status: 'idle' | 'submitting' | 'success' | 'error';
    message?: string;
  }>({ status: 'idle' });

  useEffect(() => {
    let active = true;
    fetchPublishedCatalogueWithMeta()
      .then((res) => {
        if (!active) return;
        const featured = res.products.filter((p) => p.featured);
        setFeaturedProducts((featured.length > 0 ? featured : res.products).slice(0, 8));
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
      {/* 1. Light Editorial Hero Banner (Aligned with shroombros.co.uk) */}
      <section className="hero-light-banner border-b border-[#eaeaec]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-forest/25 bg-white px-3.5 py-1 text-xs font-bold tracking-wider text-forest uppercase shadow-xs">
                Shroom Bros UK · Minimum Order £{SITE_CONFIG.minimumOrderGbp}
              </span>
              <h1 className="mt-5 font-display text-4xl leading-tight font-normal tracking-tight text-[#191919] sm:text-5xl">
                Shop Best Botanical Goods &amp; Merchandise — We are{' '}
                <span className="text-forest">SHROOM BROS UK</span>
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal-muted">
                Welcome to {SITE_CONFIG.domain}, the United Kingdom storefront for Shroom Bros.
                Explore our compliance-verified merchandise, 323-strain Shroomdex encyclopedia, and
                nearly 500 mycology &amp; lifestyle journal guides.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-md bg-forest px-7 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-forest-deep"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/shroomdex')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-md border border-[#eaeaec] bg-white px-6 py-3 text-sm font-bold text-charcoal transition-colors hover:border-forest hover:text-forest"
                >
                  <span>Explore Shroomdex</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/blog-news')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-md border border-[#eaeaec] bg-white px-6 py-3 text-sm font-bold text-charcoal transition-colors hover:border-forest hover:text-forest"
                >
                  <span>Blog / News</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-[#eaeaec] bg-white shadow-sm">
                <img
                  src="/src/assets/images/hero_botanical_atelier_1796660643272.jpg"
                  alt="Shroom Bros UK Studio Collection"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="p-3">
                  <p className="font-display text-sm text-[#191919]">Official UK Merchandise</p>
                  <p className="text-xs text-charcoal-muted">Apparel, Prints &amp; Homeware</p>
                </div>
              </div>
              <div className="overflow-hidden rounded-xl border border-[#eaeaec] bg-white shadow-sm">
                <img
                  src="/src/assets/images/editorial_studio_craft_1796660645131.jpg"
                  alt="Shroom Bros UK Botanical Craft"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="p-3">
                  <p className="font-display text-sm text-[#191919]">Shroomdex &amp; Guides</p>
                  <p className="text-xs text-charcoal-muted">323 Strains · 460+ Articles</p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Pillar Trust Bar matching shroombros.co.uk */}
          <div className="mt-10 grid grid-cols-2 gap-4 border-t border-[#eaeaec] pt-8 lg:grid-cols-4">
            {TRUST_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-[#eaeaec] bg-white p-4 shadow-xs"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fdf3f9] text-forest">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#191919]">{item.title}</p>
                    <p className="mt-0.5 text-xs text-charcoal-muted">{item.subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Popular in Our Store Now */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-forest uppercase">
              Verified UK Catalogue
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
            <span>View Full Shop</span>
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
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3. We are SHROOM BROS UK — Editorial Section */}
      <section className="border-y border-[#eaeaec] bg-[#f8f7fa] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold tracking-wider text-forest uppercase">
                About Shroom Bros UK
              </p>
              <h2 className="mt-2 font-display text-3xl font-normal text-[#191919] sm:text-4xl">
                Shroom Bros is the #1 Place for Mycology Culture &amp; Merchandise Online
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-charcoal-muted">
                <p>
                  Shroom Bros United Kingdom started from two founders with a deep passion for
                  mycology, botanical craft, and psychedelic science. What began as sharing
                  knowledge and goods with friends grew into our dedicated UK hub at{' '}
                  <strong className="text-charcoal">{SITE_CONFIG.domain}</strong>.
                </p>
                <p>
                  We pair compliance-verified UK merchandise and apparel with our 323-strain
                  Shroomdex encyclopedia and an ever-growing library of educational articles covering
                  botanical history, mindfulness, integration, and harm-reduction research.
                </p>
                <p>
                  If you need assistance with orders or enquiries, email our support team at{' '}
                  <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="font-bold text-forest underline">
                    {SITE_CONFIG.supportEmail}
                  </a>{' '}
                  Monday to Saturday, 9:00 am to 5:00 pm, or reach us directly on WhatsApp.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="rounded-md bg-forest px-5 py-2.5 text-sm font-bold text-white hover:bg-forest-deep"
                >
                  Read Our Story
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
        </div>
      </section>

      {/* 4. What Our Customers Say */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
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
      </section>

      {/* 5. Frequently Asked Questions */}
      <section className="border-y border-[#eaeaec] bg-[#f8f7fa] py-14">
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

      {/* 6. Learn on Our Blog */}
      {latestPosts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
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

      {/* 7. Official Verification & Newsletter */}
      <section className="border-t border-[#eaeaec] bg-[#f8f7fa] py-14">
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
              Receive new journal articles, merchandise drops, and Shroomdex updates.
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
