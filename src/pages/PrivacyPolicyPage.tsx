import React from 'react';
import { SITE_CONFIG } from '../services/config';

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-bold tracking-wider text-forest uppercase">Privacy Policy</p>
      <h1 className="mt-2 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-3 text-xs text-charcoal-muted">
        Effective for {SITE_CONFIG.brandName} ({SITE_CONFIG.domain}) · UK GDPR &amp; Data
        Protection Act 2018
      </p>

      <div className="mt-8 space-y-8 border-t border-[#eaeaec] pt-8 text-sm leading-relaxed text-charcoal-muted">
        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">1. Who We Are</h2>
          <p className="mt-2">
            Our official website address is{' '}
            <strong className="text-charcoal">{SITE_CONFIG.domain}</strong>. We handle personal data
            responsibly in accordance with UK GDPR and the Data Protection Act 2018.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">
            2. Information We Collect &amp; Cookies
          </h2>
          <p className="mt-2">
            When you contact support, subscribe to our newsletter, or manage your account session,
            we collect only the details necessary to process your request, maintain authentication
            security, and prevent spam or abuse. Session cookies are HTTP-only and used strictly for
            secure sign-in and preferences.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">
            3. UK Infrastructure &amp; Data Security
          </h2>
          <p className="mt-2">
            Our platform operates on UK-hosted Vercel serverless infrastructure (London lhr1), Neon
            Serverless PostgreSQL (London aws-eu-west-2), Better Auth session security, and Resend
            transactional email. We never sell or rent personal information to third-party data
            brokers.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-normal text-[#191919]">4. Privacy Enquiries</h2>
          <p className="mt-2">
            To request access, correction, or deletion of your data, email{' '}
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
