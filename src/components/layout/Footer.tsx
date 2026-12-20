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
    <footer className="border-t border-ochre/25 bg-forest-deep text-charcoal">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-4">
            <img
              src="/logo.png"
              alt={SITE_CONFIG.brandName}
              className="h-12 w-auto object-contain"
            />
            <p className="sr-only">{SITE_CONFIG.brandName}</p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-charcoal-muted">
              Cosmic mycology journal, Shroomdex strain encyclopedia, and compliance-verified UK
              merchandise at <span className="text-ochre">{SITE_CONFIG.domain}</span>.
            </p>
            <p className="mt-4 text-sm text-charcoal">
              Support:{' '}
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="text-ochre underline decoration-ochre/60 underline-offset-4 transition-colors hover:text-forest"
              >
                {SITE_CONFIG.supportEmail}
              </a>
            </p>
            <p className="mt-2.5 text-sm">
              <a
                href={SITE_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                className="inline-flex items-center gap-2 text-[#25D366] transition-colors hover:text-forest"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                <span className="underline decoration-[#25D366]/60 underline-offset-4">
                  WhatsApp Support
                </span>
              </a>
            </p>
            <p className="mt-2 text-xs text-charcoal-muted">
              Region: {SITE_CONFIG.country} · Currency: {SITE_CONFIG.currencyCode} (
              {SITE_CONFIG.currencySymbol})
            </p>
          </div>

          {/* Explore */}
          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-ochre">
              Explore
            </h2>
            <ul className="mt-4 space-y-1.5 text-sm text-charcoal-muted">
              <li>
                <a href="/" onClick={linkHandler('/')} className="inline-block py-1 hover:text-forest">
                  Home
                </a>
              </li>
              <li>
                <a href="/shop" onClick={linkHandler('/shop')} className="inline-block py-1 hover:text-forest">
                  Shop Merchandise
                </a>
              </li>
              <li>
                <a href="/shroomdex" onClick={linkHandler('/shroomdex')} className="inline-block py-1 hover:text-forest">
                  Shroomdex Encyclopedia
                </a>
              </li>
              <li>
                <a href="/magic-mushroom-blog" onClick={linkHandler('/magic-mushroom-blog')} className="inline-block py-1 hover:text-forest">
                  Mycology Blog
                </a>
              </li>
              <li>
                <a href="/about-us" onClick={linkHandler('/about-us')} className="inline-block py-1 hover:text-forest">
                  About Us
                </a>
              </li>
              <li>
                <a href="/contact-us" onClick={linkHandler('/contact-us')} className="inline-block py-1 hover:text-forest">
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          {/* UK Regions */}
          <div className="md:col-span-2">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-ochre">
              UK Coverage
            </h2>
            <ul className="mt-4 space-y-1.5 text-sm text-charcoal-muted">
              <li>London</li>
              <li>Manchester</li>
              <li>Birmingham</li>
              <li>Edinburgh</li>
              <li>Glasgow</li>
              <li>Bristol &amp; Leeds</li>
            </ul>
          </div>

          {/* Policies & Verification */}
          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-ochre">
              Policies &amp; Verification
            </h2>
            <ul className="mt-4 space-y-1.5 text-sm text-charcoal-muted">
              <li>
                <a href="/official-website" onClick={linkHandler('/official-website')} className="inline-block py-1 hover:text-forest">
                  Official Website &amp; Scam Warning
                </a>
              </li>
              <li>
                <a href="/governance" onClick={linkHandler('/governance')} className="inline-block py-1 hover:text-forest">
                  Catalogue Governance &amp; RBAC
                </a>
              </li>
              <li>
                <a href="/privacy-policy" onClick={linkHandler('/privacy-policy')} className="inline-block py-1 hover:text-forest">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/payment-refund-policy" onClick={linkHandler('/payment-refund-policy')} className="inline-block py-1 hover:text-forest">
                  Payment &amp; Returns Policy
                </a>
              </li>
              <li>
                <a href="/shipping-policy" onClick={linkHandler('/shipping-policy')} className="inline-block py-1 hover:text-forest">
                  Shipping Policy
                </a>
              </li>
              <li>
                <a href="/faq" onClick={linkHandler('/faq')} className="inline-block py-1 hover:text-forest">
                  FAQ
                </a>
              </li>
              <li>
                <a href="/terms" onClick={linkHandler('/terms')} className="inline-block py-1 hover:text-forest">
                  Terms &amp; Conditions
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-ochre/20 pt-6 text-xs text-charcoal-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Shroom Bros UK ({SITE_CONFIG.domain}). All rights reserved.</p>
          <p>Official Support: {SITE_CONFIG.supportEmail}</p>
        </div>
      </div>
    </footer>
  );
}
