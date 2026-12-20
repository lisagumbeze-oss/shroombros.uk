import React from 'react';
import { MapPin, PackageCheck, ShieldCheck, Star } from 'lucide-react';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useRouter } from '../context/RouterContext';
import { SITE_CONFIG } from '../services/config';

const UK_CITIES = [
  'London',
  'Manchester',
  'Birmingham',
  'Glasgow',
  'Liverpool',
  'Leeds',
  'Bristol',
  'Edinburgh',
  'Cardiff',
];

export function AboutPage() {
  const { navigate } = useRouter();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-bold tracking-wider text-forest uppercase">About Us</p>
      <h1 className="mt-2 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
        We are SHROOM BROS United Kingdom
      </h1>
      <p className="mt-5 max-w-3xl text-base leading-relaxed text-charcoal-muted">
        Shroom Bros United Kingdom started from two founders with a deep passion for mycology and
        botanical culture. Over the years we grew into an experienced team of researchers,
        cultivation educators, and retail specialists dedicated to delivering high-quality
        merchandise, educational guides, and reliable UK service at{' '}
        <strong className="text-charcoal">{SITE_CONFIG.domain}</strong>.
      </p>

      <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#eaeaec] bg-[#f8f7fa] px-4 py-1.5 text-xs font-bold text-[#191919]">
        <Star className="h-4 w-4 fill-[#f1b51e] text-[#f1b51e]" aria-hidden="true" />
        <span>1.5k+ Customer Reviews · #DABROS</span>
      </div>

      <div className="mt-10 overflow-hidden rounded-xl border border-[#eaeaec]">
        <MediaFrame
          src="/src/assets/images/hero_botanical_atelier_1796660643272.jpg"
          alt="Shroom Bros UK craft and botanical merchandise studio"
          aspect="16:9"
        />
      </div>

      <div className="mt-12 grid grid-cols-1 gap-8 border-t border-[#eaeaec] pt-10 md:grid-cols-3">
        <div className="light-card rounded-xl p-6">
          <PackageCheck className="h-6 w-6 text-forest" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-normal text-[#191919]">
            Professional Packaging for Freshness
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
            We seal our packages in air-tight protective outer bags with careful handling and
            sanitisation measures so every item stays protected from moisture, light, and tampering.
          </p>
        </div>

        <div className="light-card rounded-xl p-6">
          <MapPin className="h-6 w-6 text-forest" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-normal text-[#191919]">
            Nationwide UK Delivery
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
            Fast, discreet, and reliable dispatch across England, Scotland, Wales, and Northern
            Ireland — serving {UK_CITIES.join(', ')}, and everywhere in between.
          </p>
        </div>

        <div className="light-card rounded-xl p-6">
          <ShieldCheck className="h-6 w-6 text-forest" aria-hidden="true" />
          <h2 className="mt-3 font-display text-xl font-normal text-[#191919]">
            UK Legal &amp; Staging Discipline
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
            Every product listing passes through compliance screening and human review before public
            release. Our Shroomdex encyclopedia and 460+ blog articles provide open mycology education.
          </p>
        </div>
      </div>

      <div className="mt-12 flex flex-wrap gap-4 border-t border-[#eaeaec] pt-8">
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="min-h-[44px] rounded-md bg-forest px-6 text-sm font-bold text-white hover:bg-forest-deep"
        >
          Browse Shop
        </button>
        <button
          type="button"
          onClick={() => navigate('/shroomdex')}
          className="min-h-[44px] rounded-md border border-[#eaeaec] bg-white px-6 text-sm font-bold text-charcoal hover:border-forest hover:text-forest"
        >
          Explore Shroomdex
        </button>
      </div>
    </div>
  );
}
