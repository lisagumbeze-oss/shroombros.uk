import React, { useState } from 'react';
import { X } from 'lucide-react';

export function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return null;
  }

  return (
    <div className="border-b border-ochre/25 bg-paper text-ochre">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <p className="truncate font-medium tracking-wide text-ochre">
          Shroom Bros UK · Official Domain: shroombros.uk · Minimum Order: £100 · Support: support@shroombros.uk
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-ochre/80 transition-colors hover:bg-white/10 hover:text-ochre"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
