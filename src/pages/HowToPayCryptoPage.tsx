import React, { useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { useRouter } from '../context/RouterContext';
import { SITE_CONFIG } from '../services/config';

type ProviderKey = 'moonpay' | 'bitcoincom' | 'coinbase';

interface CryptoProviderGuide {
  id: ProviderKey;
  optionLabel: string;
  name: string;
  tagline: string;
  url: string;
  urlLabel: string;
  bestFor: string;
  steps: string[];
}

const PROVIDERS: CryptoProviderGuide[] = [
  {
    id: 'moonpay',
    optionLabel: 'Option #1',
    name: 'MoonPay',
    tagline: 'Fast card, Apple Pay & bank-to-crypto checkout in minutes.',
    url: 'https://www.moonpay.com/buy',
    urlLabel: 'Open MoonPay.com',
    bestFor: 'Fastest for first-time buyers',
    steps: [
      'Place your order on shroombros.uk/checkout and select Cryptocurrency to automatically receive 5% OFF.',
      'Copy the exact GBP/crypto order total and the Shroom Bros UK wallet address provided in your order confirmation email or via WhatsApp.',
      'Visit MoonPay.com, select Bitcoin (BTC), Ethereum (ETH), or Litecoin (LTC), and enter your order total in GBP.',
      'Paste our Shroom Bros UK wallet address as the destination wallet (double-check every character).',
      'Complete quick verification and pay with your debit/credit card, Apple Pay, or bank transfer.',
      'Once MoonPay shows the status as "Completed", take a screenshot and send it to us with your order reference.',
    ],
  },
  {
    id: 'bitcoincom',
    optionLabel: 'Option #2',
    name: 'buy.bitcoin.com',
    tagline: 'Simple direct Bitcoin & crypto purchases sent straight to our wallet.',
    url: 'https://buy.bitcoin.com/',
    urlLabel: 'Open buy.bitcoin.com',
    bestFor: 'Direct BTC / LTC transfers',
    steps: [
      'Complete checkout on shroombros.uk selecting Cryptocurrency (5% discount applied automatically).',
      'Get your unique order reference (SB-UK-...) and our receiving wallet address from your confirmation email or WhatsApp.',
      'Go to buy.bitcoin.com, choose your cryptocurrency (e.g. BTC), and enter your discounted order total.',
      'Enter our Shroom Bros UK wallet address as the receiving address.',
      'Follow the on-screen payment prompts to confirm your purchase.',
      'When the transaction status shows "Completed", send us a screenshot along with your order number.',
    ],
  },
  {
    id: 'coinbase',
    optionLabel: 'Option #3',
    name: 'Coinbase.com',
    tagline: 'Trusted UK exchange for instant crypto purchases and wallet transfers.',
    url: 'https://www.coinbase.com/',
    urlLabel: 'Open Coinbase.com',
    bestFor: 'Existing crypto wallet users',
    steps: [
      'Place your order on shroombros.uk/checkout and select Cryptocurrency to lock in your automatic 5% OFF.',
      'Sign in to your Coinbase account (or create one) and purchase BTC, ETH, or LTC for your discounted order amount.',
      'Select "Send & Receive" → "Send" in Coinbase.',
      'Paste the exact Shroom Bros UK wallet address we shared for your order and confirm the send amount.',
      'Review the network fee and click "Send Now" to broadcast the transaction.',
      'Take a screenshot once the transfer is marked "Completed" and share it with us via WhatsApp or email.',
    ],
  },
];

export function HowToPayCryptoPage() {
  const { navigate } = useRouter();
  const [activeProvider, setActiveProvider] = useState<ProviderKey>('moonpay');
  const currentGuide = PROVIDERS.find((p) => p.id === activeProvider) ?? PROVIDERS[0];

  const whatsappScreenshotLink = `${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
    `Hi Shroom Bros UK, I'm ready to send my completed crypto payment screenshot for my order on ${SITE_CONFIG.domain}.`
  )}`;

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* Hero Banner */}
        <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-emerald-800 uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Automatic 5% OFF · No Coupon Code Needed</span>
          </div>

          <h1 className="mt-4 font-display text-3xl leading-tight font-normal tracking-tight text-[#191919] sm:text-5xl">
            How to Buy &amp; Pay with Crypto (Save 5%)
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Paying with Cryptocurrency (<strong className="text-[#191919]">BTC / ETH / LTC / Monero</strong>)
            on <strong className="text-[#191919]">Shroom Bros UK</strong> automatically deducts{' '}
            <strong className="text-emerald-700">5% off your order subtotal</strong> at checkout.
            Don&apos;t have crypto yet? Follow one of our 3 easy payment options below.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-forest px-5 text-sm font-bold text-white shadow-sm hover:bg-forest-deep"
            >
              <span>Shop &amp; Save 5%</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <a
              href={whatsappScreenshotLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#25D366] px-5 text-sm font-bold text-white hover:bg-[#1ebe5d]"
            >
              <WhatsAppIcon className="h-4 w-4 text-white" />
              <span>Need Help? Chat on WhatsApp</span>
            </a>
          </div>
        </section>

        {/* 3 Payment Option Selector Cards */}
        <section className="mt-8">
          <p className="text-xs font-bold tracking-wider text-forest uppercase">
            Payment Instructions — Choose Your Provider
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {PROVIDERS.map((provider) => {
              const selected = provider.id === activeProvider;
              return (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => setActiveProvider(provider.id)}
                  className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                    selected
                      ? 'border-forest bg-[#fdf3f9]/70 shadow-sm ring-1 ring-forest/25'
                      : 'border-[#eaeaec] bg-[#f8f7fa] hover:border-forest/40 hover:bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-forest">
                        {provider.optionLabel}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-charcoal-muted ring-1 ring-[#eaeaec]">
                        {provider.bestFor}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-xl text-[#191919]">{provider.name}</h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">
                      {provider.tagline}
                    </p>
                  </div>

                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-forest">
                    {selected ? 'Viewing Instructions' : 'View Step-by-Step Guide →'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Step-by-Step Guide Card */}
        <section className="mt-6 rounded-3xl border border-[#eaeaec] bg-white p-6 shadow-xs sm:p-9">
          <div className="flex flex-col justify-between gap-4 border-b border-[#eaeaec] pb-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#fdf3f9] text-forest">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-mono text-xs font-bold text-forest uppercase">
                  {currentGuide.optionLabel} · Step-by-Step
                </p>
                <h2 className="font-display text-2xl font-normal text-[#191919]">
                  How to Pay with {currentGuide.name}
                </h2>
              </div>
            </div>

            <a
              href={currentGuide.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-forest/30 bg-[#fdf3f9] px-4 text-xs font-bold text-forest hover:bg-forest hover:text-white"
            >
              <span>{currentGuide.urlLabel}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <ol className="mt-6 space-y-4">
            {currentGuide.steps.map((stepText, idx) => (
              <li
                key={stepText}
                className="flex items-start gap-3.5 rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-4"
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest font-mono text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <p className="pt-0.5 text-sm leading-relaxed text-charcoal">{stepText}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Important Screenshot Notice */}
        <section className="mt-8 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-2xs ring-1 ring-emerald-200">
                <Camera className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-extrabold tracking-wider text-emerald-800 uppercase">
                  Important Final Step
                </p>
                <h2 className="mt-1 font-display text-xl text-[#191919]">
                  Send Your Screenshot Once &ldquo;Completed&rdquo;
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-charcoal-muted">
                  After payment is made, please send us a screenshot once the status shows{' '}
                  <strong className="text-[#191919]">&ldquo;Completed&rdquo;</strong> along with
                  your order reference (<code className="font-mono text-xs">SB-UK-...</code>) via
                  WhatsApp or email ({SITE_CONFIG.supportEmail}) for immediate dispatch.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2.5">
              <a
                href={whatsappScreenshotLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#25D366] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#1ebe5d]"
              >
                <WhatsAppIcon className="h-4 w-4 text-white" />
                <span>Send via WhatsApp</span>
              </a>
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}?subject=${encodeURIComponent(
                  'Crypto Payment Screenshot — Shroom Bros UK'
                )}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-300 bg-white px-5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Email Screenshot</span>
              </a>
            </div>
          </div>
        </section>

        {/* Trust strip */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-charcoal-muted">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#2aded7]" aria-hidden="true" />
            Automatic 5% OFF Crypto Orders
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#2aded7]" aria-hidden="true" />
            BTC · ETH · LTC · Monero Accepted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#2aded7]" aria-hidden="true" />
            Instant Email Updates on Payment &amp; Dispatch
          </span>
        </div>
      </div>
    </div>
  );
}
