import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SITE_CONFIG } from '../services/config';

const FAQ_ITEMS = [
  {
    q: 'Are the products currently shown available to purchase today?',
    a: 'No. This is the Phase 1 foundation build of Shroom Bros UK. All items listed in the catalogue are clearly labelled demonstration merchandise examples. Payment processing, live checkout, and shipping calculations are intentionally disabled in this phase.',
  },
  {
    q: 'What types of products are permitted on Shroom Bros UK?',
    a: 'Only products verified as lawful for ordinary retail sale in the United Kingdom may be published. Controlled substances (including psilocybin, psilocin, DMT, 5-MeO-DMT, LSD, or similar compounds) are strictly prohibited. Even non-controlled mushroom-labelled foods, extracts, or supplements require manual legal and labelling review before any listing can be approved.',
  },
  {
    q: 'How does the product compliance review and staging process work?',
    a: 'Every imported product record enters a separate staging queue defaulting to PENDING_REVIEW and UNPUBLISHED. Items cannot appear on the public storefront unless a human reviewer manually records approval, review date, and publication status. AI-generated legal approval is never used.',
  },
  {
    q: 'Is there a minimum order value?',
    a: `Yes. The minimum order value on Shroom Bros UK is £${SITE_CONFIG.minimumOrderGbp}.00 (GBP). Your bag tracks progress toward the £${SITE_CONFIG.minimumOrderGbp}.00 minimum automatically.`,
  },
  {
    q: 'Why is live checkout currently inactive?',
    a: 'Core infrastructure (Neon Serverless PostgreSQL, Better Auth sessions, and Resend transactional email) is in place, while payment gateways and shipping fulfillment remain intentionally disabled until final catalogue verification and owner launch approval.',
  },
  {
    q: 'How can I contact Shroom Bros UK?',
    a: `You can reach customer support via email at ${SITE_CONFIG.supportEmail} or submit a demonstration inquiry via the Contact Us page.`,
  },
] as const;

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-medium tracking-wider text-forest uppercase">Help & Information</p>
      <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-charcoal sm:text-4xl">
        Frequently Asked Questions
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
        Key answers regarding the Phase 1 storefront foundation, UK compliance rules, and
        demonstration catalogue behaviour.
      </p>

      <div className="mt-10 divide-y divide-charcoal/10 border-y border-charcoal/10">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="py-5">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left"
              >
                <span className="font-display text-lg font-medium text-charcoal">{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-charcoal-muted transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <p className="mt-3 pr-8 text-sm leading-relaxed text-charcoal-muted">{item.a}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
