import React from 'react';
import { CheckCircle2, Landmark, ShieldCheck, Sparkles } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { useRouter } from '../context/RouterContext';
import { SITE_CONFIG } from '../services/config';

const ORDER_STEPS = [
  {
    step: '01',
    title: 'Place Your Order at Checkout',
    desc: `Build a bag of at least £${SITE_CONFIG.minimumOrderGbp}.00 (GBP), select your country & shipping zone, and choose UK Bank Transfer or Cryptocurrency.`,
  },
  {
    step: '02',
    title: 'Receive Confirmation & Payment Details',
    desc: `You immediately receive a unique order reference (SB-UK-...) on screen and by email from ${SITE_CONFIG.supportEmail}. Tap WhatsApp anytime for instant settlement details.`,
  },
  {
    step: '03',
    title: 'Automatic Status Updates & Dispatch',
    desc: 'As soon as your payment is confirmed, your order status updates to Paid → Processing → Shipped, with automatic email updates and live tracking.',
  },
];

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
          At Shroom Bros UK ({SITE_CONFIG.domain}), we keep checkout fast, private, and reliable
          with two supported payment methods: <strong>Cryptocurrency (5% OFF)</strong> and{' '}
          <strong>UK Bank Transfer</strong>. All prices are in GBP (£) with a minimum order of{' '}
          <strong className="text-[#191919]">£{SITE_CONFIG.minimumOrderGbp}.00</strong>.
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
            Select <strong>Cryptocurrency</strong> at checkout to receive an instant{' '}
            <strong className="text-emerald-800">5% discount</strong> off your order subtotal —
            applied automatically with no coupon code required.
          </p>
          <ul className="mt-4 space-y-2 text-xs text-charcoal-muted">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>Supported coins: Bitcoin (BTC), Ethereum (ETH), Litecoin (LTC), and Monero (XMR).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>Fast, private settlement with wallet details sent upon order confirmation.</span>
            </li>
          </ul>
          <button
            type="button"
            onClick={() => navigate('/how-to-pay-with-crypto')}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 underline underline-offset-4 hover:text-forest"
          >
            View Step-by-Step MoonPay / Bitcoin.com / Coinbase Guide →
          </button>
        </section>

        <section className="rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6 sm:p-7">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-forest shadow-2xs ring-1 ring-[#eaeaec]">
            <Landmark className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-normal text-[#191919]">
            UK Bank Transfer (Faster Payments)
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">
            Complete your purchase directly via UK Faster Payments bank transfer. Once your order is
            placed, we provide our UK banking details by email or WhatsApp.
          </p>
          <ul className="mt-4 space-y-2 text-xs text-charcoal-muted">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
              <span>
                Always quote your unique order reference (<code className="font-mono">SB-UK-...</code>)
                in the transfer reference for fastest matching.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
              <span>Discreet reference name with no product descriptions on your bank statement.</span>
            </li>
          </ul>
        </section>
      </div>

      {/* How Payment Works */}
      <section className="mt-8 rounded-3xl border border-[#eaeaec] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-normal text-[#191919]">
          How Payment &amp; Confirmation Works
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
          {ORDER_STEPS.map((item) => (
            <div key={item.step} className="rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-5">
              <span className="font-mono text-xs font-extrabold text-forest">{item.step}</span>
              <h3 className="mt-2 font-display text-base text-[#191919]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eaeaec] bg-[#fdf3f9] p-6 text-sm text-charcoal-muted">
        <span>
          Need payment instructions? Email{' '}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="font-bold text-forest underline">
            {SITE_CONFIG.supportEmail}
          </a>
        </span>
        <div className="flex flex-wrap gap-2.5">
          <a
            href={SITE_CONFIG.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#25D366] px-4 text-xs font-bold text-white hover:bg-[#1ebe5d]"
          >
            <WhatsAppIcon className="h-4 w-4 text-white" />
            <span>WhatsApp Support</span>
          </a>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="min-h-[40px] rounded-xl bg-forest px-4 text-xs font-bold text-white hover:bg-forest-deep"
          >
            Browse Shop
          </button>
        </div>
      </div>
    </div>
  );
}
