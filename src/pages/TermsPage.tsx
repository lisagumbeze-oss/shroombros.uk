import React from 'react';
import { FileText, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '../services/config';

const TERMS_SECTIONS = [
  {
    title: '1. Website Terms of Use',
    body: `Welcome to ${SITE_CONFIG.brandName} (${SITE_CONFIG.domain}). By browsing and using this website, you confirm you are 19+ and agree to comply with and be bound by these Terms and Conditions, which together with our Privacy Policy govern our relationship with you.`,
  },
  {
    title: '2. Pricing, GBP Currency & Minimum Order',
    body: `All prices on ${SITE_CONFIG.domain} are listed in Great British Pounds (GBP £) and may be updated without notice. A minimum order value of £${SITE_CONFIG.minimumOrderGbp}.00 (GBP) applies to all orders.`,
  },
  {
    title: '3. Payment Methods & 5% Crypto Discount',
    body: 'We accept UK Bank Transfer (Faster Payments) and Cryptocurrency (BTC, ETH, LTC, and Monero). Orders paid via Cryptocurrency automatically receive a 5% discount on the order subtotal at checkout. Orders are prepared for dispatch once payment has been confirmed.',
  },
  {
    title: '4. Shipping & Delivery Zones',
    body: 'We ship discreetly with tracking across the UK (£9.99, or Free on UK orders over £500), Europe (£19.99), and International destinations (£29.99). Customers are responsible for providing accurate delivery details at checkout.',
  },
  {
    title: '5. Intellectual Property & Accuracy',
    body: `All original design, layout, graphics, and content on ${SITE_CONFIG.domain} are owned by or licensed to Shroom Bros UK and may not be reproduced without permission. While we strive for complete accuracy across all product descriptions and guides, content is provided for general information and may be updated at any time.`,
  },
  {
    title: '6. Contact & Support',
    body: `For any questions regarding these Terms and Conditions or an active order, contact our UK support team at ${SITE_CONFIG.supportEmail}.`,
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
