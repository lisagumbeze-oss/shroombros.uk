import React from 'react';
import { AlertCircle, CheckCircle2, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG } from '../services/config';

export function ReturnsRefundPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Returns &amp; Refund Policy</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
          Returns &amp; Refund Policy — Shroom Bros UK
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          Shroom Bros UK ({SITE_CONFIG.domain}) takes product freshness, quality, and customer
          satisfaction seriously. Every batch is inspected and air-tight sealed prior to dispatch.
        </p>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="light-card rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <AlertCircle className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">1. 7-Day Reporting Window</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            In the rare event that you receive a defective, damaged, or incorrect item, please
            contact our support team within{' '}
            <strong className="text-[#191919]">7 days of delivery</strong> with your order
            reference (<code className="font-mono text-xs">SB-UK-...</code>) and clear photos so we
            can investigate right away. We are unable to process refund or replacement claims
            submitted more than 7 days after delivery.
          </p>
        </section>

        <section className="light-card rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <ShieldCheck className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">
              2. Replacements &amp; Store Credit
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            Each request is reviewed individually by our management team to determine the fairest
            resolution — a replacement product, store credit, or refund. Replacement products are
            issued for verified defective or incorrect items. Approved store credits are valid for{' '}
            <strong className="text-[#191919]">90 days</strong> as a single-use credit (any unused
            balance is forfeited after use).
          </p>
        </section>

        <section className="light-card rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <CheckCircle2 className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">3. Return Shipping Costs</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            Where an item arrives defective, damaged, or incorrect, Shroom Bros UK covers any
            required return shipping costs. For all other approved returns, the customer is
            responsible for return postage fees.
          </p>
        </section>

        <section className="light-card rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <Sparkles className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">4. Refund Settlement Methods</h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
            Where a monetary refund is approved instead of store credit, refunds are settled back
            according to your original checkout payment method — either via{' '}
            <strong className="text-[#191919]">UK Bank Transfer</strong> or{' '}
            <strong className="text-[#191919]">Cryptocurrency</strong> (GBP value at time of
            order).
          </p>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eaeaec] bg-[#fdf3f9] p-6 text-sm text-charcoal-muted">
        <span>
          Need to report an issue with your order? Email{' '}
          <a
            href={`mailto:${SITE_CONFIG.supportEmail}`}
            className="font-bold text-forest underline underline-offset-4"
          >
            {SITE_CONFIG.supportEmail}
          </a>
        </span>
        <a
          href={`${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
            `Hi Shroom Bros UK, I need help with a return or refund enquiry on ${SITE_CONFIG.domain}.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-xs font-bold text-white hover:bg-[#1ebe5d]"
        >
          <WhatsAppIcon className="h-4 w-4 text-white" />
          <span>Contact on WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
