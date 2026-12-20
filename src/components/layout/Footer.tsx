import React from 'react';
import { useRouter } from '../../context/RouterContext';
import { SITE_CONFIG } from '../../services/config';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';

export function Footer() {
  const { navigate } = useRouter();

  const linkHandler = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(href);
  };

  return (
    <footer className="border-t border-[#eaeaec] bg-[#f8f7fa] text-charcoal">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* SHROOM BROS */}
          <div className="md:col-span-4">
            <img
              src="/logo.png"
              alt={SITE_CONFIG.brandName}
              className="h-12 w-auto object-contain"
            />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-charcoal-muted">
              Shroom Bros UK ({SITE_CONFIG.domain}) — United Kingdom&apos;s botanical &amp;
              mycology storefront, Shroomdex encyclopedia, and compliance-verified merchandise hub.
            </p>
            <p className="mt-4 text-xs font-medium text-charcoal-muted">
              Region: {SITE_CONFIG.country} · Currency: {SITE_CONFIG.currencyCode} (
              {SITE_CONFIG.currencySymbol}) · Minimum Order: £{SITE_CONFIG.minimumOrderGbp}
            </p>
          </div>

          {/* CATEGORIES */}
          <div className="md:col-span-2">
            <h2 className="font-sans text-xs font-bold uppercase tracking-wider text-forest">
              Shop &amp; Explore
            </h2>
            <ul className="mt-4 space-y-1.5 text-sm text-charcoal-muted">
              <li>
                <a href="/shop" onClick={linkHandler('/shop')} className="inline-block py-1 hover:text-forest">
                  All Merchandise
                </a>
              </li>
              <li>
                <a href="/shop?category=Apparel" onClick={linkHandler('/shop?category=Apparel')} className="inline-block py-1 hover:text-forest">
                  Apparel
                </a>
              </li>
              <li>
                <a href="/shop?category=Art%20%26%20Prints" onClick={linkHandler('/shop?category=Art%20%26%20Prints')} className="inline-block py-1 hover:text-forest">
                  Art &amp; Prints
                </a>
              </li>
              <li>
                <a href="/shop?category=Carry%20Goods" onClick={linkHandler('/shop?category=Carry%20Goods')} className="inline-block py-1 hover:text-forest">
                  Carry Goods
                </a>
              </li>
              <li>
                <a href="/shop?category=Homeware" onClick={linkHandler('/shop?category=Homeware')} className="inline-block py-1 hover:text-forest">
                  Homeware
                </a>
              </li>
              <li>
                <a href="/shroomdex" onClick={linkHandler('/shroomdex')} className="inline-block py-1 hover:text-forest">
                  Shroomdex
                </a>
              </li>
            </ul>
          </div>

          {/* USEFUL LINKS */}
          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-bold uppercase tracking-wider text-forest">
              Useful Links
            </h2>
            <ul className="mt-4 space-y-1.5 text-sm text-charcoal-muted">
              <li>
                <a href="/blog-news" onClick={linkHandler('/blog-news')} className="inline-block py-1 hover:text-forest">
                  Blog / News
                </a>
              </li>
              <li>
                <a href="/about" onClick={linkHandler('/about')} className="inline-block py-1 hover:text-forest">
                  About us
                </a>
              </li>
              <li>
                <a href="/track-your-order" onClick={linkHandler('/track-your-order')} className="inline-block py-1 hover:text-forest">
                  Track Your Order
                </a>
              </li>
              <li>
                <a href="/payment-policy" onClick={linkHandler('/payment-policy')} className="inline-block py-1 hover:text-forest">
                  Payment Policy
                </a>
              </li>
              <li>
                <a href="/privacy-policy" onClick={linkHandler('/privacy-policy')} className="inline-block py-1 hover:text-forest">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/shipping-policy" onClick={linkHandler('/shipping-policy')} className="inline-block py-1 hover:text-forest">
                  Shipping Policy
                </a>
              </li>
              <li>
                <a href="/returns-and-refund" onClick={linkHandler('/returns-and-refund')} className="inline-block py-1 hover:text-forest">
                  Returns &amp; Refund
                </a>
              </li>
              <li>
                <a href="/terms-and-conditions" onClick={linkHandler('/terms-and-conditions')} className="inline-block py-1 hover:text-forest">
                  Terms &amp; Conditions
                </a>
              </li>
              <li>
                <a href="/official-website" onClick={linkHandler('/official-website')} className="inline-block py-1 hover:text-forest">
                  Official Website
                </a>
              </li>
              <li>
                <a href="/governance" onClick={linkHandler('/governance')} className="inline-block py-1 hover:text-forest">
                  Governance &amp; Compliance
                </a>
              </li>
            </ul>
          </div>

          {/* CONTACTS */}
          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-bold uppercase tracking-wider text-forest">
              Contacts
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-charcoal-muted">
              <li>
                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="font-medium text-charcoal underline decoration-forest/50 underline-offset-4 hover:text-forest"
                >
                  {SITE_CONFIG.supportEmail}
                </a>
              </li>
              <li>9:00 am – 5:00 pm, Monday to Saturday</li>
              <li>Nationwide UK Dispatch (England, Scotland, Wales, NI)</li>
              <li className="pt-1">
                <a
                  href={SITE_CONFIG.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#25D366]/40 bg-white px-3.5 py-2 text-xs font-semibold text-[#128C7E] transition-colors hover:border-[#25D366] hover:bg-[#25D366]/10"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366]" />
                  <span>Join / Chat on WhatsApp</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#eaeaec] pt-6 text-xs text-charcoal-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Shroom Bros UK ({SITE_CONFIG.domain}). All rights reserved.</p>
          <p>Customer support: {SITE_CONFIG.supportEmail}</p>
        </div>
      </div>
    </footer>
  );
}
