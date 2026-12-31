import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export interface ActiveProductContactContext {
  slug: string;
  name: string;
  category?: string;
  variantId?: string;
  variantLabel?: string;
  quantity: number;
}

export interface ActiveWholesaleContactContext {
  itemsParam?: string;
  invoiceNumber?: string;
  category?: string;
}

export interface ActiveOrderContactContext {
  orderToken?: string;
}

interface ContactContextValue {
  productContext: ActiveProductContactContext | null;
  setProductContext: (ctx: ActiveProductContactContext | null) => void;
  wholesaleContext: ActiveWholesaleContactContext | null;
  setWholesaleContext: (ctx: ActiveWholesaleContactContext | null) => void;
  orderContext: ActiveOrderContactContext | null;
  setOrderContext: (ctx: ActiveOrderContactContext | null) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

const ContactContext = createContext<ContactContextValue | null>(null);

/**
 * Single inline SVG sprite for official WhatsApp and Telegram glyphs,
 * rendered once per page and referenced via <use href="#icon-..." />.
 */
function ContactIconsSprite() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
    >
      <defs>
        <symbol id="icon-whatsapp" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M12.031 2C6.508 2 2.016 6.492 2.016 12.015c0 1.765.461 3.488 1.337 5.004L2 22l5.125-1.344a9.97 9.97 0 0 0 4.906 1.281h.004c5.522 0 10.015-4.492 10.015-10.015C22.05 6.492 17.554 2 12.031 2zm5.844 14.129c-.246.695-1.445 1.328-2.008 1.41-.52.078-1.195.109-1.93-.121-.445-.145-1.02-.336-1.758-.652-3.094-1.336-5.113-4.453-5.266-4.656-.152-.203-1.258-1.672-1.258-3.191s.797-2.266 1.078-2.574c.281-.309.613-.387.816-.387.203 0 .406.004.586.012.188.008.441-.07.691.527.254.613.867 2.117.941 2.27.078.152.129.332.027.535-.102.203-.152.332-.305.508-.152.18-.32.398-.457.535-.152.152-.312.316-.133.625.18.309.793 1.309 1.703 2.121 1.172 1.043 2.16 1.367 2.469 1.52.309.152.488.129.668-.078.18-.203.766-.895.973-1.203.203-.309.406-.258.688-.152.281.102 1.789.844 2.094.996.309.152.512.23.586.355.078.129.078.742-.168 1.438z"
          />
        </symbol>
        <symbol id="icon-telegram" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M20.665 3.717 2.935 10.554c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z"
          />
        </symbol>
      </defs>
    </svg>
  );
}

export function ContactProvider({ children }: { children: React.ReactNode }) {
  const [productContext, setProductContextState] = useState<ActiveProductContactContext | null>(
    null
  );
  const [wholesaleContext, setWholesaleContextState] =
    useState<ActiveWholesaleContactContext | null>(null);
  const [orderContext, setOrderContextState] = useState<ActiveOrderContactContext | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const setProductContext = useCallback((ctx: ActiveProductContactContext | null) => {
    setProductContextState(ctx);
  }, []);

  const setWholesaleContext = useCallback((ctx: ActiveWholesaleContactContext | null) => {
    setWholesaleContextState(ctx);
  }, []);

  const setOrderContext = useCallback((ctx: ActiveOrderContactContext | null) => {
    setOrderContextState(ctx);
  }, []);

  const value = useMemo<ContactContextValue>(
    () => ({
      productContext,
      setProductContext,
      wholesaleContext,
      setWholesaleContext,
      orderContext,
      setOrderContext,
      mobileMenuOpen,
      setMobileMenuOpen,
    }),
    [
      productContext,
      setProductContext,
      wholesaleContext,
      setWholesaleContext,
      orderContext,
      setOrderContext,
      mobileMenuOpen,
    ]
  );

  return (
    <ContactContext.Provider value={value}>
      <ContactIconsSprite />
      {children}
    </ContactContext.Provider>
  );
}

export function useContactContext(): ContactContextValue {
  const ctx = useContext(ContactContext);
  if (!ctx) {
    throw new Error('useContactContext must be used inside ContactProvider');
  }
  return ctx;
}
