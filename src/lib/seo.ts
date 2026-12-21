import { SITE_CONFIG } from '../services/config';

export interface RouteSeoConfig {
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: 'website' | 'product' | 'article';
  ogImage?: string;
  noIndex?: boolean;
}

const ROUTE_SEO_MAP: Record<string, Omit<RouteSeoConfig, 'canonicalPath'>> = {
  '/': {
    title: 'Buy Magic Mushrooms Online UK & Worldwide | Shroom Chocolate & Gummies — Shroom Bros UK',
    description:
      'Shroom Bros UK (#1 magic mushroom shop). Buy dried magic mushrooms, shroom chocolate bars, gummies, microdose capsules & DMT vapes online. Discreet tracked UK, EU, US, Canada & Australia delivery + 5% OFF Crypto.',
  },
  '/shop': {
    title: 'Shop Magic Mushrooms, Shroom Chocolates & Psychedelic Edibles Online | Shroom Bros UK',
    description:
      'Order from 220+ dried magic mushrooms, dark & milk shroom chocolate bars, gummies, and microdosing capsules online. Tracked UK, Europe, US, Canada & Australia shipping + 5% OFF Crypto.',
  },
  '/product-category/shroom-chocolates': {
    title: 'Magic Mushroom Chocolate Bars | Dark & Milk Shroom Chocolate Online — Shroom Bros UK',
    description:
      'Buy artisan magic mushroom chocolate bars and dark chocolate magic mushrooms online. Discreet tracked UK, EU (Germany, Netherlands, Spain), US, Canada & Australia shipping, up to 30% bulk savings & 5% OFF Crypto.',
  },
  '/product-category/shroom-gummies': {
    title: 'Magic Mushroom Gummies & Shroom Edibles Online | Shroom Bros UK',
    description:
      'Buy fruit-infused magic mushroom gummies and shroom edibles online. Air-tight sealed, discreet tracked UK & worldwide delivery, bulk discounts up to 30% & 5% OFF Crypto.',
  },
  '/product-category/magic-mushrooms': {
    title: 'Buy Dried Magic Mushrooms Online | Penis Envy, Blue Meanies & Golden Teachers — Shroom Bros UK',
    description:
      'Order dried psilocybin magic mushrooms online including Penis Envy, Blue Meanies, Makilla Gorilla, Albino MVP & Golden Teachers. Tracked UK, EU & international shipping + 5% OFF Crypto.',
  },
  '/product-category/shroom-capsules': {
    title: 'Buy Microdosing Shroom Capsules & Wavy Capsules Online | Shroom Bros UK',
    description:
      'Shop precision-dosed microdosing mushrooms and wavy capsules online. Fast discreet UK & worldwide delivery, bulk discounts up to 30% & 5% OFF Crypto.',
  },
  '/product-category/dmt-vape': {
    title: 'Buy DMT Vape Pens & Cartridges Online | UK & Worldwide — Shroom Bros UK',
    description:
      'Buy DMT vape pens, batteries, and cartridges online at Shroom Bros UK. Discreet tracked UK, European & Worldwide shipping (US, Canada, Australia) with automatic 5% OFF Crypto.',
  },
  '/product-category/merch': {
    title: 'Official Shroom Bros UK Merch & Shroom Shop Apparel',
    description:
      "Shop official Shroom Bros UK hoodies, tees, and apparel from the UK's #1 shroom shop.",
  },
  '/wholesale': {
    title: 'Wholesale & Bulk Magic Mushroom Orders UK (Save Up to 30%) | Shroom Bros UK',
    description:
      'Public wholesale & bulk ordering at Shroom Bros UK. Mix & match 6+ units to save 10%–30% automatically, download or email a PDF proforma invoice, plus 5% OFF Crypto and Free UK delivery over £500.',
  },
  '/deals': {
    title: 'Winter & Seasonal Deals: Save Up to £35 | Shroom Bros UK',
    description:
      'Current seasonal offers at Shroom Bros UK: automatic Spend & Save discounts, 5% OFF Crypto payments, and Free Tracked UK Shipping on orders over £500.',
  },
  '/how-to-pay-with-crypto': {
    title: 'How to Buy & Pay with Crypto (Save 5% Automatically) | Shroom Bros UK',
    description:
      'Step-by-step guide to paying with Bitcoin, Ethereum, Litecoin, or Monero via MoonPay, buy.bitcoin.com, or Coinbase to unlock an automatic 5% discount at Shroom Bros UK.',
  },
  '/about': {
    title: 'About Us — We Are Shroom Bros United Kingdom | Shroom Bros UK',
    description:
      'Learn about Shroom Bros UK (#DABRO): air-tight sanitized packaging, 1.5k+ customer reviews, and fast discreet nationwide UK delivery.',
  },
  '/blog-news': {
    title: 'Blog & News — Magic Mushroom Guides & UK Updates | Shroom Bros UK',
    description:
      'Read in-depth magic mushroom guides, strain profiles, lemon-tek methods, and UK news from the Shroom Bros UK editorial team.',
  },
  '/contact-us': {
    title: 'Contact Us — Customer Support | Shroom Bros UK',
    description:
      'Contact Shroom Bros UK customer support at support@shroombros.uk or via WhatsApp (Mon–Sat, 9am–5pm UK) for order, tracking, and wholesale enquiries.',
  },
  '/track-your-order': {
    title: 'Track Your Order — Live UK Dispatch Tracking | Shroom Bros UK',
    description:
      'Check your live Shroom Bros UK order status and courier tracking number using your SB-UK order reference and billing email.',
  },
  '/payment-policy': {
    title: 'Payment Policy — UK Bank Transfer & 5% OFF Crypto | Shroom Bros UK',
    description:
      'Accepted payment methods at Shroom Bros UK: UK Bank Transfer (Faster Payments) and Cryptocurrency (BTC, ETH, LTC, Monero) with automatic 5% discount.',
  },
  '/shipping-policy': {
    title: 'Shipping Policy — UK, Europe (DE/NL/ES) & Worldwide (US/CA/AU) | Shroom Bros UK',
    description:
      'Discreet tracked UK shipping (£9.99, Free over £500), European shipping to Germany, Netherlands, Spain & EU (£19.99), and International shipping to US, Canada & Australia (£29.99).',
  },
  '/returns-and-refund': {
    title: 'Returns & Refund Policy | Shroom Bros UK',
    description:
      'Read Shroom Bros UK 7-day defective/damaged item reporting policy, replacement coverage, store credit terms, and refund settlement methods.',
  },
  '/faq': {
    title: 'Frequently Asked Questions | Shroom Bros UK',
    description:
      'Answers on £100 minimum order, 5% Crypto discount, UK/EU/International shipping rates, discreet packaging, and live order tracking at Shroom Bros UK.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy — UK GDPR | Shroom Bros UK',
    description:
      'How Shroom Bros UK protects customer privacy, processes orders securely, and complies with UK GDPR and the Data Protection Act 2018.',
  },
  '/terms-and-conditions': {
    title: 'Terms and Conditions | Shroom Bros UK',
    description:
      'Terms of use, GBP pricing, £100 minimum order, payment methods, shipping zones, and policies governing shroombros.uk.',
  },
  '/official-website': {
    title: 'Official Website Verification | Shroom Bros UK',
    description:
      'Verify the official Shroom Bros UK domain (shroombros.uk), official email (support@shroombros.uk), and verified WhatsApp channel.',
  },
  '/checkout': {
    title: 'Checkout | Shroom Bros UK',
    description: 'Complete your Shroom Bros UK order securely.',
    noIndex: true,
  },
};

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function applyRouteSeo(config: RouteSeoConfig): void {
  if (typeof document === 'undefined') return;
  const cleanPath = config.canonicalPath.startsWith('/')
    ? config.canonicalPath
    : `/${config.canonicalPath}`;
  const canonicalUrl = `${SITE_CONFIG.domain}${cleanPath === '/' ? '/' : cleanPath}`;
  const rawOgImage = config.ogImage || `${SITE_CONFIG.domain}/og-image.png`;
  const ogImage = rawOgImage.startsWith('/') ? `${SITE_CONFIG.domain}${rawOgImage}` : rawOgImage;

  document.title = config.title;
  upsertMeta('name', 'description', config.description);
  upsertMeta('name', 'robots', config.noIndex ? 'noindex, nofollow' : 'index, follow');
  upsertCanonical(canonicalUrl);

  upsertMeta('property', 'og:title', config.title);
  upsertMeta('property', 'og:description', config.description);
  upsertMeta('property', 'og:type', config.ogType ?? 'website');
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);

  upsertMeta('name', 'twitter:title', config.title);
  upsertMeta('name', 'twitter:description', config.description);
  upsertMeta('name', 'twitter:image', ogImage);
}

