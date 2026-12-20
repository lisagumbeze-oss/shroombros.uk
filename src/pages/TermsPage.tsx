import React from 'react';
import { SITE_CONFIG } from '../services/config';

export function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-bold tracking-wider text-forest uppercase">Terms &amp; Conditions</p>
      <h1 className="mt-2 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
        Terms and Conditions
      </h1>
      <p className="mt-3 text-xs text-charcoal-muted">
        Governing use of {SITE_CONFIG.brandName} ({SITE_CONFIG.domain})
      </p>

      <div className="mt-8 space-y-8 border-t border-[#eaeaec] pt-8 text-sm leading-relaxed text-charcoal-muted">
        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">
            1. Website Terms of Use
          </h2>
          <p className="mt-2">
            Welcome to {SITE_CONFIG.brandName} ({SITE_CONFIG.domain}). By continuing to browse and
            use this website, you agree to comply with and be bound by these Terms and Conditions of
            use, which together with our Privacy Policy govern our relationship with you.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">
            2. Content &amp; UK Retail Compliance
          </h2>
          <p className="mt-2">
            The content of the pages of this website is for general information and educational
            purposes and is subject to change without notice. Public retail offerings on{' '}
            {SITE_CONFIG.domain} remain restricted to goods cleared under United Kingdom law.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">
            3. Pricing, Currency (GBP) &amp; Minimum Order
          </h2>
          <p className="mt-2">
            All prices are displayed in Great British Pounds (GBP £). A minimum order value of{' '}
            <strong className="text-charcoal">£{SITE_CONFIG.minimumOrderGbp}.00 (GBP)</strong>{' '}
            applies to orders. Your use of any information or materials on this website is entirely
            at your own discretion.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">4. Contact</h2>
          <p className="mt-2">
            For queries regarding these terms, contact{' '}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="font-bold text-forest underline underline-offset-4"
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
