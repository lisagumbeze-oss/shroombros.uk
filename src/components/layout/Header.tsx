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
  { label: 'Shop', href: '/shop' },
  { label: 'Shroomdex', href: '/shroomdex' },
  { label: 'Blog', href: '/magic-mushroom-blog' },
  { label: 'About Us', href: '/about-us' },
  { label: 'Contact', href: '/contact-us' },
  { label: 'Governance', href: '/governance' },
] as const;

export function Header({ onOpenSearch, onOpenAccount }: HeaderProps) {
  const { currentPath, navigate } = useRouter();
  const { totalCount, openBag } = useBag();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (href: string) => {
    setMobileMenuOpen(false);
    navigate(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ochre/20 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-3 lg:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-lg font-semibold tracking-tight text-forest sm:gap-2.5 sm:text-xl"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-forest sm:h-6 sm:w-6"
          >
            <path
              d="M12 3C7.5 3 4 6.5 4 10.5C4 12.2 5.2 13 6.8 13H17.2C18.8 13 20 12.2 20 10.5C20 6.5 16.5 3 12 3Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M10 13V19C10 20.1 10.9 21 12 21C13.1 21 14 20.1 14 19V13"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <span>Shroom Bros UK</span>
        </a>

        {/* Zone 2: Concise Single-Line Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-4 md:flex lg:gap-7">
          {NAV_LINKS.map((link) => {
            const isActive =
              currentPath === link.href ||
              (link.href === '/shop' && currentPath.startsWith('/shop/'));
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(link.href);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-forest text-forest'
                    : 'border-transparent text-charcoal-muted hover:border-sage hover:text-charcoal'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Utility Controls */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <a
            href={SITE_CONFIG.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            title="Chat on WhatsApp"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[#25D366] transition-colors hover:bg-cream-surface hover:text-forest"
          >
            <WhatsAppIcon className="h-[18px] w-[18px]" />
          </a>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search merchandise catalogue"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-charcoal transition-colors hover:bg-cream-surface hover:text-forest"
          >
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Account status placeholder"
            className="hidden h-11 w-11 items-center justify-center rounded-md text-charcoal transition-colors hover:bg-cream-surface hover:text-forest sm:inline-flex"
          >
            <User className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={openBag}
            aria-label={`Shopping bag, ${totalCount} items`}
            className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-md px-2 text-charcoal transition-colors hover:bg-cream-surface hover:text-forest sm:gap-1.5 sm:px-2.5"
          >
            <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="min-w-[1rem] text-center text-xs font-semibold tabular-nums">
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-charcoal transition-colors hover:bg-cream-surface md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-charcoal/10 bg-paper px-4 py-4 md:hidden"
        >
          <ul className="flex flex-col gap-1">
            <li>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick('/');
                }}
                className={`flex min-h-[44px] items-center rounded-md px-3 text-base font-medium ${
                  currentPath === '/' ? 'bg-cream-surface text-forest' : 'text-charcoal'
                }`}
              >
                Home
              </a>
            </li>
            {NAV_LINKS.map((link) => {
              const isActive =
                currentPath === link.href ||
                (link.href === '/shop' && currentPath.startsWith('/shop/'));
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleLinkClick(link.href);
                    }}
                    className={`flex min-h-[44px] items-center rounded-md px-3 text-base font-medium ${
                      isActive ? 'bg-cream-surface text-forest' : 'text-charcoal'
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-col gap-1 border-t border-charcoal/10 pt-3">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAccount();
              }}
              className="flex min-h-[44px] items-center gap-2 rounded-md px-3 text-left text-sm font-medium text-charcoal hover:bg-cream-surface"
            >
              <User className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>Account Status (Phase 2)</span>
            </button>
            <a
              href="/delivery-returns"
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('/delivery-returns');
              }}
              className="flex min-h-[44px] items-center rounded-md px-3 text-sm text-charcoal-muted hover:text-forest"
            >
              Delivery & Returns (Placeholder)
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
