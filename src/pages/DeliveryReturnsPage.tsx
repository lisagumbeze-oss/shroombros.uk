import React from 'react';
import { Globe, PackageCheck, Plane, RotateCcw, Sparkles, Truck } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG } from '../services/config';

const SHIPPING_ZONES = [
  {
    title: 'UK Shipping (Tracked Priority)',
    rate: '£9.99 (Free over £500)',
    eta: '1–3 business days',
    desc: 'Discreet tracked delivery across England, Scotland, Wales, and Northern Ireland.',
    Icon: Truck,
  },
  {
    title: 'European Shipping (Tracked EU)',
    rate: '£19.99',
    eta: '3–7 business days',
    desc: 'Discreet tracked courier delivery to European destinations.',
    Icon: Globe,
  },
  {
    title: 'International Shipping (Worldwide)',
    rate: '£29.99',
    eta: '5–12 business days',
    desc: 'Discreet international tracked airmail delivery worldwide.',
    Icon: Plane,
  },
];

export function DeliveryReturnsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Shipping, Packaging &amp; Returns</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
          Shipping, Delivery &amp; Returns Policy
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          At Shroom Bros UK ({SITE_CONFIG.domain}), every order is air-tight sealed and dispatched
          discreetly with full tracking. Minimum order value is{' '}
          <strong className="text-[#191919]">£{SITE_CONFIG.minimumOrderGbp}.00 (GBP)</strong>.
        </p>
      </section>

      {/* Shipping Zones Grid */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        {SHIPPING_ZONES.map((zone) => {
          const Icon = zone.Icon;
          return (
            <div
              key={zone.title}
              className="rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6"
            >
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

      {/* Packaging & Returns Details */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="light-card rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <PackageCheck className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">Discreet Packaging &amp; Protection</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            All orders are shipped in plain, unmarked packaging with zero indication of the contents
            on the exterior. Every item is sealed in air-tight protective bags with glove handling
            and strong sanitization measures to protect against moisture, light, and tampering.
          </p>
        </section>

        <section className="light-card rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <RotateCcw className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">Damaged Items &amp; Returns</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            All customer concerns, defective item reports, and refund requests must be submitted
            within <strong className="text-[#191919]">7 days of delivery</strong> so our team can
            investigate promptly. Where appropriate, a replacement product or single-use store
            credit coupon (valid for 90 days) may be issued.
          </p>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eaeaec] bg-[#fdf3f9] p-6 text-sm text-charcoal-muted">
        <span>
          Questions about your parcel? Email{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="font-bold text-forest underline underline-offset-4"
          >
            {SITE_CONFIG.supportEmail}
          </a>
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
