import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG } from '../services/config';

export function OfficialWebsitePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Official Domain Verification</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal text-[#191919] sm:text-4xl">
          This Is Our Official UK Website
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          Always confirm you are browsing the authentic Shroom Bros UK domain:{' '}
          <strong className="text-forest">{SITE_CONFIG.domain}</strong>. Official customer support,
          payment instructions, and order status updates come exclusively from{' '}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="font-bold text-forest underline">
            {SITE_CONFIG.supportEmail}
          </a>
          .
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="light-card rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-2 text-forest">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-xl text-[#191919]">Verified Official Channels</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm text-charcoal-muted">
            <li>
              • Official UK Website:{' '}
              <strong className="text-[#191919]">{SITE_CONFIG.domain}</strong>
            </li>
            <li>
              • Official Support Email:{' '}
              <strong className="text-[#191919]">{SITE_CONFIG.supportEmail}</strong>
            </li>
            <li>
              • Official Payment Methods:{' '}
              <strong className="text-[#191919]">
                UK Bank Transfer &amp; Cryptocurrency (5% OFF)
              </strong>
            </li>
            <li>
              • Official WhatsApp:{' '}
              <a
                href={SITE_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Official Shroom Bros UK WhatsApp"
                className="inline-flex items-center gap-1.5 font-bold text-[#128C7E] underline underline-offset-4 hover:text-forest"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366]" />
                <span>Chat via Official WhatsApp</span>
              </a>
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-amber-200 bg-amber-50/50 p-6 sm:p-7">
          <div className="flex items-center gap-2 text-amber-800">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-xl text-[#191919]">Scam &amp; Imposter Warning</h2>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-charcoal-muted">
            Do not trust lookalike domains, unsolicited Telegram/social media DMs, or unverified
            third-party resellers claiming to represent Shroom Bros UK. Always place orders directly
            on <strong className="text-[#191919]">{SITE_CONFIG.domain}</strong> and verify your
            order reference (<code className="font-mono text-xs">SB-UK-...</code>) on our Track
            Your Order page.
          </p>
        </section>
      </div>
    </div>
  );
}
