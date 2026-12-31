import React from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '../services/config';

const PRIVACY_SECTIONS = [
  {
    title: '1. Who We Are',
    body: `Our official website address is ${SITE_CONFIG.domain} (Shroom Bros UK). We respect customer privacy and process personal data responsibly in accordance with UK GDPR and the Data Protection Act 2018.`,
  },
  {
    title: '2. Information We Collect',
    body: 'When you place an order at /checkout, submit an inquiry on /contact, track an order on /track-your-order, or subscribe to our newsletter, we collect only the details you provide: your name, email address, delivery address, postcode/ZIP, country, and order or message contents.',
  },
  {
    title: '3. How We Use Your Data',
    body: 'We use your information strictly to process and dispatch your orders, send transactional order confirmations and automatic order status update emails, respond to support enquiries, and protect our platform against spam or unauthorised access.',
  },
  {
    title: '4. Cookies & Session Security',
    body: 'We use essential HTTP-only session cookies strictly for secure authentication and shopping bag state. We do not sell your personal information or share your browsing history with third-party advertising networks.',
  },
  {
    title: '5. Infrastructure, Storage & Discretion',
    body: 'Order records and enquiries are stored securely on UK-hosted Vercel serverless infrastructure (London lhr1) and Neon Serverless PostgreSQL (London eu-west-2). Parcels are always dispatched in plain, unmarked packaging with zero reference to contents.',
  },
  {
    title: '6. Anonymized Recent Purchase Notices',
    body: 'We may display anonymized notices of recent verified purchases (product name and general city or country only — never names, emails, addresses, or order numbers). You can opt out at checkout using the privacy checkbox so your order is never included.',
  },
  {
    title: '7. Messaging Channels (WhatsApp & Telegram)',
    body: 'If you contact us through WhatsApp or Telegram, your account name and number are visible to us and handled under those services’ terms. Prefilled enquiry messages never include your personal account data from this website unless you choose to type it.',
  },
  {
    title: '8. Your Rights & Privacy Enquiries',
    body: `You may request access to, correction of, or deletion of your personal data at any time by emailing ${SITE_CONFIG.supportEmail}.`,
  },
];

export function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Privacy &amp; Data Protection</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2.5 text-sm text-charcoal-muted">
          Effective for {SITE_CONFIG.brandName} ({SITE_CONFIG.domain}) · UK GDPR &amp; Data
          Protection Act 2018
        </p>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-5">
        {PRIVACY_SECTIONS.map((sec) => (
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
