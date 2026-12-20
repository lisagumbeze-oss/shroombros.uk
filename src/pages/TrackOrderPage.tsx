import React, { useState } from 'react';
import { PackageSearch } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG } from '../services/config';

export function TrackOrderPage() {
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim() || !email.trim()) return;
    setStatusMessage(
      `Order lookup received for reference ${orderId.trim().toUpperCase()}. Please contact ${SITE_CONFIG.supportEmail} or message us on WhatsApp for real-time courier tracking updates.`
    );
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="light-card rounded-2xl p-6 sm:p-10">
        <div className="flex items-center gap-2.5 text-forest">
          <PackageSearch className="h-5 w-5" aria-hidden="true" />
          <span className="text-xs font-bold tracking-wider uppercase">UK Dispatch Tracking</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-normal text-[#191919]">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
          Orders placed before 11am are dispatched the same working day via tracked UK Priority
          delivery (1–3 business days). Enter your order reference and billing email below.
        </p>

        <form onSubmit={handleTrack} className="mt-6 space-y-4">
          <div>
            <label htmlFor="track-order-id" className="block text-xs font-bold text-charcoal">
              Order Number / Reference
            </label>
            <input
              id="track-order-id"
              type="text"
              required
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="e.g. SB-UK-10482"
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="track-email" className="block text-xs font-bold text-charcoal">
              Billing Email
            </label>
            <input
              id="track-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.co.uk"
              className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-md bg-forest px-6 text-sm font-bold text-white hover:bg-forest-deep"
          >
            Track Order
          </button>
        </form>

        {statusMessage && (
          <div className="mt-5 rounded-lg border border-forest/25 bg-[#fdf3f9] p-4 text-xs leading-relaxed text-charcoal">
            {statusMessage}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#eaeaec] pt-5 text-xs text-charcoal-muted">
          <span>Need tracking assistance? Email {SITE_CONFIG.supportEmail}</span>
          <a
            href={SITE_CONFIG.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-[#128C7E] hover:underline"
          >
            <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
