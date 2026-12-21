import React from 'react';
import { Clock, Globe, Mail, PackageCheck, ShieldCheck, Truck } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import { SITE_CONFIG } from '../../services/config';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';

const FOOTER_TRUST_PILLS = [
  { icon: Truck, label: 'Free UK Shipping Over £500' },
  { icon: ShieldCheck, label: '5% OFF Crypto Payments' },
  { icon: PackageCheck, label: 'Air-Tight Discreet Packaging' },
  { icon: Globe, label: 'UK, Europe & Worldwide Delivery' },
] as const;

const SHOP_LINKS = [
  { label: 'All Products', href: '/shop' },
  { label: 'Magic Mushrooms', href: '/product-category/magic-mushrooms' },
  { label: 'Shroom Chocolates', href: '/product-category/shroom-chocolates' },
  { label: 'Shroom Gummies', href: '/product-category/shroom-gummies' },
  { label: 'Shroom Capsules', href: '/product-category/shroom-capsules' },
  { label: 'DMT & Vapes', href: '/product-category/dmt-vape' },
  { label: 'Official Merch', href: '/product-category/merch' },
] as const;

const POLICY_LINKS = [
  { label: 'Winter Deals (Save £35)', href: '/deals', highlight: true },
  { label: 'Wholesale & Bulk (Save 15%)', href: '/wholesale', highlight: true },
  { label: 'About Us', href: '/about' },
  { label: 'Blog & News', href: '/blog-news' },
  { label: 'Track Your Order', href: '/track-your-order' },
  { label: 'Buy Crypto (5% OFF)', href: '/how-to-pay-with-crypto', highlight: true },
  { label: 'Payment Policy', href: '/payment-policy' },
  { label: 'Shipping Policy', href: '/shipping-policy' },
  { label: 'Returns & Refund', href: '/returns-and-refund' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms-and-conditions' },
  { label: 'Official Website', href: '/official-website' },
] as const;

export function Footer() {
  const { navigate } = useRouter();

  const linkHandler = (href: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(href);
  };

  return (
    <footer className="relative border-t border-[#eaeaec] bg-[#f8f7fa] text-charcoal">
      {/* Subtle Brand Gradient Top Accent */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#c81284] via-[#a10d6a] to-[#2aded7]"
      />

      {/* Top Trust Bar */}
      <div className="border-b border-[#eaeaec] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 sm:px-6 lg:grid-cols-4 lg:px-8">
          {FOOTER_TRUST_PILLS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fdf3f9] text-forest">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-bold text-[#191919]">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Footer Grid */}
      <div
        data-reveal="fade-up"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-4">
            <a
              href="/"
              onClick={linkHandler('/')}
              className="inline-block transition-opacity hover:opacity-90"
            >
              <img
                src="/logo.png"
                alt={SITE_CONFIG.brandName}
                className="h-12 w-auto object-contain"
              />
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-charcoal-muted">
              Shroom Bros UK ({SITE_CONFIG.domain}) — United Kingdom&apos;s trusted online magic
              mushroom shop with air-tight discreet packaging and nationwide tracked dispatch.
            </p>

            {/* Accepted Payment Pills */}
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#eaeaec] bg-white px-3 py-1 text-[11px] font-bold text-[#191919]">
                UK Bank Transfer
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
                Crypto (5% OFF)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#eaeaec] bg-white px-3 py-1 text-[11px] font-semibold text-charcoal-muted">
                Min. Order £{SITE_CONFIG.minimumOrderGbp}
              </span>
            </div>
          </div>

          {/* Shop Categories */}
          <div className="md:col-span-2">
            <h2 className="font-sans text-xs font-extrabold tracking-wider text-forest uppercase">
              Shop
            </h2>
            <ul className="mt-4 space-y-2 text-sm text-charcoal-muted">
              {SHOP_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={linkHandler(item.href)}
                    className="inline-block transition-colors hover:text-forest"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Useful Links & Policies */}
          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-extrabold tracking-wider text-forest uppercase">
              Information &amp; Policies
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-charcoal-muted sm:grid-cols-2 md:grid-cols-1">
              {POLICY_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={linkHandler(item.href)}
                    className={`inline-block transition-colors ${'highlight' in item && item.highlight
                      ? 'font-bold text-emerald-700 hover:text-forest'
                      : 'hover:text-forest'
                      }`}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Elevated Contact Support Card */}
          <div className="md:col-span-3">
            <div className="rounded-2xl border border-[#eaeaec] bg-white p-5 shadow-2xs">
              <h2 className="font-sans text-xs font-extrabold tracking-wider text-forest uppercase">
                Customer Support
              </h2>
              <ul className="mt-4 space-y-3 text-xs text-charcoal-muted">
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <a
                    href={`mailto:${SITE_CONFIG.supportEmail}`}
                    className="font-bold text-[#191919] underline decoration-forest/40 underline-offset-4 hover:text-forest"
                  >
                    {SITE_CONFIG.supportEmail}
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#2aded7]" aria-hidden="true" />
                  <span>9:00 am – 5:00 pm, Mon – Sat (UK)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#2aded7]" aria-hidden="true" />
                  <span>UK, European &amp; International Tracked Dispatch</span>
                </li>
              </ul>

              <a
                href={SITE_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                className="mt-5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#1ebe5d]"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0 text-white" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#eaeaec] pt-6 text-xs text-charcoal-muted sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} Shroom Bros UK ({SITE_CONFIG.domain}). All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a href="/privacy-policy" onClick={linkHandler('/privacy-policy')} className="hover:text-forest">
              Privacy
            </a>
            <a href="/terms-and-conditions" onClick={linkHandler('/terms-and-conditions')} className="hover:text-forest">
              Terms
            </a>
            <a href="/faq" onClick={linkHandler('/faq')} className="hover:text-forest">
              FAQ
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
