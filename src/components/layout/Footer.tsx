import React from 'react';
import { useRouter } from '../../context/RouterContext';
import { SITE_CONFIG } from '../../services/config';

export function Footer() {
  const { navigate } = useRouter();

  const linkHandler = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(href);
  };

  return (
    <footer className="border-t border-charcoal/10 bg-forest-deep text-cream">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-5">
            <p className="font-display text-2xl font-medium tracking-tight text-cream">
              {SITE_CONFIG.brandName}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream/80">
              An independent UK retail foundation focused on botanical lifestyle merchandise and
              strictly compliance-verified product governance.
            </p>
            <p className="mt-4 text-sm text-cream/90">
              Customer support:{' '}
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="underline decoration-ochre/70 underline-offset-4 transition-colors hover:text-ochre"
              >
                {SITE_CONFIG.supportEmail}
              </a>
            </p>
            <p className="mt-2 text-xs text-cream/65">
              Region: {SITE_CONFIG.country} · Default Currency: {SITE_CONFIG.currencyCode} (
              {SITE_CONFIG.currencySymbol})
            </p>
          </div>

          {/* Storefront Links */}
          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-ochre">
              Storefront
            </h2>
            <ul className="mt-4 space-y-1.5 text-sm text-cream/80">
              <li>
                <a href="/" onClick={linkHandler('/')} className="inline-block py-1 hover:text-cream">
                  Home
                </a>
              </li>
              <li>
                <a href="/shop" onClick={linkHandler('/shop')} className="inline-block py-1 hover:text-cream">
                  Shop Demo Catalogue
                </a>
              </li>
              <li>
                <a href="/about" onClick={linkHandler('/about')} className="inline-block py-1 hover:text-cream">
                  About Us
                </a>
              </li>
              <li>
                <a href="/faq" onClick={linkHandler('/faq')} className="inline-block py-1 hover:text-cream">
                  Frequently Asked Questions
                </a>
              </li>
              <li>
                <a href="/contact" onClick={linkHandler('/contact')} className="inline-block py-1 hover:text-cream">
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          {/* Policies & Governance */}
          <div className="md:col-span-4">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-ochre">
              Policies & Compliance
            </h2>
            <ul className="mt-4 space-y-1.5 text-sm text-cream/80">
              <li>
                <a
                  href="/governance"
                  onClick={linkHandler('/governance')}
                  className="inline-block py-1 hover:text-cream"
                >
                  Catalogue Governance & Staging
                </a>
              </li>
              <li>
                <a href="/privacy" onClick={linkHandler('/privacy')} className="inline-block py-1 hover:text-cream">
                  Privacy Policy (Placeholder)
                </a>
              </li>
              <li>
                <a href="/terms" onClick={linkHandler('/terms')} className="inline-block py-1 hover:text-cream">
                  Terms & Conditions (Placeholder)
                </a>
              </li>
              <li>
                <a
                  href="/delivery-returns"
                  onClick={linkHandler('/delivery-returns')}
                  className="inline-block py-1 hover:text-cream"
                >
                  Delivery & Returns (Placeholder)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-cream/15 pt-8 text-xs text-cream/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {SITE_CONFIG.brandName}. All demo items shown are
            non-controlled lifestyle merchandise placeholders.
          </p>
          <p>Phase 1 Architectural Foundation · Checkout & Payments Disabled</p>
        </div>
      </div>
    </footer>
  );
}
