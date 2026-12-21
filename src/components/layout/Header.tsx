import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useBag } from '../../context/BagContext';
import { useRouter } from '../../context/RouterContext';
import { SITE_CONFIG } from '../../services/config';
import { WhatsAppIcon } from '../ui/WhatsAppIcon';

interface HeaderProps {
  onOpenSearch: () => void;
  onOpenAccount: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Shop', href: '/shop' },
  { label: 'Wholesale', href: '/wholesale', highlight: true },
  { label: 'About', href: '/about' },
  { label: 'Blog', href: '/blog-news' },
  { label: 'Buy Crypto', href: '/how-to-pay-with-crypto' },
  { label: 'Track Order', href: '/track-your-order' },
  { label: 'Contact', href: '/contact-us' },
] as const;

export function Header({ onOpenSearch, onOpenAccount }: HeaderProps) {
  const { currentPath, navigate } = useRouter();
  const { totalCount, openBag } = useBag();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (href: string) => {
    setMobileMenuOpen(false);
    navigate(href);
  };

  const whatsappHref = `${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
    `Hi Shroom Bros UK, I'm browsing ${SITE_CONFIG.domain}${currentPath} and have a question.`
  )}`;

  const isLinkActive = (href: string) => {
    if (href === '/') return currentPath === '/';
    if (href === '/shop') return currentPath === '/shop' || currentPath.startsWith('/shop/');
    if (href === '/blog-news') {
      return (
        currentPath === '/blog-news' ||
        currentPath === '/blog' ||
        currentPath.startsWith('/blog/')
      );
    }
    if (href === '/contact-us') return currentPath === '/contact-us' || currentPath === '/contact';
    if (href === '/how-to-pay-with-crypto') {
      return (
        currentPath === '/how-to-pay-with-crypto' ||
        currentPath === '/how-to-pay-with-moonpay' ||
        currentPath === '/buy-crypto'
      );
    }
    return currentPath === href;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#eaeaec] bg-white/92 shadow-[0_4px_20px_rgba(25,25,25,0.03)] backdrop-blur-lg">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Logo */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          aria-label="Shroom Bros UK Home"
          className="flex shrink-0 items-center gap-2 whitespace-nowrap transition-opacity hover:opacity-90"
        >
          <img
            src="/logo.png"
            alt="Shroom Bros UK"
            className="h-10 w-auto object-contain sm:h-11"
          />
          <span className="sr-only">Shroom Bros UK</span>
        </a>

        {/* Zone 2: Modern Pill Navigation Capsule */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 rounded-full border border-[#eaeaec] bg-[#f8f7fa] p-1 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(link.href);
            const isCrypto = 'highlight' in link && link.highlight;
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.href);
                }}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full px-3.5 py-1.5 text-[13px] whitespace-nowrap transition-all ${
                  active
                    ? 'bg-white font-bold text-forest shadow-2xs ring-1 ring-[#eaeaec]'
                    : isCrypto
                      ? 'font-bold text-emerald-700 hover:bg-white/80 hover:text-emerald-800'
                      : 'font-medium text-charcoal-muted hover:bg-white/70 hover:text-[#191919]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Modern Utility Pill Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search products"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#eaeaec] bg-[#f8f7fa] px-3 text-charcoal transition-colors hover:border-forest/40 hover:bg-white hover:text-forest"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden text-xs font-medium text-charcoal-muted xl:inline">
              Search...
            </span>
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            title="Chat on WhatsApp"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#25D366]/35 bg-[#f2fbf5] text-[#25D366] transition-colors hover:border-[#25D366] hover:bg-[#25D366] hover:text-white"
          >
            <WhatsAppIcon className="h-[18px] w-[18px]" />
          </a>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Account"
            title="Account"
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-[#eaeaec] bg-[#f8f7fa] text-charcoal transition-colors hover:border-forest/40 hover:bg-white hover:text-forest sm:inline-flex"
          >
            <User className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={openBag}
            aria-label={`Shopping bag, ${totalCount} items`}
            className={`sb-btn-press inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-xs font-bold ${
              totalCount > 0
                ? 'bg-forest text-white shadow-xs hover:bg-forest-deep'
                : 'border border-[#eaeaec] bg-[#f8f7fa] text-[#191919] hover:border-forest/40 hover:bg-white hover:text-forest'
            }`}
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Bag</span>
            <span
              key={totalCount}
              className={`sb-badge-bump inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold tabular-nums ${
                totalCount > 0 ? 'bg-white text-forest' : 'bg-[#eaeaec] text-[#191919]'
              }`}
            >
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#eaeaec] bg-[#f8f7fa] text-charcoal transition-colors hover:border-forest/40 hover:bg-white lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Modern Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="sb-dropdown-in border-t border-[#eaeaec] bg-white px-4 py-4 shadow-lg lg:hidden"
        >
          <ul className="grid grid-cols-1 gap-1">
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(link.href);
              const isCrypto = 'highlight' in link && link.highlight;
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleLinkClick(link.href);
                    }}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-[#fdf3f9] text-forest'
                        : isCrypto
                          ? 'bg-emerald-50/70 text-emerald-800'
                          : 'text-[#191919] hover:bg-[#f8f7fa]'
                    }`}
                  >
                    <span>{link.label}</span>
                    {isCrypto && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                        5% OFF
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-[#eaeaec] pt-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAccount();
              }}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#eaeaec] bg-[#f8f7fa] px-3 text-xs font-bold text-[#191919]"
            >
              <User className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>Account</span>
            </button>
            <a
              href="/shipping-policy"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('/shipping-policy');
              }}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-xl border border-[#eaeaec] bg-[#f8f7fa] px-3 text-xs font-bold text-[#191919]"
            >
              Shipping Policy
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
