import React, { useState } from 'react';
import { X } from 'lucide-react';
import { SITE_CONFIG } from '../../services/config';

export function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return null;
  }

  return (
    <div className="bg-forest text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <div className="flex flex-1 flex-wrap items-center justify-center gap-x-6 gap-y-1 font-medium tracking-wide sm:justify-between">
          <span>Customer support: {SITE_CONFIG.supportEmail}</span>
          <span className="hidden sm:inline">UK&apos;s #1 Botanical &amp; Mycology Storefront</span>
          <span>Minimum Order: £{SITE_CONFIG.minimumOrderGbp} · Affordable prices</span>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-white/80 transition-colors hover:bg-white/15 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
