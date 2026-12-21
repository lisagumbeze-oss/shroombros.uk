import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

interface KeywordEntry {
  keyword: string;
  variants: string[];
  priority: number;
  intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  target: string;
  source: string;
}

export interface TopicQueueItem {
  id: string;
  week: number;
  publishDate: string;
  publishDay: string;
  keyword: string;
  secondaryKeywords: string[];
  intent: 'commercial' | 'informational' | 'comparison';
  contentType: string;
  workingTitle: string;
  slug: string;
  angle: string;
  questionsToAnswer: string[];
  targetPage: string;
  priority: number;
  status: 'queued' | 'scheduled' | 'drafting' | 'published' | 'quarantined' | 'needs-refresh' | 'unpublished';
  url: string;
  wordCount?: number;
  quarantineReason?: string;
  promotionChecklist: string[];
}

const ROOT = process.cwd();
const KEYWORDS_PATH = path.join(ROOT, 'seo', 'keywords.json');
const QUEUE_PATH = path.join(ROOT, 'seo', 'topic-queue.json');
const CALENDAR_JSON_PATH = path.join(ROOT, 'seo', 'content-calendar.json');
const CALENDAR_MD_PATH = path.join(ROOT, 'CONTENT_CALENDAR.md');
const KEYWORD_LOG_PATH = path.join(ROOT, 'seo', 'keyword-changes.log');

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function getNextPublishSlots(count: number, startDate = new Date()): Array<{ week: number; date: string; day: string }> {
  // Schedule on Monday (1), Wednesday (3), Friday (5)
  const targetDays = new Set([1, 3, 5]);
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const slots: Array<{ week: number; date: string; day: string }> = [];
  const cursor = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate() + 1));

  while (slots.length < count) {
    if (targetDays.has(cursor.getUTCDay())) {
      const week = Math.floor(slots.length / 3) + 1;
      slots.push({
        week,
        date: cursor.toISOString().slice(0, 10),
        day: dayNames[cursor.getUTCDay()],
      });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return slots;
}

const TOPIC_BLUEPRINTS: Array<{
  keyword: string;
  intent: 'commercial' | 'informational' | 'comparison';
  contentType: string;
  workingTitle: string;
  angle: string;
  targetPage: string;
  questionsToAnswer: string[];
}> = [
  // Week 1
  {
    keyword: 'shroom chocolate bars',
    intent: 'commercial',
    contentType: 'Buying Guide',
    workingTitle: 'How to Choose Shroom Chocolate Bars in the UK: Cocoa Styles & Sizing',
    angle: 'Dark vs milk vs flavoured bars, air-tight packaging, and 10%–30% wholesale tiers.',
    targetPage: '/product-category/shroom-chocolates',
    questionsToAnswer: ['Which shroom chocolate bar should I choose?', 'How are shroom chocolate bars packaged for freshness?'],
  },
  {
    keyword: 'how to pay with crypto',
    intent: 'informational',
    contentType: 'How-To Guide',
    workingTitle: 'How to Pay With Crypto on Shroom Bros UK and Save 5% Automatically',
    angle: 'Step-by-step BTC, ETH, LTC, and Monero checkout walkthrough with MoonPay & Coinbase.',
    targetPage: '/how-to-pay-with-crypto',
    questionsToAnswer: ['How do I get 5% off with crypto?', 'Which cryptocurrencies are accepted?'],
  },
  {
    keyword: 'dried penis envy',
    intent: 'comparison',
    contentType: 'Strain Comparison',
    workingTitle: 'Penis Envy vs Golden Teachers: Key Differences in Appearance & Profile',
    angle: 'Objective botanical comparison of two flagship dried strains in our UK catalogue.',
    targetPage: '/shop/penis-envy-mushrooms',
    questionsToAnswer: ['What makes Penis Envy different from Golden Teachers?', 'Which weight options are available?'],
  },
  // Week 2
  {
    keyword: 'wholesale magic mushrooms',
    intent: 'commercial',
    contentType: 'Commercial Guide',
    workingTitle: 'Wholesale & Bulk Magic Mushroom Orders UK: 6-Tier Mix-and-Match Explained',
    angle: 'How to save 10% to 30% from 6+ units and generate a PDF Proforma Invoice before checkout.',
    targetPage: '/wholesale',
    questionsToAnswer: ['What is the wholesale MOQ?', 'Can I get a PDF invoice before paying?'],
  },
  {
    keyword: 'dried magic mushrooms',
    intent: 'informational',
    contentType: 'Storage & Care Guide',
    workingTitle: 'How to Store Dried Magic Mushrooms & Edibles for Long-Term Freshness',
    angle: 'Protecting air-tight pouches from light, humidity, and temperature fluctuations.',
    targetPage: '/product-category/magic-mushrooms',
    questionsToAnswer: ['How should I store dried mushrooms at home?', 'Why does air-tight sealing matter?'],
  },
  {
    keyword: 'magic mushroom gummies',
    intent: 'comparison',
    contentType: 'Format Comparison',
    workingTitle: 'Shroom Gummies vs Shroom Chocolate Bars: Which Edible Format Fits You?',
    angle: 'Comparing flavour, portability, storage, and pack sizes across edibles.',
    targetPage: '/product-category/shroom-gummies',
    questionsToAnswer: ['Why choose gummies over chocolate bars?', 'Can I mix gummies and chocolates for bulk discounts?'],
  },
  // Week 3
  {
    keyword: 'microdosing mushrooms',
    intent: 'commercial',
    contentType: 'Category Spotlight',
    workingTitle: 'Microdose Shroom Capsules UK: Choosing Pack Sizes & Discreet Delivery',
    angle: 'Overview of wavy and microdose capsules with UK, EU, and international tracked dispatch.',
    targetPage: '/product-category/shroom-capsules',
    questionsToAnswer: ['Where can I order microdose capsules online?', 'How long does UK and EU delivery take?'],
  },
  {
    keyword: 'shipping policy',
    intent: 'informational',
    contentType: 'Shipping Explainer',
    workingTitle: 'Discreet Tracked Shipping Explained: UK, Europe (DE/NL/ES) & Worldwide',
    angle: 'Same-day 11am dispatch cutoff, Free UK shipping over £500, and live parcel tracking.',
    targetPage: '/shipping-policy',
    questionsToAnswer: ['How much is UK, EU, and international shipping?', 'When do orders qualify for free UK delivery?'],
  },
  {
    keyword: 'blue meanie shrooms',
    intent: 'comparison',
    contentType: 'Strain Comparison',
    workingTitle: 'Blue Meanies vs Makilla Gorilla: Comparing Two Sought-After Strains',
    angle: 'Blue-bruising heritage vs modern hybrid genetics in freeze-dried form.',
    targetPage: '/shop/blue-meanie-magic-mushrooms',
    questionsToAnswer: ['Why do Blue Meanie mushrooms bruise blue?', 'Where can I order Blue Meanies online?'],
  },
  // Week 4
  {
    keyword: 'dmt vape buy',
    intent: 'commercial',
    contentType: 'Buying Guide',
    workingTitle: 'DMT Vape Pens, Cartridges & Batteries: Complete UK & Worldwide Buyer Guide',
    angle: 'Hardware overview, discreet unmarked packaging, and 5% off cryptocurrency settlement.',
    targetPage: '/product-category/dmt-vape',
    questionsToAnswer: ['What DMT vape formats are stocked?', 'How fast are DMT vape orders dispatched?'],
  },
  {
    keyword: 'track your order',
    intent: 'informational',
    contentType: 'How-To Guide',
    workingTitle: 'How to Track Your Shroom Bros UK Parcel From Confirmation to Delivery',
    angle: 'Using SB-UK order references, automatic status emails, and Royal Mail tracking.',
    targetPage: '/track-your-order',
    questionsToAnswer: ['Where do I enter my SB-UK tracking reference?', 'Will I get email updates when my order ships?'],
  },
  {
    keyword: 'albino mvp mushroom',
    intent: 'comparison',
    contentType: 'Strain Spotlight',
    workingTitle: 'Freeze-Dried vs Air-Dried Mushrooms: Inside the Albino MVP Strain',
    angle: 'How freeze-drying preserves texture and appearance across premium strains.',
    targetPage: '/shop/albino-mvp-mushrooms',
    questionsToAnswer: ['What is Albino MVP?', 'How does freeze-drying affect storage?'],
  },
  // Week 5
  {
    keyword: 'magic mushroom deals',
    intent: 'commercial',
    contentType: 'Savings Guide',
    workingTitle: 'How to Stack Savings on Shroom Bros UK: Crypto 5% OFF, Bulk Tiers & Free UK Shipping',
    angle: 'Clear breakdown of our best-of discount rules and £500 free UK shipping threshold.',
    targetPage: '/deals',
    questionsToAnswer: ['Can I combine the 5% crypto discount with free UK shipping?', 'How do best-of wholesale rules work?'],
  },
  {
    keyword: 'official shroom bros uk website',
    intent: 'informational',
    contentType: 'Trust & Safety Guide',
    workingTitle: 'How to Verify Official Shroom Bros UK Channels and Avoid Impersonators',
    angle: 'Checking https://shroombros.uk, support@shroombros.uk, and official WhatsApp support.',
    targetPage: '/official-website',
    questionsToAnswer: ['What is the official Shroom Bros UK domain?', 'How do I verify support emails?'],
  },
  {
    keyword: 'makilla gorilla magic mushrooms',
    intent: 'comparison',
    contentType: 'Strain Comparison',
    workingTitle: 'Makilla Gorilla vs Albino Penis Envy: Guide to High-Demand Dried Strains',
    angle: 'Comparing morphology, weight options, and collector interest.',
    targetPage: '/shop/makilla-gorilla-magic-mushrooms',
    questionsToAnswer: ['What is the Gorilla Wizard / Makilla Gorilla strain?', 'Which pack weights are available?'],
  },
  // Week 6
  {
    keyword: 'buy magic mushrooms uk',
    intent: 'commercial',
    contentType: 'Buyer Checklist',
    workingTitle: 'First-Time UK Buyer Checklist: Minimum Order, Packaging & Payment Options',
    angle: 'Everything first-time customers need to know before placing a £100+ GBP order.',
    targetPage: '/',
    questionsToAnswer: ['What is the minimum order on Shroom Bros UK?', 'Which payment methods are supported?'],
  },
  {
    keyword: 'shrooms with alcohol',
    intent: 'informational',
    contentType: 'Harm-Reduction Explainer',
    workingTitle: 'Alcohol and Psilocybin: Key Harm-Reduction Facts Every Reader Should Know',
    angle: 'Neutral, NHS-cited overview explaining why combining alcohol and psilocybin is discouraged.',
    targetPage: '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
    questionsToAnswer: ['Is it advisable to mix alcohol with psilocybin?', 'What official health resources cover alcohol safety?'],
  },
  {
    keyword: 'payment policy',
    intent: 'comparison',
    contentType: 'Payment Comparison',
    workingTitle: 'UK Bank Transfer vs Cryptocurrency: Which Payment Method Is Faster & Cheaper?',
    angle: 'Comparing Faster Payments convenience against the automatic 5% crypto discount.',
    targetPage: '/payment-policy',
    questionsToAnswer: ['Does UK Bank Transfer or Crypto save more?', 'Which coins qualify for 5% off?'],
  },
  // Week 7
  {
    keyword: 'shroom chocolate bars',
    intent: 'commercial',
    contentType: 'International Guide',
    workingTitle: 'Ordering Shroom Chocolate Bars Across Europe: Germany, Netherlands & Spain Shipping',
    angle: 'How EU tracked delivery (£19.99, 3–7 business days) works for artisan chocolate bars.',
    targetPage: '/product-category/shroom-chocolates',
    questionsToAnswer: ['Does Shroom Bros UK deliver shroom chocolates to Germany, Netherlands, and Spain?', 'How long does EU shipping take?'],
  },
  {
    keyword: 'lemon tek magic mushrooms',
    intent: 'informational',
    contentType: 'Preparation Explainer',
    workingTitle: 'What Is the Lemon Tek Method? Background, History & Common Questions',
    angle: 'Educational overview of citrus preparation discussed across mycology communities.',
    targetPage: '/blog/how-to-lemon-tek-your-magic-mushrooms',
    questionsToAnswer: ['What does lemon tek refer to?', 'Where can I read the full Shroom Bros UK lemon tek guide?'],
  },
  {
    keyword: 'shroom capsules',
    intent: 'comparison',
    contentType: 'Format Comparison',
    workingTitle: 'Shroom Capsules vs Dried Mushrooms: Taste, Convenience & Portion Consistency',
    angle: 'Side-by-side comparison for shoppers deciding between whole dried strains and capsules.',
    targetPage: '/product-category/shroom-capsules',
    questionsToAnswer: ['Why do buyers choose capsules over dried strains?', 'Do capsules qualify for wholesale tiers?'],
  },
  // Week 8
  {
    keyword: 'magic mushroom shop',
    intent: 'commercial',
    contentType: 'Catalogue Tour',
    workingTitle: 'Inside the Shroom Bros UK 220+ Product Catalogue: How to Filter & Find Your Match',
    angle: 'Navigating categories, variants, price ranges, and instant WhatsApp support.',
    targetPage: '/shop',
    questionsToAnswer: ['How many products are in the Shroom Bros UK catalogue?', 'How do product weight variants work?'],
  },
  {
    keyword: 'returns and refund policy',
    intent: 'informational',
    contentType: 'Policy Explainer',
    workingTitle: '7-Day Damaged & Defective Item Coverage: How Shroom Bros UK Handles Replacements',
    angle: 'Step-by-step guide to submitting photo evidence and order references cleanly.',
    targetPage: '/returns-and-refund',
    questionsToAnswer: ['How many days do I have to report a damaged item?', 'What details should I email to support?'],
  },
  {
    keyword: 'blue mushroom psychedelic',
    intent: 'comparison',
    contentType: 'Science & Mycology',
    workingTitle: 'Why Do Psilocybe Mushrooms Bruise Blue? A Mycology Primer',
    angle: 'Exploring psilocin oxidation with references to the British Mycological Society.',
    targetPage: '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
    questionsToAnswer: ['What causes blue bruising on certain mushrooms?', 'Which strains are known for blue bruising?'],
  },
  // Week 9
  {
    keyword: 'wholesale magic mushrooms',
    intent: 'commercial',
    contentType: 'B2B Workflow Guide',
    workingTitle: 'How to Generate and Share a Wholesale PDF Proforma Invoice Before Checkout',
    angle: 'Using the /wholesale builder, downloading A4 PDFs, emailing quotes, and 7-day resume links.',
    targetPage: '/wholesale',
    questionsToAnswer: ['How long is a wholesale proforma quote link valid?', 'Can I export my wholesale cart to CSV?'],
  },
  {
    keyword: 'about shroom bros uk',
    intent: 'informational',
    contentType: 'Behind the Brand',
    workingTitle: 'Inside Shroom Bros UK Packaging Standards: Air-Tight Sealing & Sanitized Handling',
    angle: 'How parcels are prepared for freshness and complete outer-box discretion.',
    targetPage: '/about',
    questionsToAnswer: ['How does Shroom Bros UK seal orders?', 'Does outer packaging mention the store name?'],
  },
  {
    keyword: 'magic mushroom gummies',
    intent: 'comparison',
    contentType: 'Buying Guide',
    workingTitle: 'Top Fruit-Infused Shroom Gummies at Shroom Bros UK: Flavour & Pack Breakdown',
    angle: 'Comparing gummy varieties, pack sizes, and mix-and-match wholesale eligibility.',
    targetPage: '/product-category/shroom-gummies',
    questionsToAnswer: ['Which gummy flavours are available?', 'How should shroom gummies be stored?'],
  },
  // Week 10
  {
    keyword: 'buy magic mushrooms uk',
    intent: 'commercial',
    contentType: 'International Guide',
    workingTitle: 'Worldwide Tracked Delivery From Shroom Bros UK: Shipping to US, Canada & Australia',
    angle: 'International airmail rates (£29.99, 5–12 business days), GBP checkout, and crypto discounts.',
    targetPage: '/shipping-policy',
    questionsToAnswer: ['Does Shroom Bros UK ship to the US, Canada, and Australia?', 'How much is international tracked shipping?'],
  },
  {
    keyword: 'microdosing magic mushrooms guide',
    intent: 'informational',
    contentType: 'Research Roundup',
    workingTitle: 'What Academic Centres Are Studying About Psilocybin: Imperial College & Johns Hopkins',
    angle: 'Neutral summary of published university research centres with verified academic links.',
    targetPage: '/blog/microdosing-magic-mushrooms',
    questionsToAnswer: ['Which universities lead modern psilocybin research?', 'Where can I read peer-reviewed overviews?'],
  },
  {
    keyword: 'shroom bros merch',
    intent: 'comparison',
    contentType: 'Merch Spotlight',
    workingTitle: 'Official Shroom Bros UK Hoodies & Tees: Sizing, Care & Worldwide Dispatch',
    angle: 'Highlighting official apparel and how merch counts toward store minimums and bulk tiers.',
    targetPage: '/product-category/merch',
    questionsToAnswer: ['What official Shroom Bros UK apparel is available?', 'Does merch ship internationally?'],
  },
  // Week 11
  {
    keyword: 'dried magic mushrooms',
    intent: 'commercial',
    contentType: 'Category Guide',
    workingTitle: 'How to Compare Dried Magic Mushroom Weight Options: From Single Packs to Bulk Tiers',
    angle: 'Understanding per-gram value across variants and 10%–30% wholesale tiers.',
    targetPage: '/product-category/magic-mushrooms',
    questionsToAnswer: ['How do I get the best per-unit price on dried strains?', 'Do variants count toward the 6-unit wholesale MOQ?'],
  },
  {
    keyword: 'frequently asked questions',
    intent: 'informational',
    contentType: 'Q&A Digest',
    workingTitle: '10 Most Common Questions New Shroom Bros UK Customers Ask Before Ordering',
    angle: 'Direct, verified answers covering MOQ, payments, discreet shipping, and tracking.',
    targetPage: '/faq',
    questionsToAnswer: ['What is the minimum order value?', 'How fast are orders dispatched?'],
  },
  {
    keyword: 'golden teacher magic mushrooms guide',
    intent: 'comparison',
    contentType: 'Strain Deep Dive',
    workingTitle: 'Golden Teachers vs Blue Meanies: Classic Mushroom Strains Side by Side',
    angle: 'Comparing history, visual traits, and availability in the Shroom Bros UK shop.',
    targetPage: '/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know',
    questionsToAnswer: ['Why are Golden Teachers considered a classic strain?', 'How do they compare to Blue Meanies?'],
  },
  // Week 12
  {
    keyword: 'dmt vape buy',
    intent: 'commercial',
    contentType: 'Care & Compatibility',
    workingTitle: 'DMT Vape Cartridges & Batteries: Storage, Handling & Order Dispatch Guide',
    angle: 'Practical storage care, plain tracked delivery, and 7-day defective item coverage.',
    targetPage: '/product-category/dmt-vape',
    questionsToAnswer: ['How should vape cartridges be stored?', 'What if a cartridge arrives damaged?'],
  },
  {
    keyword: 'contact shroom bros uk',
    intent: 'informational',
    contentType: 'Support Guide',
    workingTitle: 'Getting Fast Help From Shroom Bros UK: Email, WhatsApp & Live Order Tracking',
    angle: 'Support hours (Mon–Sat 9am–5pm UK), what to include in inquiries, and instant tracking.',
    targetPage: '/contact-us',
    questionsToAnswer: ['When is Shroom Bros UK support open?', 'What is the fastest way to check an order?'],
  },
  {
    keyword: 'magic mushroom blog',
    intent: 'comparison',
    contentType: 'Quarterly Roundup',
    workingTitle: 'Shroom Bros UK Essential Reading Index: Strain Guides, Crypto Setup & Wholesale',
    angle: 'Curated hub linking readers to our highest-value educational guides and categories.',
    targetPage: '/blog-news',
    questionsToAnswer: ['Where can I find all Shroom Bros UK guides?', 'How often are new articles published?'],
  },
];

function main() {
  const rawKeywords = fs.readFileSync(KEYWORDS_PATH, 'utf8');
  const hash = crypto.createHash('sha256').update(rawKeywords).digest('hex').slice(0, 16);
  const registry = JSON.parse(rawKeywords) as { mode: string; keywords: KeywordEntry[] };
  const byKw = new Map(registry.keywords.map((k) => [k.keyword.toLowerCase(), k]));

  // Preserve any already-published or quarantined topics if queue exists
  let existingBySlug = new Map<string, TopicQueueItem>();
  let previousHash = '';
  if (fs.existsSync(QUEUE_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8')) as {
        keywordHash?: string;
        topics?: TopicQueueItem[];
      };
      previousHash = prev.keywordHash ?? '';
      for (const t of prev.topics ?? []) {
        existingBySlug.set(t.slug, t);
      }
    } catch {
      // Rebuild cleanly
    }
  }

  if (previousHash && previousHash !== hash) {
    const logLine = `${new Date().toISOString()} | keywords.json hash changed: ${previousHash} -> ${hash} (mode=${registry.mode}, keywords=${registry.keywords.length})\n`;
    fs.appendFileSync(KEYWORD_LOG_PATH, logLine, 'utf8');
  }

  const slots = getNextPublishSlots(TOPIC_BLUEPRINTS.length);
  const topics: TopicQueueItem[] = TOPIC_BLUEPRINTS.map((bp, i) => {
    const slot = slots[i];
    const slug = slugify(bp.workingTitle);
    const existing = existingBySlug.get(slug);
    const kwEntry = byKw.get(bp.keyword.toLowerCase());
    if (existing && (existing.status === 'published' || existing.status === 'quarantined')) {
      return existing;
    }
    return {
      id: `topic-${String(i + 1).padStart(3, '0')}`,
      week: slot.week,
      publishDate: slot.date,
      publishDay: slot.day,
      keyword: bp.keyword,
      secondaryKeywords: kwEntry?.variants.slice(0, 3) ?? [],
      intent: bp.intent,
      contentType: bp.contentType,
      workingTitle: bp.workingTitle,
      slug,
      angle: bp.angle,
      questionsToAnswer: bp.questionsToAnswer,
      targetPage: bp.targetPage,
      priority: kwEntry?.priority ?? 2,
      status: i < 3 ? 'scheduled' : 'queued',
      url: `/blog/${slug}`,
      promotionChecklist: [
        'Share article link in WhatsApp customer broadcast',
        'Verify live indexing in sitemap.xml & rss.xml',
        `Cross-check CTA link to ${bp.targetPage}`,
      ],
    };
  });

  const queueOutput = {
    updatedAt: new Date().toISOString(),
    mode: registry.mode,
    keywordHash: hash,
    cadence: '3 posts/week (Mon, Wed, Fri 09:00 Europe/London)',
    totalTopics: topics.length,
    topics,
  };

  fs.writeFileSync(QUEUE_PATH, `${JSON.stringify(queueOutput, null, 2)}\n`, 'utf8');
  fs.writeFileSync(
    CALENDAR_JSON_PATH,
    `${JSON.stringify(
      {
        updatedAt: queueOutput.updatedAt,
        mode: registry.mode,
        weeksPlanned: 12,
        postsPerWeek: 3,
        entries: topics,
      },
      null,
      2
    )}\n`,
    'utf8'
  );

  // Build readable CONTENT_CALENDAR.md for Project Manager visibility
  const mdLines = [
    '# Shroom Bros UK — 12-Week Automated Content Calendar',
    '',
    `- **Cadence:** 3 posts/week (Monday, Wednesday, Friday · 09:00 Europe/London)`,
    `- **Keyword Source Mode:** \`${registry.mode}\` (\`seo/keywords.json\`)`,
    `- **Planned Topics:** ${topics.length} (12 weeks)`,
    `- **Kill Switch:** Set \`BLOG_AUTOMATION_ENABLED=false\` (env/GitHub secret) or \`enabled: false\` in \`seo/blog.config.json\``,
    '',
    '| Week | Publish Date | Day | Intent | Primary Keyword | Working Title | Target Page | Status |',
    '| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
    ...topics.map(
      (t) =>
        `| W${t.week} | ${t.publishDate} | ${t.publishDay} | ${t.intent} | ${t.keyword} | ${t.workingTitle} | \`${t.targetPage}\` | \`${t.status}\` |`
    ),
    '',
    '## Weekly Promotion Checklist (Per Post)',
    '1. Share the newly published URL via WhatsApp / email newsletter.',
    '2. Confirm the post appears in `/sitemap.xml` and `/rss.xml`.',
    '3. Verify the in-post CTA links cleanly to the target product/category/wholesale page.',
    '',
  ];
  fs.writeFileSync(CALENDAR_MD_PATH, mdLines.join('\n'), 'utf8');

  console.log(
    `[blog:plan] Built 12-week content calendar (${topics.length} topics, mode=${registry.mode}, hash=${hash}) -> seo/topic-queue.json, seo/content-calendar.json & CONTENT_CALENDAR.md.`
  );
}

main();
