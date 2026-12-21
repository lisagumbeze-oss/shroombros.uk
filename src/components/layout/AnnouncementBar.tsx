import React, { useEffect, useRef, useState } from 'react';
import { Check, MessagesSquare } from 'lucide-react';
import { SITE_CONFIG } from '../../services/config';
import { getTopTierDiscountPercent } from '../../shared/wholesale';

function AnnouncementItems({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div
      aria-hidden={duplicate || undefined}
      className="flex shrink-0 items-center gap-10 pr-10 text-xs font-medium tracking-wide whitespace-nowrap sm:text-[13px]"
    >
      <a
        href={`mailto:${SITE_CONFIG.supportEmail}`}
        tabIndex={duplicate ? -1 : undefined}
        className="inline-flex items-center gap-2 text-white transition-opacity hover:opacity-90"
      >
        <MessagesSquare className="h-4 w-4 shrink-0 text-[#2aded7]" aria-hidden="true" />
        <span>Customer support: {SITE_CONFIG.supportEmail}</span>
      </a>

      <span className="inline-flex items-center gap-2">
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2aded7] text-[#c81284]">
          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
        </span>
        <span>UK #1 magic mushroom shop</span>
      </span>

      <span className="inline-flex items-center gap-2">
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2aded7] text-[#c81284]">
          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
        </span>
        <span>Affordable prices</span>
      </span>

      <span className="inline-flex items-center gap-2">
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2aded7] text-[#c81284]">
          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
        </span>
        <span>5% OFF Crypto payments</span>
      </span>

      <a
        href="/wholesale"
        tabIndex={duplicate ? -1 : undefined}
        className="inline-flex items-center gap-2 text-white underline decoration-[#2aded7]/70 underline-offset-4 hover:opacity-90"
      >
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2aded7] text-[#c81284]">
          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
        </span>
        <span>Bulk orders? Save up to {getTopTierDiscountPercent()}%</span>
      </a>

      <span className="inline-flex items-center gap-2">
        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2aded7] text-[#c81284]">
          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
        </span>
        <span>Free UK Shipping Over £500</span>
      </span>
    </div>
  );
}

export function AnnouncementBar() {
  const barRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const node = barRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={barRef} className="overflow-hidden bg-[#c81284] py-2.5 text-white">
      <div className={`sb-marquee-track ${inView ? '' : 'sb-marquee-paused'}`}>
        <AnnouncementItems />
        <AnnouncementItems duplicate />
      </div>
    </div>
  );
}
