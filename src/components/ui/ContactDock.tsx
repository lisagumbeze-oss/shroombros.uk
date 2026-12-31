import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useBag } from '../../context/BagContext';
import { useContactContext } from '../../context/ContactContext';
import { useRouter } from '../../context/RouterContext';
import {
  buildContactHref,
  CONTACT_CHANNELS_CONFIG,
  getEnabledChannels,
  isContactPageExcluded,
  serializeCartItemsParam,
  trackContactClick,
  type ContactChannel,
  type ContactLinkParams,
} from '../../shared/contactChannels';
import { ChannelGlyph, getAccessibleChannelLabel } from './ContactIcons';

interface ContactDockProps {
  /** True while any modal, drawer, or overlay is open so the dock hides cleanly */
  hasOpenOverlay: boolean;
}

export function ContactDock({ hasOpenOverlay }: ContactDockProps) {
  const { currentPath } = useRouter();
  const { items: bagItems, isBagOpen } = useBag();
  const { productContext, wholesaleContext, orderContext, mobileMenuOpen } = useContactContext();
  const [showBackToTop, setShowBackToTop] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const channels = getEnabledChannels();
  const dockConfig = CONTACT_CHANNELS_CONFIG.dock;
  const isExcluded = isContactPageExcluded(currentPath);
  const shouldHide = hasOpenOverlay || isBagOpen || mobileMenuOpen;

  // IntersectionObserver on a top sentinel positioned at showAfterScrollPx (no scroll listener)
  useEffect(() => {
    if (!dockConfig.backToTop || isExcluded) {
      setShowBackToTop(false);
      return;
    }
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        // When the top sentinel leaves the viewport upward, user has scrolled past threshold
        setShowBackToTop(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [dockConfig.backToTop, isExcluded, currentPath]);

  const dockParams = useMemo<ContactLinkParams>(() => {
    const isProductRoute =
      currentPath.startsWith('/shop/') || currentPath.startsWith('/product/');
    if (isProductRoute && productContext) {
      return {
        p: productContext.slug,
        v: productContext.variantId,
        q: productContext.quantity > 1 ? productContext.quantity : undefined,
        loc: 'dock',
      };
    }

    if (currentPath === '/wholesale' || currentPath === '/bulk-orders') {
      return {
        ctx: 'wholesale',
        items: wholesaleContext?.itemsParam,
        inv: wholesaleContext?.invoiceNumber,
        cat: wholesaleContext?.category,
        loc: 'dock',
      };
    }

    if (
      currentPath === '/checkout' &&
      orderContext?.orderToken
    ) {
      return {
        ctx: 'order',
        ot: orderContext.orderToken,
        loc: 'dock',
      };
    }

    if (
      (currentPath === '/track-your-order' ||
        currentPath === '/tracking-order' ||
        currentPath === '/parcel-panel') &&
      orderContext?.orderToken
    ) {
      return {
        ctx: 'order',
        ot: orderContext.orderToken,
        loc: 'dock',
      };
    }

    if (currentPath === '/checkout' && bagItems.length > 0) {
      return {
        ctx: 'cart',
        items: serializeCartItemsParam(bagItems),
        loc: 'dock',
      };
    }

    if (
      currentPath === '/how-to-pay-with-crypto' ||
      currentPath === '/how-to-pay-with-moonpay' ||
      currentPath === '/buy-crypto'
    ) {
      return {
        ctx: 'crypto',
        loc: 'dock',
      };
    }

    if (currentPath === '/returns-and-refund' || currentPath === '/payment-refund-policy') {
      return {
        ctx: 'returns',
        loc: 'dock',
      };
    }

    const docTitle =
      typeof document !== 'undefined'
        ? document.title.replace(/\s*\|\s*Shroom Bros UK.*$/i, '').trim()
        : '';

    return {
      ctx: 'general',
      page: currentPath || '/',
      title: docTitle || undefined,
      loc: 'dock',
    };
  }, [currentPath, productContext, wholesaleContext, orderContext, bagItems]);

  if (!CONTACT_CHANNELS_CONFIG.enabled || isExcluded) {
    return null;
  }

  const handleBackToTop = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
    const topTarget =
      document.getElementById('top-of-page') ||
      document.getElementById('main-content');
    if (topTarget) {
      topTarget.focus({ preventScroll: true });
    }
  };

  const handleChannelClick = (channel: ContactChannel) => {
    trackContactClick(channel, 'dock', {
      productId: productContext?.slug,
      category: productContext?.category,
      pageType: currentPath,
    });
  };

  const isRightSide = dockConfig.side === 'right';
  const productNameForAria =
    (currentPath.startsWith('/shop/') || currentPath.startsWith('/product/')) &&
    productContext?.name
      ? productContext.name
      : undefined;

  return (
    <>
      {/* Top sentinel for IntersectionObserver (300px height from top of document) */}
      <div
        ref={sentinelRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 1,
          height: `${dockConfig.showAfterScrollPx}px`,
          pointerEvents: 'none',
        }}
      />

      <aside
        aria-label="Chat with us and back to top"
        aria-hidden={shouldHide || undefined}
        className={`sb-contact-dock fixed z-[35] flex flex-col items-center gap-2 ${
          shouldHide ? 'pointer-events-none invisible opacity-0' : ''
        }`}
        style={{
          ...(isRightSide
            ? { right: 'var(--dock-edge-offset, 16px)' }
            : { left: 'var(--dock-edge-offset, 16px)' }),
          bottom:
            'calc(var(--floating-bottom-offset, 16px) + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {channels.map((channel) => {
          const aria = getAccessibleChannelLabel(channel, productNameForAria);
          const href = buildContactHref(channel, dockParams);
          const brandClasses =
            CONTACT_CHANNELS_CONFIG.iconStyle === 'mono'
              ? 'bg-[#24272d] text-white hover:bg-[#111317]'
              : CONTACT_CHANNELS_CONFIG.iconStyle === 'themed'
                ? 'bg-forest text-white hover:bg-forest-deep'
                : channel === 'whatsapp'
                  ? 'bg-[#25D366] text-white hover:bg-[#1ebe5d]'
                  : 'bg-[#229ED9] text-white hover:bg-[#1b86ba]';

          return (
            <a
              key={channel}
              href={href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={aria}
              title={aria}
              tabIndex={shouldHide ? -1 : undefined}
              onClick={() => handleChannelClick(channel)}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full shadow-[0_6px_18px_rgba(25,25,25,0.18)] transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest md:h-12 md:w-12 ${brandClasses}`}
            >
              <ChannelGlyph channel={channel} className="h-5 w-5 md:h-[22px] md:w-[22px]" />
            </a>
          );
        })}

        {/* Reserved slot for Back to top so dock layout never jumps */}
        {dockConfig.backToTop && (
          <div className="h-11 w-11 md:h-12 md:w-12">
            <button
              type="button"
              onClick={handleBackToTop}
              aria-label="Back to top"
              title="Back to top"
              aria-hidden={!showBackToTop || shouldHide || undefined}
              tabIndex={showBackToTop && !shouldHide ? 0 : -1}
              className={`sb-dock-btt inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#d6d6dc] bg-white/95 text-[#191919] shadow-[0_6px_18px_rgba(25,25,25,0.14)] backdrop-blur-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest md:h-12 md:w-12 ${
                showBackToTop
                  ? 'pointer-events-auto visible opacity-100'
                  : 'pointer-events-none invisible opacity-0'
              }`}
            >
              <ArrowUp className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
