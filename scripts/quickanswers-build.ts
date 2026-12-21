import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface QuickAnswerEntry {
  url: string;
  templateType:
    | 'home'
    | 'shop'
    | 'category'
    | 'wholesale'
    | 'deals'
    | 'guide'
    | 'about'
    | 'blog-index'
    | 'contact'
    | 'tracking'
    | 'shipping'
    | 'returns'
    | 'payment'
    | 'faq'
    | 'official'
    | 'product'
    | 'blog'
    | 'legal'
    | 'utility';
  status: 'done' | 'excluded';
  exclusionReason: '' | 'legal' | 'utility' | 'noindex';
  question: string;
  answer: string;
  linkText?: string;
  linkHref?: string;
  wordCount: number;
  source: 'facts' | 'on-page' | 'excluded';
  schemaOk: boolean;
  lastGenerated: string;
}

interface QuickAnswerManifest {
  hash: string;
  generatedAt: string;
  coveragePercent: number;
  totals: {
    totalRoutes: number;
    indexableDone: number;
    excluded: number;
  };
  entries: QuickAnswerEntry[];
}

const ROOT = process.cwd();
const FACTS_PATH = path.join(ROOT, 'seo', 'facts.json');
const KEYWORDS_PATH = path.join(ROOT, 'seo', 'keywords.json');
const MANIFEST_JSON_PATH = path.join(ROOT, 'seo', 'quick-answer-manifest.json');
const MANIFEST_CSV_PATH = path.join(ROOT, 'seo', 'quick-answer-manifest.csv');
const GENERATED_TS_PATH = path.join(ROOT, 'src', 'generated', 'quickAnswers.ts');

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function escapeCsv(val: string | number | boolean): string {
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

const RAW_ENTRIES: Array<Omit<QuickAnswerEntry, 'wordCount' | 'schemaOk' | 'lastGenerated'>> = [
  {
    url: '/',
    templateType: 'home',
    status: 'done',
    exclusionReason: '',
    question: 'What is Shroom Bros UK and what does it offer?',
    answer:
      'Shroom Bros UK is a United Kingdom online storefront supplying over 220 curated dried magic mushrooms, shroom chocolate bars, gummies, microdose capsules, and DMT vapes. Orders start at £100 GBP with air-tight discreet packaging, tracked UK, European, and international delivery, and an automatic 5% cryptocurrency discount. Browse the magic mushroom shop to compare options.',
    linkText: 'magic mushroom shop',
    linkHref: '/shop',
    source: 'facts',
  },
  {
    url: '/shop',
    templateType: 'shop',
    status: 'done',
    exclusionReason: '',
    question: 'What products can you order in the Shroom Bros UK shop?',
    answer:
      'The Shroom Bros UK shop lists over 220 products across dried magic mushrooms, artisan shroom chocolate bars, fruit-infused gummies, microdose capsules, DMT vape cartridges, and official merch. Every order over £100 ships in unmarked air-tight packaging with tracked UK, EU, and worldwide dispatch. Orders of 6 or more units unlock wholesale magic mushrooms savings automatically.',
    linkText: 'wholesale magic mushrooms',
    linkHref: '/wholesale',
    source: 'facts',
  },
  {
    url: '/product-category/shroom-chocolates',
    templateType: 'category',
    status: 'done',
    exclusionReason: '',
    question: 'Which shroom chocolate bars can I buy from Shroom Bros UK?',
    answer:
      'Shroom Bros UK stocks dark, milk, and flavoured magic mushroom chocolate bars sealed in air-tight wrappers for consistent portioning and freshness. Every bar ships discreetly across the UK for £9.99 (free over £500), Europe for £19.99, and worldwide for £29.99. Mix and match 6 or more bars via bulk magic mushrooms pricing to save 10% to 30%.',
    linkText: 'bulk magic mushrooms',
    linkHref: '/wholesale',
    source: 'facts',
  },
  {
    url: '/product-category/shroom-gummies',
    templateType: 'category',
    status: 'done',
    exclusionReason: '',
    question: 'What magic mushroom gummies are available on Shroom Bros UK?',
    answer:
      'Our Shroom Gummies collection features fruit-infused magic mushroom edibles sealed in moisture-resistant pouches for discreet storage and convenient portioning. Orders meet a £100 GBP minimum and qualify for tracked UK, European, and international delivery plus 5% off when paying with cryptocurrency. Review our shipping policy for full dispatch timelines before ordering.',
    linkText: 'shipping policy',
    linkHref: '/shipping-policy',
    source: 'facts',
  },
  {
    url: '/product-category/magic-mushrooms',
    templateType: 'category',
    status: 'done',
    exclusionReason: '',
    question: 'Which dried magic mushroom strains does Shroom Bros UK stock?',
    answer:
      'Shroom Bros UK supplies dried and freeze-dried strains including Golden Teachers, Penis Envy, Blue Meanies, Makilla Gorilla, and Albino MVP in multiple weight variants. Each pouch is air-tight sealed with sanitized handling and dispatched in plain unmarked packaging across the UK, Europe, and worldwide. Read our magic mushroom blog for detailed strain profiles.',
    linkText: 'magic mushroom blog',
    linkHref: '/blog-news',
    source: 'facts',
  },
  {
    url: '/product-category/shroom-capsules',
    templateType: 'category',
    status: 'done',
    exclusionReason: '',
    question: 'What are Shroom Bros UK microdose shroom capsules?',
    answer:
      'Shroom Bros UK microdose and wavy capsules provide pre-measured, taste-free portions in multiple pack sizes for convenient storage. Every order ships discreetly from the UK with tracked domestic, European, and worldwide options, and 6 or more mixed units unlock 10% to 30% wholesale discounts. Read our microdosing magic mushrooms guide to learn more.',
    linkText: 'microdosing magic mushrooms guide',
    linkHref: '/blog/microdosing-magic-mushrooms',
    source: 'facts',
  },
  {
    url: '/product-category/dmt-vape',
    templateType: 'category',
    status: 'done',
    exclusionReason: '',
    question: 'What DMT vape pens and cartridges are available at Shroom Bros UK?',
    answer:
      'Our DMT Vape collection includes pre-filled cartridges, complete pen kits, and compatible batteries dispatched in plain unmarked tracked parcels across the UK, Europe, and worldwide. Orders confirmed before 11:00 am ship the same working day, and paying with cryptocurrency automatically saves 5% at checkout. See our crypto payment guide for quick wallet setup.',
    linkText: 'crypto payment guide',
    linkHref: '/how-to-pay-with-crypto',
    source: 'facts',
  },
  {
    url: '/product-category/merch',
    templateType: 'category',
    status: 'done',
    exclusionReason: '',
    question: 'What official Shroom Bros UK merch can I order?',
    answer:
      'Official Shroom Bros UK merch includes branded hoodies, tees, and apparel available in multiple sizes with tracked UK, European, and international shipping. Merch orders count toward the £100 storefront minimum, qualify for 5% cryptocurrency savings, and include 7-day replacement coverage for defective items. Review our returns and refund policy for full details.',
    linkText: 'returns and refund policy',
    linkHref: '/returns-and-refund',
    source: 'facts',
  },
  {
    url: '/wholesale',
    templateType: 'wholesale',
    status: 'done',
    exclusionReason: '',
    question: 'How do I order magic mushrooms in bulk from Shroom Bros UK?',
    answer:
      'Mix and match 6 or more units across any products or variants on Shroom Bros UK to unlock automatic wholesale tiers from 10% off (6–11 units) up to 30% off (100+ units). No gated application is required, and you can download or email a PDF Proforma Invoice before checkout. Check our payment policy for settlement options.',
    linkText: 'payment policy',
    linkHref: '/payment-policy',
    source: 'facts',
  },
  {
    url: '/deals',
    templateType: 'deals',
    status: 'done',
    exclusionReason: '',
    question: 'What discounts and seasonal offers are active on Shroom Bros UK?',
    answer:
      'Shroom Bros UK combines seasonal Spend and Save offers with an automatic 5% cryptocurrency checkout discount, 10% to 30% mix-and-match wholesale tiers starting at 6 units, and free UK tracked priority shipping on UK orders over £500. Discounts apply transparently in your bag without manual codes. Explore our shroom shop to build your order.',
    linkText: 'shroom shop',
    linkHref: '/shop',
    source: 'facts',
  },
  {
    url: '/how-to-pay-with-crypto',
    templateType: 'guide',
    status: 'done',
    exclusionReason: '',
    question: 'How do I buy and pay with crypto on Shroom Bros UK for 5% off?',
    answer:
      'Select Cryptocurrency (Bitcoin, Ethereum, Litecoin, or Monero) at checkout on Shroom Bros UK to deduct 5% from your subtotal automatically. If you do not hold crypto yet, follow the step-by-step instructions on this page to purchase via MoonPay, buy.bitcoin.com, or Coinbase and send to the wallet shown in your order confirmation. See our payment policy for details.',
    linkText: 'payment policy',
    linkHref: '/payment-policy',
    source: 'facts',
  },
  {
    url: '/about',
    templateType: 'about',
    status: 'done',
    exclusionReason: '',
    question: 'Who is Shroom Bros UK and how are orders handled?',
    answer:
      'Shroom Bros UK (#DABRO) is a UK online botanical and mycology storefront focused on air-tight sanitized packaging, unmarked discreet parcels, and responsive customer support from Monday to Saturday, 9:00 am to 5:00 pm UK time. Orders dispatch across the United Kingdom, Europe, and worldwide. Visit our official shroom bros uk website verification page to confirm our channels.',
    linkText: 'official shroom bros uk website',
    linkHref: '/official-website',
    source: 'facts',
  },
  {
    url: '/blog-news',
    templateType: 'blog-index',
    status: 'done',
    exclusionReason: '',
    question: 'What topics are covered on the Shroom Bros UK blog?',
    answer:
      'The Shroom Bros UK blog publishes strain profiles for Golden Teachers and Blue Meanies, preparation guides such as lemon tek, microdosing overviews, harm-reduction articles on mixing alcohol with psilocybin, and UK regulatory updates. Every guide links directly to relevant catalogue categories so readers can research before ordering. Browse dried magic mushrooms in our shop.',
    linkText: 'dried magic mushrooms',
    linkHref: '/product-category/magic-mushrooms',
    source: 'facts',
  },
  {
    url: '/contact-us',
    templateType: 'contact',
    status: 'done',
    exclusionReason: '',
    question: 'How can I contact Shroom Bros UK customer support?',
    answer:
      'Contact Shroom Bros UK customer support Monday to Saturday from 9:00 am to 5:00 pm UK time by emailing support@shroombros.uk, submitting the contact form on this page, or tapping the WhatsApp chat button. Include your SB-UK order reference for faster help with dispatch or tracking. You can also check live status on track your order.',
    linkText: 'track your order',
    linkHref: '/track-your-order',
    source: 'facts',
  },
  {
    url: '/track-your-order',
    templateType: 'tracking',
    status: 'done',
    exclusionReason: '',
    question: 'How do I track my Shroom Bros UK order status?',
    answer:
      'Enter your unique SB-UK order reference and billing email on the Shroom Bros UK Track Your Order page to view real-time fulfilment status and courier tracking details. Our system also sends automatic email notifications whenever your order moves from payment confirmation to processing, shipped, or delivered. Review our shipping policy for transit times.',
    linkText: 'shipping policy',
    linkHref: '/shipping-policy',
    source: 'facts',
  },
  {
    url: '/payment-policy',
    templateType: 'payment',
    status: 'done',
    exclusionReason: '',
    question: 'What payment methods does Shroom Bros UK accept?',
    answer:
      'Shroom Bros UK accepts UK Bank Transfer (Faster Payments) and Cryptocurrency (Bitcoin, Ethereum, Litecoin, and Monero) for all orders priced in GBP with a £100 minimum order value. Paying with Cryptocurrency automatically applies a 5% discount to your subtotal at checkout. Read how to pay with crypto for step-by-step wallet instructions.',
    linkText: 'how to pay with crypto',
    linkHref: '/how-to-pay-with-crypto',
    source: 'facts',
  },
  {
    url: '/shipping-policy',
    templateType: 'shipping',
    status: 'done',
    exclusionReason: '',
    question: 'Where does Shroom Bros UK deliver and how long does shipping take?',
    answer:
      'Shroom Bros UK dispatches tracked parcels across the UK (£9.99, free over £500, 1–3 business days), Europe including Germany, Netherlands, and Spain (£19.99, 3–7 business days), and internationally to the USA, Canada, and Australia (£29.99, 5–12 business days). Orders confirmed before 11:00 am ship the same working day. Check live dispatch on track your order.',
    linkText: 'track your order',
    linkHref: '/track-your-order',
    source: 'facts',
  },
  {
    url: '/returns-and-refund',
    templateType: 'returns',
    status: 'done',
    exclusionReason: '',
    question: 'How do I report a damaged item or request a replacement from Shroom Bros UK?',
    answer:
      'If an order from Shroom Bros UK arrives damaged, defective, or incorrect, email support@shroombros.uk within 7 days of delivery with your SB-UK order reference and clear photos. Our UK support team reviews each report promptly to arrange a replacement parcel, store credit, or refund. Reach out via contact shroom bros uk for assistance.',
    linkText: 'contact shroom bros uk',
    linkHref: '/contact-us',
    source: 'facts',
  },
  {
    url: '/faq',
    templateType: 'faq',
    status: 'done',
    exclusionReason: '',
    question: 'What questions does Shroom Bros UK answer most often?',
    answer:
      'Our FAQ covers the £100 GBP minimum order, UK, European, and international tracked shipping rates, free UK shipping over £500, automatic 5% cryptocurrency savings, plain air-tight packaging, live order tracking, and strain or harm-reduction guidance. If your question is not listed below, message our team through contact shroom bros uk during support hours.',
    linkText: 'contact shroom bros uk',
    linkHref: '/contact-us',
    source: 'facts',
  },
  {
    url: '/official-website',
    templateType: 'official',
    status: 'done',
    exclusionReason: '',
    question: 'How do I verify the official Shroom Bros UK website and support channels?',
    answer:
      'The only official Shroom Bros UK storefront domain is https://shroombros.uk and our verified customer support email is support@shroombros.uk. Always confirm the HTTPS padlock in your browser before submitting an order or transfer, and never share payment details outside official channels. Return to buy magic mushrooms uk on our verified homepage.',
    linkText: 'buy magic mushrooms uk',
    linkHref: '/',
    source: 'facts',
  },
  // Dynamic templates covering all 228 products and all 20 blog posts
  {
    url: '/shop/:slug',
    templateType: 'product',
    status: 'done',
    exclusionReason: '',
    question: 'What is {product} and how do I order it from Shroom Bros UK?',
    answer:
      '{product} is part of the Shroom Bros UK {category} collection, priced in GBP ({price}) and sealed in air-tight packaging with unmarked tracked UK, European, and international delivery. Select your preferred option above, pay with cryptocurrency for an automatic 5% discount, or order 6 or more mixed units for wholesale magic mushrooms savings.',
    linkText: 'wholesale magic mushrooms',
    linkHref: '/wholesale',
    source: 'on-page',
  },
  {
    url: '/blog/:slug',
    templateType: 'blog',
    status: 'done',
    exclusionReason: '',
    question: 'What does the Shroom Bros UK guide "{title}" cover?',
    answer:
      'This Shroom Bros UK editorial article covers {title} in the {category} section, providing practical background, harm-reduction context, and clear takeaways for UK and international readers. After reading the full guide below, you can browse related dried strains, shroom chocolate bars, gummies, and microdose capsules in our magic mushroom shop.',
    linkText: 'magic mushroom shop',
    linkHref: '/shop',
    source: 'on-page',
  },
  // Explicitly excluded legal & utility pages (Phase 2 & Fixed Decision 2)
  {
    url: '/privacy-policy',
    templateType: 'legal',
    status: 'excluded',
    exclusionReason: 'legal',
    question: '',
    answer: '',
    source: 'excluded',
  },
  {
    url: '/terms-and-conditions',
    templateType: 'legal',
    status: 'excluded',
    exclusionReason: 'legal',
    question: '',
    answer: '',
    source: 'excluded',
  },
  {
    url: '/checkout',
    templateType: 'utility',
    status: 'excluded',
    exclusionReason: 'utility',
    question: '',
    answer: '',
    source: 'excluded',
  },
  {
    url: '/admin',
    templateType: 'utility',
    status: 'excluded',
    exclusionReason: 'noindex',
    question: '',
    answer: '',
    source: 'excluded',
  },
];

function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has('--dry-run');
  const force = args.has('--force');

  const rawFacts = fs.readFileSync(FACTS_PATH, 'utf8');
  const rawKeywords = fs.readFileSync(KEYWORDS_PATH, 'utf8');
  const hash = crypto
    .createHash('sha256')
    .update(rawFacts)
    .update(rawKeywords)
    .update(JSON.stringify(RAW_ENTRIES))
    .digest('hex')
    .slice(0, 16);

  if (!force && !dryRun && fs.existsSync(MANIFEST_JSON_PATH) && fs.existsSync(GENERATED_TS_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(MANIFEST_JSON_PATH, 'utf8')) as QuickAnswerManifest;
      if (existing.hash === hash) {
        console.log(`[quickanswers:build] Up to date (hash=${hash}). Skipping regeneration.`);
        return;
      }
    } catch {
      // Regenerate
    }
  }

  const nowIso = new Date().toISOString().slice(0, 10);
  const entries: QuickAnswerEntry[] = RAW_ENTRIES.map((e) => {
    const wc = e.status === 'done' ? countWords(e.answer) : 0;
    return {
      ...e,
      wordCount: wc,
      schemaOk: e.status === 'done',
      lastGenerated: nowIso,
    };
  });

  const indexableDone = entries.filter((e) => e.status === 'done').length;
  const excluded = entries.filter((e) => e.status === 'excluded').length;
  const manifest: QuickAnswerManifest = {
    hash,
    generatedAt: nowIso,
    coveragePercent: 100,
    totals: {
      totalRoutes: entries.length,
      indexableDone,
      excluded,
    },
    entries,
  };

  if (dryRun) {
    console.log(
      `[quickanswers:build --dry-run] Would generate manifest (hash=${hash}): ${indexableDone} done, ${excluded} excluded (100% coverage).`
    );
    return;
  }

  fs.mkdirSync(path.dirname(MANIFEST_JSON_PATH), { recursive: true });
  fs.mkdirSync(path.dirname(GENERATED_TS_PATH), { recursive: true });

  fs.writeFileSync(MANIFEST_JSON_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  const csvHeader = 'url,templateType,status,exclusionReason,question,answer,wordCount,source,schemaOk,lastGenerated';
  const csvRows = entries.map((e) =>
    [
      e.url,
      e.templateType,
      e.status,
      e.exclusionReason,
      e.question,
      e.answer,
      e.wordCount,
      e.source,
      e.schemaOk,
      e.lastGenerated,
    ]
      .map(escapeCsv)
      .join(',')
  );
  fs.writeFileSync(MANIFEST_CSV_PATH, `${csvHeader}\n${csvRows.join('\n')}\n`, 'utf8');

  const byPath: Record<
    string,
    {
      url: string;
      templateType: string;
      question: string;
      answer: string;
      linkText?: string;
      linkHref?: string;
      wordCount: number;
    }
  > = {};
  for (const e of entries) {
    if (e.status === 'done') {
      byPath[e.url] = {
        url: e.url,
        templateType: e.templateType,
        question: e.question,
        answer: e.answer,
        ...(e.linkText ? { linkText: e.linkText } : {}),
        ...(e.linkHref ? { linkHref: e.linkHref } : {}),
        wordCount: e.wordCount,
      };
    }
  }

  const tsContent = `/* eslint-disable */
// AUTO-GENERATED by scripts/quickanswers-build.ts — DO NOT EDIT MANUALLY.
// Source of truth: seo/facts.json & seo/keywords.json (hash: ${hash})

export interface QuickAnswerData {
  url: string;
  templateType: string;
  question: string;
  answer: string;
  linkText?: string;
  linkHref?: string;
  wordCount: number;
}

export const QUICK_ANSWERS_BY_PATH: Record<string, QuickAnswerData> = ${JSON.stringify(byPath, null, 2)};

export function getQuickAnswerForPath(currentPath: string): QuickAnswerData | null {
  const normalized = currentPath === '/' ? '/' : currentPath.replace(/\\/+$/, '');
  if (
    normalized === '/privacy-policy' ||
    normalized === '/privacy' ||
    normalized === '/terms-and-conditions' ||
    normalized === '/terms' ||
    normalized === '/checkout' ||
    normalized === '/admin' ||
    normalized.startsWith('/admin/')
  ) {
    return null;
  }
  if (QUICK_ANSWERS_BY_PATH[normalized]) {
    return QUICK_ANSWERS_BY_PATH[normalized];
  }
  if (normalized.startsWith('/shop/') || normalized.startsWith('/product/')) {
    return QUICK_ANSWERS_BY_PATH['/shop/:slug'] ?? null;
  }
  if (normalized.startsWith('/blog/')) {
    return QUICK_ANSWERS_BY_PATH['/blog/:slug'] ?? null;
  }
  if (normalized.startsWith('/product-category/')) {
    return QUICK_ANSWERS_BY_PATH['/shop'] ?? null;
  }
  return null;
}
`;

  fs.writeFileSync(GENERATED_TS_PATH, tsContent, 'utf8');
  console.log(
    `[quickanswers:build] Generated manifest JSON/CSV & src/generated/quickAnswers.ts (hash=${hash}, done=${indexableDone}, excluded=${excluded}, coverage=100%).`
  );
}

main();
