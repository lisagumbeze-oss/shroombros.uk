import React from 'react';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useRouter } from '../context/RouterContext';

export function AboutPage() {
  const { navigate } = useRouter();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-medium tracking-wider text-forest uppercase">About Us</p>
      <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-charcoal sm:text-4xl">
        Shroom Bros UK: A compliance-first British retail foundation.
      </h1>
      <p className="mt-5 max-w-3xl text-base leading-relaxed text-charcoal-muted">
        Shroom Bros UK is being engineered from the ground up for lawful United Kingdom retail.
        Rather than rushing unverified third-party listings onto a storefront, our Phase 1
        architecture establishes an independent brand identity, strict staging isolation, and
        transparent human compliance workflows before live trading begins.
      </p>

      <div className="mt-10 overflow-hidden rounded-xl border border-charcoal/10">
        <MediaFrame
          src="/src/assets/images/hero_botanical_atelier_1796660643272.jpg"
          alt="Shroom Bros UK design studio table with stoneware ceramics and organic textiles"
          aspect="16:9"
        />
      </div>

      <div className="mt-12 grid grid-cols-1 gap-8 border-t border-charcoal/10 pt-10 md:grid-cols-3">
        <div>
          <h2 className="font-display text-xl font-medium text-charcoal">01. UK Legal Discipline</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
            Controlled substances are strictly excluded. Even ordinary food, supplement, or botanical
            items require verified ingredient records and manual human legal review prior to
            publication.
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-medium text-charcoal">02. Staging Isolation</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
            Imported catalogue data enters a dedicated staging structure defaulting to pending
            review and unpublished status. Nothing becomes visible on the storefront automatically.
          </p>
        </div>
        <div>
          <h2 className="font-display text-xl font-medium text-charcoal">03. UK-Hosted Foundation</h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
            Our backend is engineered on Vercel serverless infrastructure (London lhr1), Neon
            Serverless PostgreSQL with Drizzle ORM, Better Auth RBAC, and Resend transactional email.
          </p>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-4 border-t border-charcoal/10 pt-8">
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="min-h-[44px] rounded-md bg-forest px-6 text-sm font-medium text-cream hover:bg-forest-deep"
        >
          Browse Demo Merchandise
        </button>
        <button
          type="button"
          onClick={() => navigate('/governance')}
          className="min-h-[44px] rounded-md border border-charcoal/20 px-6 text-sm font-medium text-charcoal hover:bg-cream-surface"
        >
          Inspect Compliance Architecture
        </button>
      </div>
    </div>
  );
}
