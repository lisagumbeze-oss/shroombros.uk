import React from 'react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG } from '../services/config';

export function DeliveryReturnsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-bold tracking-wider text-forest uppercase">
        Shipping, Packaging &amp; Returns Policy
      </p>
      <h1 className="mt-2 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
        Shipping, Delivery &amp; Returns
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
        At Shroom Bros UK ({SITE_CONFIG.domain}), we are committed to ensuring your products arrive
        safely, securely, and in a timely manner across the United Kingdom.
      </p>

      <div className="mt-8 space-y-8 border-t border-[#eaeaec] pt-8 text-sm leading-relaxed text-charcoal-muted">
        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">
            1. Discreet Packaging &amp; Protection
          </h2>
          <p className="mt-2">
            All orders are shipped using discreet packaging, with no indication of the contents on
            the exterior of the parcel. Each package is carefully sealed in a tear-proof protective
            bag and cushioned with environmentally friendly packing materials so your items arrive in
            perfect condition.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">
            2. Minimum Order &amp; Tracked UK Delivery
          </h2>
          <p className="mt-2">
            The minimum order requirement is{' '}
            <strong className="text-charcoal">£{SITE_CONFIG.minimumOrderGbp}.00 (GBP)</strong>.
            Orders are dispatched daily via secure, trackable UK delivery services (1–3 business
            days), with same-day dispatch on confirmed orders placed before 11am.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">
            3. Damaged Items, Returns &amp; Refund Policy
          </h2>
          <p className="mt-2">
            All customer concerns, defective item reports, and refund requests must be submitted
            within <strong className="text-charcoal">7 days of delivery</strong> so our management
            team can investigate right away. Where appropriate, a replacement product or single-use
            store credit coupon (valid for 90 days) may be issued on a case-by-case basis.
          </p>
          <p className="mt-2">
            In cases where an item is defective or incorrect, we cover return shipping costs. In the
            rare event an item becomes unavailable before dispatch, we will contact you within 3
            days to arrange a suitable alternative or resolution.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">4. Support Contact</h2>
          <p className="mt-2">
            Questions regarding shipping or returns may be sent to{' '}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="font-bold text-forest underline underline-offset-4"
            >
              {SITE_CONFIG.supportEmail}
            </a>{' '}
            or via{' '}
            <a
              href={SITE_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp"
              className="inline-flex items-center gap-1 font-bold text-[#128C7E] underline underline-offset-4 hover:text-forest"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 text-[#25D366]" />
              <span>WhatsApp</span>
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
