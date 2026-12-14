import React from 'react';
import { SITE_CONFIG } from '../services/config';

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-medium tracking-wider text-forest uppercase">
        Legal Placeholder · Draft Template
      </p>
      <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-charcoal sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-3 text-xs text-charcoal-muted">
        Document Status: Phase 1 Placeholder · Requires formal UK legal review prior to commercial
        launch.
      </p>

      <div className="mt-8 space-y-8 border-t border-charcoal/10 pt-8 text-sm leading-relaxed text-charcoal-muted">
        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">
            1. Data Controller Placeholder
          </h2>
          <p className="mt-2">
            This placeholder outlines how {SITE_CONFIG.brandName} ({SITE_CONFIG.domain}) intends to
            handle personal data in alignment with the UK General Data Protection Regulation (UK
            GDPR) and the Data Protection Act 2018 once live trading commences.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">
            2. Phase 1 Demonstration Data Handling
          </h2>
          <p className="mt-2">
            During this Phase 1 demonstration build, customer accounts, payment processing, and
            persistent newsletter databases are inactive. Any form inputs tested on the storefront
            are validated transiently on the server and are not sold or shared with third-party
            brokers.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">
            3. UK Infrastructure &amp; Sub-Processor Readiness
          </h2>
          <p className="mt-2">
            Our production data architecture uses Vercel (London region lhr1), Neon Serverless
            PostgreSQL (London region aws-eu-west-2), Better Auth for session security, and Resend
            for transactional emails. Full data residency disclosures, retention schedules, cookie
            notices, and lawful basis statements will be finalised prior to commercial launch.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-medium text-charcoal">4. Privacy Enquiries</h2>
          <p className="mt-2">
            Questions regarding privacy governance may be addressed to{' '}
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
