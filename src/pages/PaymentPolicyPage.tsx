import React from 'react';
import { CreditCard, Gift, Landmark, Smartphone } from 'lucide-react';
import { SITE_CONFIG } from '../services/config';

export function PaymentPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-bold tracking-wider text-forest uppercase">
        Payment Methods &amp; Ordering Guide
      </p>
      <h1 className="mt-2 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
        Payment Policy — Shroom Bros UK
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
        At Shroom Bros UK ({SITE_CONFIG.domain}), we offer a range of secure, discreet, and
        convenient payment options. Minimum order value is{' '}
        <strong className="text-charcoal">£{SITE_CONFIG.minimumOrderGbp}.00 (GBP)</strong>.
      </p>

      <div className="mt-8 space-y-6 border-t border-[#eaeaec] pt-8 text-sm leading-relaxed text-charcoal-muted">
        <section className="light-card rounded-xl p-6">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <CreditCard className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">Credit &amp; Debit Card</h2>
          </div>
          <p className="mt-2">
            We support major cards including Visa and Mastercard. If a card attempt is declined,
            you can retry via our secondary secure payment page or select re-order from your order
            history, or switch to an alternative payment method.
          </p>
        </section>

        <section className="light-card rounded-xl p-6">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <Landmark className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">Bank Transfer &amp; European Methods</h2>
          </div>
          <p className="mt-2">
            You may complete your order via direct UK bank transfer (please quote your order
            number in the payment reference for fastest processing) as well as supported regional
            options including iDEAL, Bancontact, BLIK, and EPS Transfer.
          </p>
        </section>

        <section className="light-card rounded-xl p-6">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <Smartphone className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">Apple Pay</h2>
          </div>
          <p className="mt-2">
            Pay quickly and privately from compatible Apple devices using Face ID, Touch ID, or
            your device passcode without manually entering card details.
          </p>
        </section>

        <section className="light-card rounded-xl p-6">
          <div className="flex items-center gap-2.5 text-[#191919]">
            <Gift className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-xl font-normal">Shroom Bros UK Gift Cards</h2>
          </div>
          <p className="mt-2">
            Orders can also be redeemed using official Shroom Bros UK Gift Cards. For payment
            enquiries, contact{' '}
            <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="font-bold text-forest underline">
              {SITE_CONFIG.supportEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
