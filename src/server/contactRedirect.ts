import crypto from 'crypto';
import type { Request, Response } from 'express';
import {
  CONTACT_CHANNELS_CONFIG,
  type ContactChannel,
} from '../shared/contactChannels.ts';
import { formatGbp, getProductPriceDisplay } from '../shared/compliance.ts';
import type { ProductVariant, PublicProduct } from '../shared/types.ts';
import { getLineTotalGbp } from '../shared/wholesale.ts';
import {
  getPublishedProductBySlug,
  listPublishedProducts,
} from './repositories/catalogueRepository.ts';

const BRAND_NAME = 'Shroom Bros UK';
const CANONICAL_DOMAIN = 'https://shroombros.uk';
const MAX_ENCODED_MESSAGE_LENGTH = 950;
const ORDER_TOKEN_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours

/** In-memory aggregate click counter (no PII, no phone numbers or usernames stored). */
const aggregateClicks = new Map<string, number>();

function stripQuotes(raw: string | undefined): string {
  const trimmed = raw?.trim() ?? '';
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getNormalizedWhatsAppNumber(): string | null {
  const raw = stripQuotes(process.env.WHATSAPP_NUMBER);
  if (!raw) return null;
  const digits = raw.replace(/[\s\-()+]/g, '');
  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    return null;
  }
  return digits;
}

function getNormalizedTelegramUsername(): string | null {
  const raw = stripQuotes(process.env.TELEGRAM_USERNAME)
    .replace(/^https?:\/\/(www\.)?t\.me\//i, '')
    .replace(/^@/, '')
    .replace(/\/.*$/, '')
    .trim();
  if (!raw) return null;
  if (!/^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(raw)) {
    return null;
  }
  return raw;
}

function getOrderTokenSecret(): string {
  return (
    stripQuotes(process.env.BETTER_AUTH_SECRET) ||
    stripQuotes(process.env.CONTACT_TOKEN_SECRET) ||
    'sb-uk-contact-order-token-dev-secret'
  );
}

/**
 * Signs an order reference into a short-lived HMAC token so order numbers are never
 * trusted from plain query parameters.
 */
export function createSignedOrderContactToken(orderReference: string): string {
  const cleanRef = orderReference.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32);
  const payload = Buffer.from(
    JSON.stringify({
      o: cleanRef,
      exp: Date.now() + ORDER_TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getOrderTokenSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySignedOrderContactToken(token: string | undefined): string | null {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, providedSig] = parts;
  if (!payload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getOrderTokenSecret())
    .update(payload)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      o?: unknown;
      exp?: unknown;
    };
    if (
      typeof decoded.o !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    const cleanRef = decoded.o.replace(/[^A-Z0-9-]/g, '').slice(0, 32);
    return cleanRef || null;
  } catch {
    return null;
  }
}

function sanitizeQueryString(val: unknown, maxLen = 120): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t\x00-\x1F\x7F]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeRelativePagePath(raw: string): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  // Strip protocol-like or unexpected characters; allow only URL-safe path segments
  const clean = raw.split('?')[0]?.split('#')[0]?.replace(/[^a-zA-Z0-9/_-]/g, '') ?? '/';
  return clean.startsWith('/') ? clean.slice(0, 120) : '/';
}

function sanitizeTitle(raw: string): string {
  // Remove any URLs or angle brackets from user-supplied title
  return raw
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 80);
}

