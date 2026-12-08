import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { MediaFrame } from '../components/ui/MediaFrame';
import { ProductCard } from '../components/ui/ProductCard';
import { useRouter } from '../context/RouterContext';
import { fetchPublishedCatalogue, submitNewsletterPlaceholder } from '../services/catalogueClient';
import type { PublicProduct } from '../shared/types';

export function HomePage() {
  const { navigate } = useRouter();
  const [featuredProducts, setFeaturedProducts] = useState<PublicProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<{
    status: 'idle' | 'submitting' | 'success' | 'error';
    message?: string;
  }>({ status: 'idle' });

  useEffect(() => {
    let active = true;
    setLoadingProducts(true);
    fetchPublishedCatalogue()
      .then((products) => {
        if (!active) return;
        setFeaturedProducts(products.filter((p) => p.featured).slice(0, 3));
        setLoadError(null);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Unable to load demonstration collection right now.');
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });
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
          message: res.message ?? 'Demonstration email validated.',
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
    <div>
      {/* 1. Editorial Split Hero */}
      <section className="border-b border-charcoal/10 bg-forest text-cream">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center px-4 py-12 sm:px-6 sm:py-14 lg:col-span-6 lg:px-10 lg:py-20">
            <p className="text-xs font-medium tracking-wider text-ochre uppercase">
              United Kingdom · Demonstration Foundation
            </p>
            <h1 className="mt-4 font-display text-[clamp(2rem,4vw,3.5rem)] font-medium leading-[1.08] tracking-tight text-cream">
              Botanical living, built on verified standards.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/85">
              Welcome to the Phase 1 storefront foundation for Shroom Bros UK. Explore non-controlled
              demonstration merchandise, structured GBP pricing, and our compliance-gated catalogue
              architecture.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-ochre px-6 py-3 text-sm font-semibold text-charcoal transition-colors hover:bg-ochre/90"
              >
                <span>Explore Demo Catalogue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/about');
                }}
                className="inline-flex min-h-[44px] items-center rounded-md border border-cream/25 px-5 py-3 text-sm font-medium text-cream transition-colors hover:bg-white/10"
              >
                Our Approach
              </a>
            </div>
          </div>

          <div className="relative min-h-[240px] bg-forest-deep lg:col-span-6 lg:min-h-[480px]">
            <MediaFrame
              src="/src/assets/images/hero_botanical_atelier_1796660643272.jpg"
              alt="Shroom Bros UK botanical lifestyle studio featuring stoneware vessels and organic textiles"
              aspect="16:9"
              priority
              className="h-full w-full lg:aspect-auto"
              imgClassName="lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* 2. Featured Collection Grid */}
      <section aria-labelledby="featured-heading" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wider text-forest uppercase">
              Demonstration Merchandise
            </p>
            <h2
              id="featured-heading"
              className="mt-1.5 font-display text-2xl font-medium tracking-tight text-charcoal sm:text-3xl"
            >
              Featured Collection
            </h2>
          </div>
          <a
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              navigate('/shop');
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-forest underline decoration-sage underline-offset-4 hover:text-forest-deep sm:min-h-0"
          >
            <span>View all demo items</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {loadingProducts ? (
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="aspect-[4/3] animate-pulse rounded-lg bg-cream-surface"
              />
            ))}
          </div>
        ) : loadError ? (
          <div className="mt-8 rounded-lg border border-charcoal/15 bg-paper p-6 text-sm text-charcoal-muted">
            {loadError}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Brand Introduction & Pillars */}
      <section className="border-y border-charcoal/10 bg-paper">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-charcoal/10">
              <MediaFrame
                src="/src/assets/images/editorial_studio_craft_1796660645131.jpg"
                alt="Kraft packaging boxes, linen twine, and botanical reference volumes on an oak studio table"
                aspect="4:3"
              />
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-medium tracking-wider text-forest uppercase">
              Brand & Compliance Foundation
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium leading-snug text-charcoal sm:text-3xl">
              Designed in the UK with review-first product governance.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-charcoal-muted">
              Shroom Bros UK separates staging imports from public listings. Every item proposed for
              future retail sale enters an isolated staging queue as pending review and unpublished
              until manual UK compliance sign-off is recorded.
            </p>

            <div className="mt-8 divide-y divide-charcoal/10 border-t border-charcoal/10">
              <div className="py-4">
                <h3 className="font-sans text-sm font-semibold text-charcoal">
                  01. Lawful Retail Scope
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-charcoal-muted">
                  Only non-controlled merchandise and manually verified lawful goods are eligible for
                  publication. Controlled substances are strictly excluded at both schema and server
                  validation layers.
                </p>
              </div>
              <div className="py-4">
                <h3 className="font-sans text-sm font-semibold text-charcoal">
                  02. Ingredient & Material Disclosure
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-charcoal-muted">
                  Every catalogue record enforces explicit material composition, SKU traceability,
                  and human reviewer accountability prior to visibility.
                </p>
              </div>
              <div className="py-4">
                <h3 className="font-sans text-sm font-semibold text-charcoal">
                  03. Transparent Phase 1 Architecture
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-charcoal-muted">
                  All products currently displayed are clearly labelled demonstration examples while
                  database provisioning and payment integrations await formal approval.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Newsletter Placeholder */}
      <section aria-labelledby="newsletter-heading" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="rounded-xl border border-charcoal/10 bg-cream-surface px-6 py-10 sm:px-10 lg:flex lg:items-center lg:justify-between lg:gap-12">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-wider text-forest uppercase">
              Launch Updates (UI Placeholder)
            </p>
            <h2
              id="newsletter-heading"
              className="mt-1.5 font-display text-2xl font-medium text-charcoal"
            >
              Stay informed on our UK retail launch.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
              Demonstration subscription form with server-side email validation. No external mailing
              list persistence is active during Phase 1.
            </p>
          </div>

          <div className="mt-6 w-full max-w-md lg:mt-0">
            <form onSubmit={handleNewsletterSubmit} className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.co.uk"
                className="min-h-[44px] flex-1 rounded-md border border-charcoal/20 bg-paper px-4 text-sm text-charcoal placeholder:text-charcoal-muted/70 focus:border-forest focus:outline-none"
              />
              <button
                type="submit"
                disabled={newsletterState.status === 'submitting'}
                className="min-h-[44px] shrink-0 rounded-md bg-forest px-6 text-sm font-medium text-cream transition-colors hover:bg-forest-deep disabled:opacity-60"
              >
                {newsletterState.status === 'submitting' ? 'Checking...' : 'Notify Me'}
              </button>
            </form>

            {newsletterState.status === 'success' && (
              <p className="mt-3 flex items-start gap-2 text-xs text-forest" role="status">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{newsletterState.message}</span>
              </p>
            )}
            {newsletterState.status === 'error' && (
              <p className="mt-3 text-xs text-red-700" role="alert">
                {newsletterState.message}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