export function applyDefaultSeoForPath(pathname: string): void {
  if (pathname.startsWith('/admin')) {
    applyRouteSeo({
      title: 'Admin Workspace | Shroom Bros UK',
      description: 'Administrative workspace for Shroom Bros UK.',
      canonicalPath: pathname,
      noIndex: true,
    });
    return;
  }

  // Alias normalization to canonical paths
  const aliasMap: Record<string, string> = {
    '/about-us': '/about',
    '/contact': '/contact-us',
    '/blog': '/blog-news',
    '/magic-mushroom-blog': '/blog-news',
    '/privacy': '/privacy-policy',
    '/terms': '/terms-and-conditions',
    '/delivery-returns': '/shipping-policy',
    '/payment-refund-policy': '/returns-and-refund',
    '/tracking-order': '/track-your-order',
    '/parcel-panel': '/track-your-order',
    '/how-to-pay-with-moonpay': '/how-to-pay-with-crypto',
    '/buy-crypto': '/how-to-pay-with-crypto',
    '/bulk-orders': '/wholesale',
    '/winter-sale': '/deals',
  };

  const canonicalPath = aliasMap[pathname] ?? pathname;
  const entry = ROUTE_SEO_MAP[canonicalPath];
  if (entry) {
    applyRouteSeo({ ...entry, canonicalPath });
  }
}

