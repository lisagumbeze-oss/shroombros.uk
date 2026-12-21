import React from 'react';
import {
  ArrowRight,
  Globe,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { useRouter } from '../context/RouterContext';
import { SITE_CONFIG } from '../services/config';

const UK_CITIES = [
  'London',
  'Manchester',
  'Birmingham',
  'Glasgow',
  'Liverpool',
  'Leeds',
  'Bristol',
  'Edinburgh',
  'Cardiff',
];

const UK_REGIONS = ['England', 'Scotland', 'Wales', 'Northern Ireland'];

const PRODUCT_HIGHLIGHTS = [
  {
    title: 'Dried Magic Mushrooms',
    desc: 'Featuring our most popular classics including Golden Teachers and Brazilian Cubensis.',
    category: 'MAGIC MUSHROOMS',
  },
  {
    title: 'Microdose Shroom Capsules',
    desc: 'Precision-measured microdose blends crafted for clarity, focus, and daily balance.',
    category: 'SHROOM CAPSULES',
  },
  {
    title: 'Magic Mushroom Chocolates',
    desc: 'Rich artisan-crafted mushroom chocolate bars in signature flavours.',
    category: 'SHROOM CHOCOLATES',
  },
  {
    title: 'Magic Mushroom Gummies',
    desc: 'Consistent, delicious fruit-infused gummies sealed for freshness.',
    category: 'SHROOM GUMMIES',
  },
];

export function AboutPage() {
  const { navigate } = useRouter();

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* Modern Editorial Hero Section */}
        <section className="hero-light-banner overflow-hidden rounded-3xl border border-[#eaeaec] p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>About Shroom Bros UK</span>
              </div>

              <h1 className="mt-4 font-display text-3xl leading-tight font-normal tracking-tight text-[#191919] sm:text-5xl">
                We are SHROOM BROS United Kingdom
              </h1>

              <p className="mt-4 font-display text-lg leading-snug text-forest sm:text-xl">
                Shroom Bros United Kingdom started from 2 guys with a strong passion for Magic
                Mushrooms.
              </p>

              <div className="mt-5 space-y-4 text-sm leading-relaxed text-charcoal-muted sm:text-base">
                <p>
                  Shroom Bros UK has been growing and sharing magic mushrooms with friends for
                  years! This led us to start an Online Shroom Dispensary 3 years ago so magic
                  mushrooms could be accessible to all UK 19+.
                </p>
                <p>
                  We have evolved an elite team of mycologists, cultivators, psychonauts, and
                  holistic medicine advocates!
                </p>
                <p>
                  Shroom Bros UK offers a wide variety of Magic Mushroom Products to buy. We offer
                  everything from Dried magic mushrooms, microdose shroom capsules, Magic Mushroom
                  chocolates, and magic mushroom gummies.
                </p>
                <p>
                  Our most popular dried mushrooms are the classic{' '}
                  <strong className="text-[#191919]">Golden Teachers</strong> and the{' '}
                  <strong className="text-[#191919]">Brazilian Cubensis</strong>. Hope to see you
                  begin your next mushroom journey with the help of{' '}
                  <strong className="text-forest">#DABRO</strong>.
                </p>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-forest-deep"
                >
                  <span>Explore Our Shop</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href={`${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
                    `Hi Shroom Bros UK, I'm reading your About page on ${SITE_CONFIG.domain}/about and have a question.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#25D366]/50 bg-white px-5 text-sm font-bold text-[#128C7E] transition-colors hover:border-[#25D366] hover:bg-[#f2fbf5]"
                >
                  <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                  <span>Chat with #DABRO</span>
                </a>
              </div>
            </div>

            {/* Right Visual Showcase + 1.5k+ Reviews Card */}
            <div className="space-y-4 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#eaeaec] bg-white p-4 shadow-sm">
                <img
                  src="https://shroombros.co.uk/wp-content/uploads/2025/04/banner-6.png"
                  alt="Shroom Bros UK Magic Mushroom Collection"
                  className="mx-auto max-h-[300px] w-auto object-contain"
                />
              </div>

              <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-2xs sm:flex-row">
                <img
                  src="https://shroombros.co.uk/wp-content/uploads/2025/04/testimonial.png"
                  alt="Verified Shroom Bros UK Customers"
                  className="h-12 w-auto object-contain"
                />
                <div className="text-center sm:text-right">
                  <div className="flex items-center justify-center gap-0.5 sm:justify-end">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className="h-4 w-4 fill-[#f1b51e] text-[#f1b51e]"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-xs font-extrabold text-[#191919]">(1.5k+ Reviews)</p>
                  <p className="text-[11px] text-charcoal-muted">Trusted UK-wide · #DABRO</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* What We Offer Grid */}
        <section data-reveal="fade-up" className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-forest uppercase">
                Our Collection
              </p>
              <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                Curated Magic Mushroom Products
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

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRODUCT_HIGHLIGHTS.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => navigate(`/shop?category=${encodeURIComponent(item.category)}`)}
                className="group rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6 text-left transition-all hover:-translate-y-0.5 hover:border-forest/40 hover:bg-white hover:shadow-md"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-forest shadow-2xs ring-1 ring-[#eaeaec]">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-lg text-[#191919] group-hover:text-forest">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">{item.desc}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Professional Packaging & Nationwide Delivery Split */}
        <section data-reveal="fade-up" className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#eaeaec] bg-[#f8f7fa] p-7 sm:p-9">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-forest shadow-2xs ring-1 ring-[#eaeaec]">
              <PackageCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
              Professional Packaging for Freshness
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
              Unlike other Online Shroom Dispensaries, we seal our mushrooms in air tight seal bags
              to make sure that product stays fresh. This also ensures that our products aren&apos;t
              tampered with and exposed to light or moisture. We package all of our shrooms into
              bags with gloves and take strong sanitization measures.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold text-[#191919]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#eaeaec] bg-white px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2aded7]" aria-hidden="true" />
                Air-Tight Sealed
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#eaeaec] bg-white px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2aded7]" aria-hidden="true" />
                Moisture &amp; Light Protected
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#eaeaec] bg-white px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2aded7]" aria-hidden="true" />
                Sanitized Glove Handling
              </span>
            </div>
          </div>

          <div className="rounded-3xl border border-[#eaeaec] bg-[#181622] p-7 text-white sm:p-9">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#2aded7]">
              <MapPin className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-5 text-xs font-bold tracking-wider text-[#2aded7] uppercase">
              Nationwide Delivery
            </p>
            <h2 className="mt-1 font-display text-2xl font-normal text-white sm:text-3xl">
              We Deliver Magic Mushrooms Across the United Kingdom
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
              Whether you search for shroom bros near me in{' '}
              <strong className="text-white">{UK_CITIES.join(', ')}</strong>, or anywhere in
              between — we ship across the entire United Kingdom. Same premium quality. Same
              reliable service. Delivered nationwide.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {UK_REGIONS.map((region) => (
                <span
                  key={region}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold text-[#2aded7]"
                >
                  {region}
                </span>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/10 pt-5 text-xs text-white/80">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-[#2aded7]" aria-hidden="true" />
                Fast, discreet UK delivery (Free over £500)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-[#2aded7]" aria-hidden="true" />
                European &amp; International shipping available
              </span>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section data-reveal="fade-up" className="mt-12 rounded-3xl border border-[#eaeaec] bg-[#fdf3f9] p-6 text-center sm:p-10">
          <h2 className="font-display text-2xl font-normal text-[#191919] sm:text-3xl">
            Ready to Begin Your Next Journey with #DABRO?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-charcoal-muted">
            Minimum order £{SITE_CONFIG.minimumOrderGbp}.00 · Save 5% automatically when paying
            with Cryptocurrency · Questions? Reach us at{' '}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="font-bold text-forest underline"
            >
              {SITE_CONFIG.supportEmail}
            </a>
            .
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="min-h-[44px] rounded-xl bg-forest px-6 text-sm font-bold text-white hover:bg-forest-deep"
            >
              Browse Shop
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="min-h-[44px] rounded-xl border border-[#eaeaec] bg-white px-6 text-sm font-bold text-charcoal hover:border-forest hover:text-forest"
            >
              Contact Support
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
