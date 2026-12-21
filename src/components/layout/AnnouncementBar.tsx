import React from 'react';
import { Check, MessagesSquare } from 'lucide-react';
import { SITE_CONFIG } from '../../services/config';

export function AnnouncementBar() {
  return (
    <div className="bg-[#c81284] text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-1.5 px-4 py-2.5 text-xs font-medium tracking-wide sm:px-6 sm:text-[13px] lg:px-8">
        <a
          href={`mailto:${SITE_CONFIG.supportEmail}`}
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
      </div>
    </div>
  );
}
