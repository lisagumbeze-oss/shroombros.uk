import React from 'react';
import { SITE_CONFIG } from '../services/config';

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-medium tracking-wider text-forest uppercase">
        Legal Placeholder · Draft Template
      </p>
      <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-charcoal sm:text-4xl">
        Terms and Conditions
      </h1>
      <p className="mt-3 text-xs text-charcoal-muted">
        Document Status: Phase 1 Placeholder · Requires formal UK legal review prior to commercial
        launch.
      </p>

      <div className="mt-8 space-y-8 border-t border-charcoal/10 pt-8 text-sm leading-relaxed text-charcoal-muted">
        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">
            1. Scope of Demonstration Site
          </h2>
          <p className="mt-2">
            {SITE_CONFIG.brandName} ({SITE_CONFIG.domain}) is currently presented as a Phase 1
            architectural demonstration. No binding offers for sale, contracts of purchase, or
            payment transactions can be formed on this site during this stage.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">
            2. Lawful UK Retail Compliance
          </h2>
          <p className="mt-2">
            Future product offerings will remain strictly limited to goods verified as lawful for
            ordinary retail sale under United Kingdom law. Controlled substances are excluded from
            our platform, and no content on this storefront constitutes legal, medical, or
            nutritional advice.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">
            3. Pricing & Currency (GBP)
          </h2>
          <p className="mt-2">
            All demonstration prices are displayed in Great British Pounds (GBP £) strictly to
            verify catalogue presentation and bag calculation layouts. A minimum order value of{' '}
            <strong className="text-charcoal">£{SITE_CONFIG.minimumOrderGbp}.00 (GBP)</strong> applies
            to orders. Final retail pricing, VAT treatment, and statutory UK consumer rights terms
            under the Consumer Rights Act 2015 will be confirmed before Phase 2 launch.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">4. Contact</h2>
          <p className="mt-2">
            For queries regarding these draft terms, contact{' '}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="font-medium text-forest underline underline-offset-4"
            >
              {SITE_CONFIG.supportEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