function withUtm(url: string, channel: ContactChannel, campaign: string): string {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}utm_source=${channel}&utm_medium=chat&utm_campaign=${campaign}`;
}

function truncateMessageForUrl(message: string): string {
  if (encodeURIComponent(message).length <= MAX_ENCODED_MESSAGE_LENGTH) {
    return message;
  }
  const lines = message.split('\n');
  let acc = '';
  for (const line of lines) {
    const candidate = acc ? `${acc}\n${line}` : line;
    if (encodeURIComponent(candidate).length > MAX_ENCODED_MESSAGE_LENGTH - 24) {
      break;
    }
    acc = candidate;
  }
  return acc || message.slice(0, 280);
}

async function resolveProductBySlugOrId(identifier: string): Promise<PublicProduct | null> {
  if (!identifier) return null;
  const bySlug = await getPublishedProductBySlug(identifier);
  if (bySlug.product) return bySlug.product;

  // Fallback search by ID or SKU in published catalogue
  const catalogue = await listPublishedProducts({ limit: 500 });
  const lower = identifier.toLowerCase();
  return (
    catalogue.products.find(
      (p) =>
        p.id.toLowerCase() === lower ||
        p.slug.toLowerCase() === lower ||
        p.sku.toLowerCase() === lower
    ) ?? null
  );
}

function resolveVariant(product: PublicProduct, variantParam: string): ProductVariant | null {
  if (!variantParam) return product.variants[0] ?? null;
  const lower = variantParam.toLowerCase();
  return (
    product.variants.find(
      (v) =>
        v.id.toLowerCase() === lower ||
        v.sku.toLowerCase() === lower ||
        v.label.toLowerCase() === lower
    ) ??
    product.variants[0] ??
    null
  );
}

async function resolveCartOrWholesaleItems(
  itemsParam: string
): Promise<Array<{ product: PublicProduct; variant: ProductVariant | null; quantity: number }>> {
  if (!itemsParam) return [];
  const pairs = itemsParam
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, 10);
  if (pairs.length === 0) return [];

  const catalogue = await listPublishedProducts({ limit: 500 });
  const resolved: Array<{
    product: PublicProduct;
    variant: ProductVariant | null;
    quantity: number;
  }> = [];

  for (const pair of pairs) {
    const [rawId, rawQty] = pair.split(':');
    const id = (rawId ?? '').trim().toLowerCase();
    const qty = Math.min(999, Math.max(1, Number.parseInt(rawQty ?? '1', 10) || 1));
    if (!id) continue;

    let matchedProduct: PublicProduct | null = null;
    let matchedVariant: ProductVariant | null = null;

    for (const p of catalogue.products) {
      const vMatch = p.variants.find(
        (v) => v.sku.toLowerCase() === id || v.id.toLowerCase() === id
      );
      if (vMatch) {
        matchedProduct = p;
        matchedVariant = vMatch;
        break;
      }
      if (p.slug.toLowerCase() === id || p.sku.toLowerCase() === id || p.id.toLowerCase() === id) {
        matchedProduct = p;
        matchedVariant = p.variants[0] ?? null;
        break;
      }
    }

    if (matchedProduct) {
      resolved.push({ product: matchedProduct, variant: matchedVariant, quantity: qty });
    }
  }
  return resolved;
}

function buildProductMessage(
  product: PublicProduct,
  variant: ProductVariant | null,
  quantity: number,
  channel: ContactChannel
): string {
  const templates = CONTACT_CHANNELS_CONFIG.messageTemplates.product;
  const greeting = templates.greeting.replace('{Brand}', BRAND_NAME);
  const lines: string[] = [greeting, product.name];

  if (variant && variant.label && product.variants.length > 1) {
    lines.push(`Variant: ${variant.label}`);
  } else if (variant && variant.label && variant.label.toLowerCase() !== 'default') {
    lines.push(`Variant: ${variant.label}`);
  }

  if (quantity > 1) {
    lines.push(`Quantity: ${quantity}`);
  }

  if (CONTACT_CHANNELS_CONFIG.showPriceInMessage) {
    const variantPrice = variant?.salePriceGbp ?? variant?.priceGbp ?? null;
    if (variantPrice !== null && variantPrice > 0) {
      const calc = getLineTotalGbp(
        variant?.priceGbp ?? variantPrice,
        variant?.salePriceGbp ?? null,
        quantity
      );
      lines.push(
        quantity > 1
          ? `Price: ${formatGbp(calc.lineTotalGbp)} (${formatGbp(calc.unitPriceGbp)} each)`
          : `Price: ${formatGbp(variantPrice)}`
      );
    } else {
      const display = getProductPriceDisplay(product);
      if (display.label) {
        lines.push(`Price: ${display.label}`);
      }
    }
  }

  const sku = variant?.sku || product.sku;
  if (sku) {
    lines.push(`SKU: ${sku}`);
  }

  const canonicalProductUrl = `${CANONICAL_DOMAIN}/shop/${product.slug}`;
  lines.push(withUtm(canonicalProductUrl, channel, 'product_enquiry'));
  lines.push(templates.closing || 'Is it available?');
  return lines.join('\n');
}

function buildGeneralMessage(
  channel: ContactChannel,
  pagePath: string,
  pageTitle: string
): string {
  const greeting = CONTACT_CHANNELS_CONFIG.messageTemplates.general.greeting.replace(
    '{Brand}',
    BRAND_NAME
  );
  const lines = [greeting];
  if (pageTitle) {
    lines.push(pageTitle);
  }
  const canonicalUrl = `${CANONICAL_DOMAIN}${pagePath === '/' ? '' : pagePath}`;
  lines.push(withUtm(canonicalUrl, channel, 'general_enquiry'));
  return lines.join('\n');
}

export function getContactRedirectStats(): Record<string, number> {
  return Object.fromEntries(aggregateClicks.entries());
}

/**
 * Express handler for `/contact/:channel` and `/api/contact/:channel`.
 * Strictly validates inputs, builds messages from server-side catalogue data,
 * never acts as an open redirect, and returns 302 to wa.me or t.me.
 */
export async function handleContactChannelRedirect(
  req: Request,
  res: Response
): Promise<void> {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (!CONTACT_CHANNELS_CONFIG.enabled) {
    res.status(404).type('text/plain').send('Contact channel is currently disabled.');
    return;
  }

  const rawChannel = String(req.params.channel ?? '').toLowerCase();
  if (rawChannel !== 'whatsapp' && rawChannel !== 'telegram') {
    res.status(404).type('text/plain').send('Unknown contact channel.');
    return;
  }
  const channel: ContactChannel = rawChannel;

  if (!CONTACT_CHANNELS_CONFIG[channel]?.enabled) {
    res.status(404).type('text/plain').send('Requested contact channel is disabled.');
    return;
  }

  const waNumber = channel === 'whatsapp' ? getNormalizedWhatsAppNumber() : null;
  const tgUsername = channel === 'telegram' ? getNormalizedTelegramUsername() : null;

  if ((channel === 'whatsapp' && !waNumber) || (channel === 'telegram' && !tgUsername)) {
    res
      .status(503)
      .type('text/plain')
      .send('Contact channel is not configured on the server.');
    return;
  }

  // Record aggregate count (never stores destination or PII)
  const loc = sanitizeQueryString(req.query.loc, 32) || 'unknown';
  const statKey = `${channel}:${loc}`;
  aggregateClicks.set(statKey, (aggregateClicks.get(statKey) ?? 0) + 1);

  const pParam = sanitizeQueryString(req.query.p, 120);
  const vParam = sanitizeQueryString(req.query.v, 80);
  const qRaw = Number.parseInt(sanitizeQueryString(req.query.q, 8), 10);
  const qParam = Number.isFinite(qRaw) ? Math.min(999, Math.max(1, qRaw)) : 1;
  const ctxParam = sanitizeQueryString(req.query.ctx, 24).toLowerCase();
  const itemsParam = sanitizeQueryString(req.query.items, 600);
  const invParam = sanitizeQueryString(req.query.inv, 32)
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
  const catParam = sanitizeQueryString(req.query.cat, 60);
  const orderToken = sanitizeQueryString(req.query.ot, 240);
  const pagePath = sanitizeRelativePagePath(sanitizeQueryString(req.query.page, 140));
  const pageTitle = sanitizeTitle(sanitizeQueryString(req.query.title, 80));

  let message = '';

  try {
    if (pParam) {
      const product = await resolveProductBySlugOrId(pParam);
      if (product) {
        const variant = resolveVariant(product, vParam);
        message = buildProductMessage(product, variant, qParam, channel);
      }
    }

    if (!message && ctxParam === 'order') {
      const verifiedOrderRef = verifySignedOrderContactToken(orderToken);
      if (verifiedOrderRef) {
        message = CONTACT_CHANNELS_CONFIG.messageTemplates.order.greeting
          .replace('{Brand}', BRAND_NAME)
          .replace('{orderNumber}', verifiedOrderRef);
      } else {
        message = `Hello ${BRAND_NAME}, I have a question about my order on ${withUtm(
          `${CANONICAL_DOMAIN}/track-your-order`,
          channel,
          'order_help'
        )}.`;
      }
    }

    if (!message && ctxParam === 'cart') {
      const resolvedItems = await resolveCartOrWholesaleItems(itemsParam);
      if (resolvedItems.length > 0) {
        const greeting = CONTACT_CHANNELS_CONFIG.messageTemplates.cart.greeting.replace(
          '{Brand}',
          BRAND_NAME
        );
        let total = 0;
        const lines: string[] = [greeting];
        for (const entry of resolvedItems.slice(0, 10)) {
          const base =
            entry.variant?.priceGbp ??
            entry.variant?.salePriceGbp ??
            entry.product.priceGbp ??
            entry.product.salePriceGbp ??
            0;
          const sale = entry.variant?.salePriceGbp ?? entry.product.salePriceGbp ?? null;
          const calc = getLineTotalGbp(base, sale, entry.quantity);
          total += calc.lineTotalGbp;
          const label =
            entry.variant?.label && entry.product.variants.length > 1
              ? `${entry.product.name} (${entry.variant.label})`
              : entry.product.name;
          lines.push(`- ${label} x ${entry.quantity}`);
        }
        if (CONTACT_CHANNELS_CONFIG.showPriceInMessage && total > 0) {
          lines.push(`Cart total: ${formatGbp(Math.round(total * 100) / 100)}`);
        }
        lines.push(withUtm(`${CANONICAL_DOMAIN}/shop`, channel, 'cart_help'));
        message = lines.join('\n');
      } else {
        message = `Hello ${BRAND_NAME}, I need help with my shopping bag on ${withUtm(
          `${CANONICAL_DOMAIN}/shop`,
          channel,
          'cart_help'
        )}.`;
      }
    }

    if (!message && ctxParam === 'wholesale') {
      const greeting = CONTACT_CHANNELS_CONFIG.messageTemplates.wholesale.greeting.replace(
        '{Brand}',
        BRAND_NAME
      );
      const resolvedItems = await resolveCartOrWholesaleItems(itemsParam);
      const lines: string[] = [greeting];
      if (invParam && /^[A-Z0-9-]{4,32}$/.test(invParam)) {
        lines.push(`Pro-forma Invoice: ${invParam}`);
      }
      if (resolvedItems.length > 0) {
        let total = 0;
        for (const entry of resolvedItems.slice(0, 10)) {
          const base =
            entry.variant?.priceGbp ??
            entry.variant?.salePriceGbp ??
            entry.product.priceGbp ??
            entry.product.salePriceGbp ??
            0;
          const sale = entry.variant?.salePriceGbp ?? entry.product.salePriceGbp ?? null;
          const calc = getLineTotalGbp(base, sale, entry.quantity);
          total += calc.lineTotalGbp;
          lines.push(`- ${entry.product.name} x ${entry.quantity}`);
        }
        if (CONTACT_CHANNELS_CONFIG.showPriceInMessage && total > 0) {
          lines.push(`Estimated bulk total: ${formatGbp(Math.round(total * 100) / 100)}`);
        }
      } else if (catParam) {
        lines.push(`Category: ${catParam}`);
      }
      lines.push(withUtm(`${CANONICAL_DOMAIN}/wholesale`, channel, 'wholesale_enquiry'));
      message = lines.join('\n');
    }

    if (!message && ctxParam === 'crypto') {
      message = `Hello ${BRAND_NAME}, I need help with a cryptocurrency payment or sharing my payment confirmation.\n${withUtm(
        `${CANONICAL_DOMAIN}/how-to-pay-with-crypto`,
        channel,
        'crypto_help'
      )}`;
    }

    if (!message && ctxParam === 'returns') {
      message = `Hello ${BRAND_NAME}, I have a question about returns or refunds.\n${withUtm(
        `${CANONICAL_DOMAIN}/returns-and-refund`,
        channel,
        'returns_help'
      )}`;
    }

    if (!message) {
      message = buildGeneralMessage(channel, pagePath, pageTitle);
    }
  } catch (err) {
    console.error('[Shroom Bros UK] Contact redirect fallback:', err);
    message = buildGeneralMessage(channel, '/', '');
  }

  const finalMessage = truncateMessageForUrl(message);
  const encodedText = encodeURIComponent(finalMessage);

  // Strict destination allowlist: only wa.me or t.me with server-configured credentials
  const destination =
    channel === 'whatsapp'
      ? `https://wa.me/${waNumber}?text=${encodedText}`
      : `https://t.me/${tgUsername}?text=${encodedText}`;

  res.redirect(302, destination);
}
