import rawConfig from '../../contact-channels.config.json';

export type ContactChannel = 'whatsapp' | 'telegram';

export type ContactLocation =
  | 'product_page'
  | 'shop_card'
  | 'dock'
  | 'cart'
  | 'contact_page'
  | 'wholesale'
  | 'order'
  | 'footer'
  | 'crypto'
  | '404'
  | 'search_empty'
  | 'policy'
  | 'blog'
  | 'email';

export type ContactContextType =
  | 'product'
  | 'cart'
  | 'wholesale'
  | 'order'
  | 'crypto'
  | 'returns'
  | 'general'
  | 'email';

export interface ContactChannelsConfig {
  enabled: boolean;
  linkMode: 'server' | 'direct';
  whatsapp: { enabled: boolean };
  telegram: { enabled: boolean };
  dock: {
    side: 'left' | 'right';
    backToTop: boolean;
    showAfterScrollPx: number;
  };
  iconStyle: 'brand' | 'mono' | 'themed';
  showPriceInMessage: boolean;
  messageTemplates: {
    product: { greeting: string; closing: string };
    cart: { greeting: string };
    wholesale: { greeting: string };
    order: { greeting: string };
    general: { greeting: string };
  };
  excludePages: string[];
  telegramClipboardFallback: boolean;
}

export const CONTACT_CHANNELS_CONFIG: ContactChannelsConfig =
  rawConfig as ContactChannelsConfig;

export interface ContactLinkParams {
  /** Product slug or ID */
  p?: string;
  /** Variant ID or SKU */
  v?: string;
  /** Quantity (only included when > 1) */
  q?: number;
  /** Context type */
  ctx?: ContactContextType;
  /** Compact cart/wholesale items list: "skuOrSlug:qty,..." (max 10) */
  items?: string;
  /** Wholesale invoice reference */
  inv?: string;
  /** Category label for wholesale enquiry */
  cat?: string;
  /** Server-signed expiring order token */
  ot?: string;
  /** Safe relative page path starting with "/" */
  page?: string;
  /** Short page title */
  title?: string;
  /** Analytics location tag */
  loc?: ContactLocation;
}

export function isChannelEnabled(channel: ContactChannel): boolean {
  if (!CONTACT_CHANNELS_CONFIG.enabled) return false;
  return Boolean(CONTACT_CHANNELS_CONFIG[channel]?.enabled);
}

export function getEnabledChannels(): ContactChannel[] {
  const channels: ContactChannel[] = [];
  if (isChannelEnabled('whatsapp')) channels.push('whatsapp');
  if (isChannelEnabled('telegram')) channels.push('telegram');
  return channels;
}

export function isContactPageExcluded(pathname: string): boolean {
  if (!CONTACT_CHANNELS_CONFIG.enabled) return true;
  const normalized = pathname || '/';
  return CONTACT_CHANNELS_CONFIG.excludePages.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

/**
 * Builds a server-side redirect URL (/contact/whatsapp or /contact/telegram).
 * Never contains or exposes any phone number or Telegram username.
 */
export function buildContactHref(
  channel: ContactChannel,
  params: ContactLinkParams = {}
): string {
  const search = new URLSearchParams();
  if (params.p) search.set('p', params.p);
  if (params.v) search.set('v', params.v);
  if (typeof params.q === 'number' && Number.isFinite(params.q) && params.q > 1) {
    search.set('q', String(Math.min(999, Math.floor(params.q))));
  }
  if (params.ctx) search.set('ctx', params.ctx);
  if (params.items) search.set('items', params.items);
  if (params.inv) search.set('inv', params.inv);
  if (params.cat) search.set('cat', params.cat);
  if (params.ot) search.set('ot', params.ot);
  if (params.page && params.page.startsWith('/')) {
    search.set('page', params.page.slice(0, 140));
  }
  if (params.title) {
    search.set('title', params.title.slice(0, 80));
  }
  if (params.loc) {
    search.set('loc', params.loc);
  }
  const qs = search.toString();
  return qs ? `/contact/${channel}?${qs}` : `/contact/${channel}`;
}

export function serializeCartItemsParam(
  items: Array<{ sku?: string; slug?: string; quantity: number }>
): string {
  return items
    .slice(0, 10)
    .map((item) => {
      const id = (item.sku || item.slug || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
      const qty = Math.min(999, Math.max(1, Math.floor(item.quantity)));
      return id ? `${id}:${qty}` : '';
    })
    .filter(Boolean)
    .join(',');
}

/**
 * Privacy-safe analytics event (never records destination number, username, or customer PII).
 */
export function trackContactClick(
  channel: ContactChannel,
  location: ContactLocation,
  meta?: { productId?: string; category?: string; pageType?: string }
): void {
  if (typeof window === 'undefined') return;
  try {
    const w = window as Window & {
      gtag?: (...args: unknown[]) => void;
      dataLayer?: Array<Record<string, unknown>>;
    };
    const payload = {
      event: 'contact_click',
      channel,
      location,
      product_id: meta?.productId ?? undefined,
      category: meta?.category ?? undefined,
      page_type: meta?.pageType ?? undefined,
    };
    if (typeof w.gtag === 'function') {
      w.gtag('event', 'contact_click', payload);
    } else if (Array.isArray(w.dataLayer)) {
      w.dataLayer.push(payload);
    }
  } catch {
    // Ignore analytics errors
  }
}
