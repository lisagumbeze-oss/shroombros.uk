import React from 'react';
import { FileText, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '../services/config';

const TERMS_SECTIONS = [
  {
    title: '1. Website Terms of Use',
    body: `Welcome to ${SITE_CONFIG.brandName} (${SITE_CONFIG.domain}). By continuing to browse and use this website, you agree to comply with and be bound by these Terms and Conditions of use, which together with our Privacy Policy govern our relationship with you.`,
  },
  {
    title: '2. Ordering, Pricing & Minimum Order',
    body: `All prices are displayed in Great British Pounds (GBP £). A minimum order value of £${SITE_CONFIG.minimumOrderGbp}.00 (GBP) applies to all orders. Orders paid with Cryptocurrency receive an automatic 5% discount on the order subtotal at checkout.`,
  },
  {
    title: '3. Shipping & Delivery',
    body: 'We offer discreet tracked UK Shipping (£9.99, or Free on UK orders over £500), European Shipping (£19.99), and International Shipping (£29.99). Orders confirmed before 11am are dispatched the same working day.',
  },
  {
    title: '4. Contact & Support',
    body: `For any queries regarding these terms or an existing order, contact our support team at ${SITE_CONFIG.supportEmail}.`,
  },
];

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Terms &amp; Conditions</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
          Terms and Conditions
        </h1>
        <p className="mt-2.5 text-sm text-charcoal-muted">
          Governing use of {SITE_CONFIG.brandName} ({SITE_CONFIG.domain})
        </p>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-5">
        {TERMS_SECTIONS.map((sec) => (
          <section key={sec.title} className="light-card rounded-2xl p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#2aded7]" aria-hidden="true" />
              <h2 className="font-display text-xl font-normal text-[#191919]">{sec.title}</h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
