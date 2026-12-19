import React from 'react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG } from '../services/config';

export function DeliveryReturnsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-medium tracking-wider text-forest uppercase">
        Operations Placeholder · Draft Template
      </p>
      <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-charcoal sm:text-4xl">
        Delivery and Returns
      </h1>
      <p className="mt-3 text-xs text-charcoal-muted">
        Document Status: Phase 1 Placeholder · Shipping calculations and carrier SLAs are not active.
      </p>

      <div className="mt-8 space-y-8 border-t border-charcoal/10 pt-8 text-sm leading-relaxed text-charcoal-muted">
        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">
            1. Phase 1 Dispatch Status
          </h2>
          <p className="mt-2">
            Live order placement, courier integrations, and shipping fee calculators are intentionally
            disabled during this Phase 1 foundation build. No delivery timeframes or dispatch
            promises are made at this stage.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">
            2. Minimum Order &amp; Planned UK Delivery Structure
          </h2>
          <p className="mt-2">
            The minimum order requirement is <strong className="text-charcoal">£{SITE_CONFIG.minimumOrderGbp}.00 (GBP)</strong>.
            Once commercial operations are approved and enabled in a subsequent development phase,
            this page will detail UK domestic carrier options, dispatch cut-off times, postage rates
            in GBP (£), and packaging standards.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">
            3. Statutory Cancellation & Returns Placeholder
          </h2>
          <p className="mt-2">
            Final return eligibility, unused merchandise inspection rules, and statutory UK online
            cancellation rights under the Consumer Contracts Regulations will be published here prior
            to live checkout activation.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">4. Support Contact</h2>
          <p className="mt-2">
            Direct correspondence regarding future fulfilment may be sent to{' '}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="font-medium text-forest underline underline-offset-4"
            >
              {SITE_CONFIG.supportEmail}
            </a>{' '}
            or via{' '}
            <a
              href={SITE_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp"
              className="inline-flex items-center gap-1 font-medium text-[#25D366] underline underline-offset-4 hover:text-forest"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
              <span>WhatsApp</span>
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
