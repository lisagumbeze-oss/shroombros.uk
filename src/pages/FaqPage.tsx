import React, { useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG } from '../services/config';

const FAQ_ITEMS = [
  {
    q: 'What is the minimum order value and shipping cost?',
    a: `The minimum order value on Shroom Bros UK is £${SITE_CONFIG.minimumOrderGbp}.00 (GBP). UK Tracked Priority Shipping is £9.99 (and FREE on UK orders over £500). European Tracked Shipping is £19.99 and International Tracked Shipping is £29.99.`,
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept UK Bank Transfer (Faster Payments) and Cryptocurrency (BTC, ETH, LTC, and Monero). Paying with Cryptocurrency automatically applies a 5% discount to your order subtotal at checkout.',
  },
  {
    q: 'How do you package orders for freshness and discretion?',
    a: 'Every order is sealed in air-tight bags using sanitized glove handling to lock in freshness and protect from moisture and light. Parcels are shipped in plain, unmarked outer packaging with zero reference to the contents.',
  },
  {
    q: 'How fast is UK, European, and International delivery?',
    a: 'Orders confirmed before 11am ship the same working day. Estimated delivery is 1–3 business days across the UK, 3–7 business days across Europe, and 5–12 business days internationally.',
  },
  {
    q: 'How can I track my order?',
    a: 'Once your order is placed, you receive a unique order reference (SB-UK-...) by email. You can check your live order status and courier tracking number anytime on our Track Your Order page, and we also email you automatically whenever your order status updates.',
  },
  {
    q: 'How can I contact Shroom Bros UK support?',
    a: `Our UK support team is available Monday to Saturday, 9:00 am – 5:00 pm. Email us at ${SITE_CONFIG.supportEmail}, use our Contact page, or tap WhatsApp for fast assistance.`,
  },
] as const;

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Help &amp; Information</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted sm:text-base">
          Everything you need to know about ordering, 5% Crypto discounts, discreet packaging, and
          tracked UK, European &amp; International shipping.
        </p>
      </section>

      <div className="mt-8 space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className={`rounded-2xl border transition-colors ${
                isOpen
                  ? 'border-forest/40 bg-[#fdf3f9]/40'
                  : 'border-[#eaeaec] bg-white hover:border-forest/30'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
              >
                <span className="font-display text-base font-normal text-[#191919] sm:text-lg">
                  {item.q}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-forest transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <div className="sb-accordion-content" data-open={isOpen ? 'true' : 'false'}>
                <div className="sb-accordion-inner">
                  <p className="px-5 pb-5 text-sm leading-relaxed text-charcoal-muted sm:px-6">
                    {item.a}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6 text-sm text-charcoal-muted">
        <span>
          Still have questions? Email{' '}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="font-bold text-forest underline">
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
