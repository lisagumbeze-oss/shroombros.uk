import React from 'react';
import { Gift, Landmark, ShieldCheck, Sparkles } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { useRouter } from '../context/RouterContext';
import { SITE_CONFIG } from '../services/config';

export function PaymentPolicyPage() {
  const { navigate } = useRouter();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Payment Methods &amp; Ordering Guide</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
          Payment Policy — Shroom Bros UK
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          At Shroom Bros UK ({SITE_CONFIG.domain}), we offer fast, secure, and discreet payment
          methods. Minimum order value is{' '}
          <strong className="text-[#191919]">£{SITE_CONFIG.minimumOrderGbp}.00 (GBP)</strong>.
        </p>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-2xs ring-1 ring-emerald-200">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold tracking-wide text-white">
              5% OFF AUTOMATICALLY
            </span>
          </div>
          <h2 className="mt-4 font-display text-2xl font-normal text-[#191919]">
            Cryptocurrency (BTC / ETH / LTC / Monero)
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">
            Enjoy an automatic <strong className="text-emerald-800">5% discount</strong> on your
            order subtotal whenever you select Cryptocurrency at checkout. Wallet settlement
            instructions are provided immediately after order confirmation for fast, private
            processing.
          </p>
        </section>

        <section className="rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6 sm:p-7">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-forest shadow-2xs ring-1 ring-[#eaeaec]">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-normal text-[#191919]">
            UK Bank Transfer (Faster Payments)
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">
            Complete your order via direct UK Faster Payments bank transfer. Simply include your
            unique order reference (<code className="font-mono text-xs">SB-UK-...</code>) in the
            transfer reference so our dispatch team can confirm and ship your parcel without delay.
          </p>
        </section>

        <section className="rounded-2xl border border-[#eaeaec] bg-white p-6 sm:col-span-2 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2.5 text-[#191919]">
                <Gift className="h-5 w-5 text-forest" aria-hidden="true" />
                <h2 className="font-display text-xl font-normal">
                  Need Payment Assistance?
                </h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                For instant payment instructions or order enquiries, email{' '}
                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="font-bold text-forest underline"
                >
                  {SITE_CONFIG.supportEmail}
                </a>{' '}
                or chat directly on WhatsApp.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <a
                href={SITE_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#25D366] px-5 text-xs font-bold text-white hover:bg-[#1ebe5d]"
              >
                <WhatsAppIcon className="h-4 w-4 text-white" />
                <span>WhatsApp Support</span>
              </a>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="min-h-[42px] rounded-xl bg-forest px-5 text-xs font-bold text-white hover:bg-forest-deep"
              >
                Browse Shop
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
