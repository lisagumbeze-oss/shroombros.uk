import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG } from '../services/config';

export function OfficialWebsitePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="hero-light-banner rounded-2xl border border-[#eaeaec] p-6 sm:p-10">
        <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-forest uppercase">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Official Domain Verification</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-normal text-[#191919] sm:text-4xl">
          This Is Our Official UK Website
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-charcoal-muted sm:text-base">
          Verify you are visiting the authentic Shroom Bros UK domain:{' '}
          <strong className="text-forest">{SITE_CONFIG.domain}</strong>. Official customer support
          and order enquiries are handled exclusively through{' '}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="font-bold text-forest underline">
            {SITE_CONFIG.supportEmail}
          </a>
          .
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="light-card rounded-xl p-6">
          <div className="flex items-center gap-2 text-forest">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg text-[#191919]">Official Channels</h2>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm text-charcoal-muted">
            <li>• Official UK Domain: <strong className="text-charcoal">{SITE_CONFIG.domain}</strong></li>
            <li>• Official Email: <strong className="text-charcoal">{SITE_CONFIG.supportEmail}</strong></li>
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

        <section className="light-card rounded-xl border-amber-200 bg-amber-50/40 p-6">
          <div className="flex items-center gap-2 text-amber-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg text-[#191919]">Scam &amp; Imposter Warning</h2>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-charcoal-muted">
            Do not trust lookalike domains, unsolicited Telegram/WhatsApp DMs, or unverified third-party
            resellers claiming to represent Shroom Bros UK. We never request payment via unverified
            direct messages.
          </p>
        </section>
      </div>
    </div>
  );
}