export function setDynamicJsonLd(id: string, schema: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  const existing = document.head.querySelector<HTMLScriptElement>(`script[data-sb-ld="${id}"]`);
  if (!schema) {
    existing?.remove();
    return;
  }
  const el = existing ?? document.createElement('script');
  el.type = 'application/ld+json';
  el.dataset.sbLd = id;
  el.textContent = JSON.stringify(schema);
  if (!existing) {
    document.head.appendChild(el);
  }
}

export interface FaqSchemaItem {
  question: string;
  answer: string;
}

const faqBuckets: Record<'quick-answer' | 'faq-list', FaqSchemaItem[]> = {
  'quick-answer': [],
  'faq-list': [],
};

/**
 * Guarantees strictly ONE FAQPage JSON-LD block per page, always placing
 * the Quick Answer first followed by any page-level FAQ items (deduplicated).
 */
export function setMergedFaqEntries(
  bucket: 'quick-answer' | 'faq-list',
  items: FaqSchemaItem[]
): void {
  faqBuckets[bucket] = items;
  const seen = new Set<string>();
  const combined: FaqSchemaItem[] = [];
  for (const list of [faqBuckets['quick-answer'], faqBuckets['faq-list']]) {
    for (const item of list) {
      const key = item.question.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }
  }
  if (combined.length === 0) {
    setDynamicJsonLd('faq', null);
    return;
  }
  setDynamicJsonLd('faq', {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: combined.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  });
}
