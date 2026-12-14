import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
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

export function HomePage() {
  const { navigate } = useRouter();
  const [featuredProducts, setFeaturedProducts] = useState<PublicProduct[]>([]);
  const [latestPosts, setLatestPosts] = useState<HomeBlogPreview[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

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
        setFeaturedProducts((featured.length > 0 ? featured : res.products).slice(0, 6));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProducts(false);
      });

    fetch('/api/blog?limit=3&page=1')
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
    <div>
      {/* 1. Cosmic Hero Section (Aligned with shroombros.co) */}
      <section className="cosmic-hero-bg border-b border-ochre/25">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-ochre/35 bg-paper/70 px-3.5 py-1 font-mono text-xs font-semibold tracking-wider text-ochre uppercase">
              <Sparkles className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              <span>{SITE_CONFIG.domain} · United Kingdom</span>
            </p>
            <h1 className="mt-6 font-display text-4xl leading-[1.06] font-extrabold tracking-tight text-charcoal sm:text-6xl">
              Explore the <span className="text-forest glow-cyan-text">Shroom Bros</span> Universe.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal-muted sm:text-lg">
              Official Shroom Bros UK storefront, 320+ strain Shroomdex encyclopedia, and our full
              mycology journal — built on compliance-verified UK retail standards.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-forest px-6 py-3 text-sm font-bold text-cream shadow-[0_0_20px_rgba(3,240,232,0.3)] transition-all hover:scale-[1.02]"
              >
                <span>Shop Official Merch</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/shroomdex')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-ochre/40 bg-paper/80 px-6 py-3 text-sm font-semibold text-ochre transition-colors hover:border-forest hover:text-forest"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Open Shroomdex</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/magic-mushroom-blog')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-sage/40 bg-paper/80 px-6 py-3 text-sm font-semibold text-charcoal transition-colors hover:border-sage hover:text-sage"
              >
                <span>Read the Blog</span>
              </button>
            </div>
          </div>

          {/* Trust & Feature Pillars */}
          <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="gold-card rounded-xl p-5">
              <p className="font-mono text-xs font-semibold text-forest uppercase">323 Strains Indexed</p>
              <p className="mt-1.5 font-display text-lg font-semibold text-charcoal">Shroomdex Encyclopedia</p>
              <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                Potency tiers, botanical profiles, and visual references for every classic &amp; rare strain.
              </p>
            </div>
            <div className="gold-card rounded-xl p-5">
              <p className="font-mono text-xs font-semibold text-sage uppercase">3 Posts / Week</p>
              <p className="mt-1.5 font-display text-lg font-semibold text-charcoal">Mycology Journal</p>
              <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                Nearly 500 guides on integration, preparation, history, and safety published on schedule.
              </p>
            </div>
            <div className="gold-card rounded-xl p-5">
              <p className="font-mono text-xs font-semibold text-ochre uppercase">UK Compliance First</p>
              <p className="mt-1.5 font-display text-lg font-semibold text-charcoal">Verified UK Retail</p>
              <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                Restricted reference items remain gated in Admin Compliance Review; only cleared merch goes live.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Merchandise */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold tracking-wider text-forest uppercase">
              Public Storefront
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-charcoal sm:text-3xl">
              Official Shroom Bros Merch &amp; Goods
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ochre hover:text-forest"
          >
            <span>View Full Shop</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {loadingProducts ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-80 animate-pulse rounded-xl border border-ochre/15 bg-paper" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Latest Journal Posts */}
      {latestPosts.length > 0 && (
        <section className="border-t border-ochre/20 bg-paper/40 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold tracking-wider text-sage uppercase">
                  From the Blog
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-charcoal sm:text-3xl">
                  Latest Guides &amp; Research
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/magic-mushroom-blog')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ochre hover:text-forest"
              >
                <span>Browse All Articles</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {latestPosts.map((post) => (
                <article
                  key={post.id}
                  onClick={() => navigate(`/blog/${post.slug}`)}
                  className="gold-card group cursor-pointer overflow-hidden rounded-xl transition-all hover:border-forest/60"
                >
                  {post.featuredImageUrl && (
                    <div className="aspect-[16/9] overflow-hidden border-b border-ochre/15 bg-cream">
                      <img
                        src={post.featuredImageUrl}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-center justify-between text-[11px] text-charcoal-muted">
                      <span className="font-mono font-semibold text-forest uppercase">{post.category}</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {new Date(post.publishedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <h3 className="mt-2 line-clamp-2 font-display text-base font-semibold text-charcoal group-hover:text-forest">
                      {post.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs text-charcoal-muted">{post.excerpt}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Official Domain & Newsletter */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="gold-card rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-2 text-forest">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase">Official Verification</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-charcoal">
              Only Trust {SITE_CONFIG.domain}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
              Protect yourself against imposter domains. Our sole official UK address is{' '}
              <strong className="text-charcoal">{SITE_CONFIG.domain}</strong> and all support
              correspondence comes from <strong className="text-ochre">{SITE_CONFIG.supportEmail}</strong>.
            </p>
            <button
              type="button"
              onClick={() => navigate('/official-website')}
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-forest hover:underline"
            >
              <span>Read Official Website &amp; Scam Warning</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="gold-card rounded-2xl p-6 sm:p-8">
            <p className="font-mono text-xs font-semibold text-ochre uppercase">Stay Connected</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-charcoal">
              Join the Shroom Bros UK Dispatch
            </h2>
            <p className="mt-2 text-sm text-charcoal-muted">
              Receive new journal articles, merch drops, and Shroomdex updates.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.co.uk"
                className="flex-1 rounded-lg border border-ochre/25 bg-cream px-4 py-2.5 text-sm text-charcoal placeholder:text-charcoal-muted focus:border-forest focus:outline-none"
              />
              <button
                type="submit"
                disabled={newsletterState.status === 'submitting'}
                className="min-h-[44px] rounded-lg bg-forest px-5 text-sm font-bold text-cream disabled:opacity-60"
              >
                {newsletterState.status === 'submitting' ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
            {newsletterState.status === 'success' && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-forest">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {newsletterState.message}
              </p>
            )}
            {newsletterState.status === 'error' && (
              <p className="mt-3 text-xs text-sage">{newsletterState.message}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
