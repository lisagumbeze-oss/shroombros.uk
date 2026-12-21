import React from 'react';
import { Clock, Globe, PackageCheck, Plane, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { useRouter } from '../context/RouterContext';
import { SITE_CONFIG } from '../services/config';

const SHIPPING_ZONES = [
  {
    title: 'UK Shipping (Tracked Priority)',
    rate: '£9.99 · Free over £500',
    eta: '1–3 business days',
    desc: 'Discreet tracked delivery across England, Scotland, Wales, and Northern Ireland.',
    Icon: Truck,
  },
  {
    title: 'European Shipping (Tracked EU)',
    rate: '£19.99',
    eta: '3–7 business days',
    desc: 'Discreet tracked courier delivery across European destinations.',
    Icon: Globe,
  },
  {
    title: 'International Shipping (Worldwide)',
    rate: '£29.99',
    eta: '5–12 business days',
    desc: 'Discreet tracked international airmail delivery worldwide.',
    Icon: Plane,
  },
];

export function DeliveryReturnsPage() {
  const { navigate } = useRouter();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Shipping &amp; Packaging Policy</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
          Shipping Policy — Shroom Bros UK
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          At Shroom Bros UK ({SITE_CONFIG.domain}), we are committed to ensuring every order arrives
          safely, discreetly, and on time. Your shipping method is automatically matched to your
          selected destination country at checkout.
        </p>
      </section>

      {/* Shipping Zones Grid */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        {SHIPPING_ZONES.map((zone) => {
          const Icon = zone.Icon;
          return (
            <div key={zone.title} className="rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-forest shadow-2xs ring-1 ring-[#eaeaec]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-lg font-normal text-[#191919]">{zone.title}</h2>
              <p className="mt-1 text-sm font-extrabold text-forest">{zone.rate}</p>
              <p className="text-xs font-semibold text-charcoal-muted">Est. {zone.eta}</p>
              <p className="mt-2.5 text-xs leading-relaxed text-charcoal-muted">{zone.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Policy Details */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="light-card rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <PackageCheck className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">Discreet, Air-Tight Packaging</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            All orders are shipped in plain, unmarked exterior packaging with zero indication of the
            contents. Each item is sealed in an air-tight, tear-proof protective bag using sanitized
            glove handling and cushioned with protective packing materials to preserve freshness.
          </p>
        </section>

        <section className="light-card rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <Clock className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">Same-Day Dispatch &amp; Tracking</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            Orders confirmed before <strong className="text-[#191919]">11:00 am</strong> (Monday–Saturday)
            are dispatched the same working day via secure, trackable delivery. You receive
            automatic email updates whenever your order status changes, and you can check live
            courier tracking anytime on{' '}
            <button
              type="button"
              onClick={() => navigate('/track-your-order')}
              className="font-bold text-forest underline"
            >
              Track Your Order
            </button>
            .
          </p>
        </section>

        <section className="light-card rounded-2xl p-6 sm:col-span-2 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <ShieldCheck className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">
              Lost Parcels &amp; Stock Availability
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            In the unlikely event that a parcel is lost in transit or arrives damaged, notify us
            within <strong className="text-[#191919]">7 days of delivery</strong> and we will work
            closely with the courier to resolve the issue via replacement, store credit, or refund.
            In the rare case that an item becomes unavailable before dispatch, we will contact you
            within 3 days to arrange a suitable alternative or resolution.
          </p>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eaeaec] bg-[#fdf3f9] p-6 text-sm text-charcoal-muted">
        <span>
          Questions about shipping? Email{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="font-bold text-forest underline underline-offset-4"
          >
            {SITE_CONFIG.supportEmail}
          </a>{' '}
          or review our{' '}
          <button
            type="button"
            onClick={() => navigate('/returns-and-refund')}
            className="font-bold text-forest underline underline-offset-4"
          >
            Returns &amp; Refund Policy
          </button>
          .
        </span>
        <a
          href={SITE_CONFIG.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-xs font-bold text-white hover:bg-[#1ebe5d]"
        >
          <WhatsAppIcon className="h-4 w-4 text-white" />
          <span>Chat on WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
