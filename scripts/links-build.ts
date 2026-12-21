import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

interface KeywordEntry {
  keyword: string;
  variants: string[];
  priority: number;
  intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  target: string;
  pages?: string[];
  source: 'provided' | 'site' | 'competitor' | 'search';
  notes?: string;
}

interface KeywordRegistry {
  mode: 'provided' | 'discovered';
  updatedAt: string;
  keywords: KeywordEntry[];
}

interface OutboundSource {
  id: string;
  domain: string;
  url: string;
  anchor: string;
  description: string;
  topics: string[];
  lastVerified: string;
  status: number;
}

interface OutboundRegistry {
  updatedAt: string;
  sources: OutboundSource[];
}

export interface PlannedInternalLink {
  target: string;
  anchor: string;
  isExact: boolean;
  intent: KeywordEntry['intent'];
  priority: number;
}

export interface PlannedOutboundLink {
  id: string;
  url: string;
  anchor: string;
  domain: string;
  description: string;
}

export interface PageLinkPlan {
  path: string;
  template:
    | 'home'
    | 'shop'
    | 'category'
    | 'wholesale'
    | 'deals'
    | 'guide'
    | 'product'
    | 'blog'
    | 'info'
    | 'policy';
  topics: string[];
  contextualLinks: PlannedInternalLink[];
  relatedLinks: PlannedInternalLink[];
  outboundLinks: PlannedOutboundLink[];
}

interface LinkPlanOutput {
  hash: string;
  mode: 'provided' | 'discovered';
  generatedAt: string;
  excludedPaths: string[];
  pages: Record<string, PageLinkPlan>;
}

const ROOT = process.cwd();
const KEYWORDS_PATH = path.join(ROOT, 'seo', 'keywords.json');
const OUTBOUND_PATH = path.join(ROOT, 'seo', 'outbound-sources.json');
const LINK_PLAN_JSON_PATH = path.join(ROOT, 'seo', 'link-plan.json');
const LINK_PLAN_TS_PATH = path.join(ROOT, 'src', 'generated', 'linkPlan.ts');

const EXCLUDED_PATHS = ['/checkout', '/admin', '/admin/*'];

const PAGE_INVENTORY: Array<{
  path: string;
  template: PageLinkPlan['template'];
  topics: string[];
  preferredTargets: string[];
}> = [
  {
    path: '/',
    template: 'home',
    topics: ['home', 'mycology', 'research', 'shipping'],
    preferredTargets: [
      '/shop',
      '/product-category/shroom-chocolates',
      '/product-category/shroom-gummies',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-capsules',
      '/product-category/dmt-vape',
      '/wholesale',
      '/deals',
      '/how-to-pay-with-crypto',
      '/shop/penis-envy-mushrooms',
      '/shop/blue-meanie-magic-mushrooms',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
      '/about',
      '/track-your-order',
    ],
  },
  {
    path: '/shop',
    template: 'shop',
    topics: ['products', 'mycology', 'research'],
    preferredTargets: [
      '/',
      '/product-category/shroom-chocolates',
      '/product-category/shroom-gummies',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-capsules',
      '/product-category/dmt-vape',
      '/product-category/merch',
      '/wholesale',
      '/deals',
      '/how-to-pay-with-crypto',
      '/shop/penis-envy-mushrooms',
      '/shop/blue-meanie-magic-mushrooms',
      '/shop/makilla-gorilla-magic-mushrooms',
      '/shop/albino-mvp-mushrooms',
      '/shipping-policy',
    ],
  },
  {
    path: '/product-category/shroom-chocolates',
    template: 'category',
    topics: ['edibles', 'products', 'mycology'],
    preferredTargets: [
      '/',
      '/shop',
      '/product-category/shroom-gummies',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-capsules',
      '/wholesale',
      '/deals',
      '/how-to-pay-with-crypto',
      '/shop/penis-envy-mushrooms',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/shipping-policy',
      '/faq',
      '/payment-policy',
      '/track-your-order',
    ],
  },
  {
    path: '/product-category/shroom-gummies',
    template: 'category',
    topics: ['edibles', 'products', 'mycology'],
    preferredTargets: [
      '/',
      '/shop',
      '/product-category/shroom-chocolates',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-capsules',
      '/wholesale',
      '/deals',
      '/how-to-pay-with-crypto',
      '/blog/microdosing-magic-mushrooms',
      '/shipping-policy',
      '/faq',
      '/payment-policy',
      '/returns-and-refund',
    ],
  },
  {
    path: '/product-category/magic-mushrooms',
    template: 'category',
    topics: ['strains', 'products', 'mycology'],
    preferredTargets: [
      '/',
      '/shop',
      '/shop/penis-envy-mushrooms',
      '/shop/blue-meanie-magic-mushrooms',
      '/shop/makilla-gorilla-magic-mushrooms',
      '/shop/albino-mvp-mushrooms',
      '/product-category/shroom-chocolates',
      '/product-category/shroom-capsules',
      '/wholesale',
      '/how-to-pay-with-crypto',
      '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
      '/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/shipping-policy',
    ],
  },
  {
    path: '/product-category/shroom-capsules',
    template: 'category',
    topics: ['research', 'products', 'mycology'],
    preferredTargets: [
      '/',
      '/shop',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-chocolates',
      '/product-category/shroom-gummies',
      '/wholesale',
      '/deals',
      '/how-to-pay-with-crypto',
      '/blog/microdosing-magic-mushrooms',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/shipping-policy',
      '/faq',
      '/about',
    ],
  },
  {
    path: '/product-category/dmt-vape',
    template: 'category',
    topics: ['research', 'products', 'shipping'],
    preferredTargets: [
      '/',
      '/shop',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-chocolates',
      '/wholesale',
      '/deals',
      '/how-to-pay-with-crypto',
      '/payment-policy',
      '/shipping-policy',
      '/track-your-order',
      '/faq',
      '/contact-us',
      '/official-website',
    ],
  },
  {
    path: '/product-category/merch',
    template: 'category',
    topics: ['about', 'shipping', 'mycology'],
    preferredTargets: [
      '/',
      '/shop',
      '/product-category/shroom-chocolates',
      '/product-category/magic-mushrooms',
      '/wholesale',
      '/deals',
      '/about',
      '/shipping-policy',
      '/returns-and-refund',
      '/faq',
      '/contact-us',
      '/official-website',
    ],
  },
  {
    path: '/wholesale',
    template: 'wholesale',
    topics: ['wholesale', 'shipping', 'crypto'],
    preferredTargets: [
      '/',
      '/shop',
      '/product-category/shroom-chocolates',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-gummies',
      '/product-category/shroom-capsules',
      '/product-category/dmt-vape',
      '/deals',
      '/how-to-pay-with-crypto',
      '/payment-policy',
      '/shipping-policy',
      '/contact-us',
      '/faq',
      '/about',
    ],
  },
  {
    path: '/deals',
    template: 'deals',
    topics: ['deals', 'crypto', 'shipping'],
    preferredTargets: [
      '/',
      '/shop',
      '/wholesale',
      '/product-category/shroom-chocolates',
      '/product-category/shroom-gummies',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-capsules',
      '/product-category/merch',
      '/how-to-pay-with-crypto',
      '/shop/penis-envy-mushrooms',
      '/shop/blue-meanie-magic-mushrooms',
      '/shipping-policy',
      '/payment-policy',
      '/faq',
    ],
  },
  {
    path: '/how-to-pay-with-crypto',
    template: 'guide',
    topics: ['crypto', 'payment'],
    preferredTargets: [
      '/',
      '/shop',
      '/deals',
      '/wholesale',
      '/payment-policy',
      '/product-category/shroom-chocolates',
      '/product-category/magic-mushrooms',
      '/shipping-policy',
      '/track-your-order',
      '/faq',
      '/contact-us',
      '/official-website',
    ],
  },
  {
    path: '/about',
    template: 'info',
    topics: ['about', 'mycology', 'research'],
    preferredTargets: [
      '/',
      '/shop',
      '/wholesale',
      '/product-category/shroom-chocolates',
      '/product-category/magic-mushrooms',
      '/product-category/merch',
      '/official-website',
      '/shipping-policy',
      '/payment-policy',
      '/blog-news',
      '/faq',
      '/contact-us',
      '/privacy-policy',
    ],
  },
  {
    path: '/blog-news',
    template: 'blog',
    topics: ['blog', 'research', 'mycology'],
    preferredTargets: [
      '/',
      '/shop',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
      '/blog/microdosing-magic-mushrooms',
      '/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-chocolates',
      '/product-category/shroom-capsules',
      '/wholesale',
      '/how-to-pay-with-crypto',
      '/about',
    ],
  },
  {
    path: '/contact-us',
    template: 'info',
    topics: ['contact', 'shipping', 'privacy'],
    preferredTargets: [
      '/',
      '/shop',
      '/wholesale',
      '/track-your-order',
      '/faq',
      '/shipping-policy',
      '/payment-policy',
      '/returns-and-refund',
      '/how-to-pay-with-crypto',
      '/about',
      '/official-website',
      '/privacy-policy',
      '/terms-and-conditions',
    ],
  },
  {
    path: '/track-your-order',
    template: 'info',
    topics: ['tracking', 'shipping'],
    preferredTargets: [
      '/',
      '/shop',
      '/shipping-policy',
      '/returns-and-refund',
      '/payment-policy',
      '/how-to-pay-with-crypto',
      '/faq',
      '/contact-us',
      '/wholesale',
      '/deals',
      '/official-website',
      '/terms-and-conditions',
    ],
  },
  {
    path: '/payment-policy',
    template: 'policy',
    topics: ['payment', 'crypto'],
    preferredTargets: [
      '/',
      '/shop',
      '/how-to-pay-with-crypto',
      '/deals',
      '/wholesale',
      '/shipping-policy',
      '/returns-and-refund',
      '/track-your-order',
      '/faq',
      '/contact-us',
      '/privacy-policy',
      '/terms-and-conditions',
    ],
  },
  {
    path: '/shipping-policy',
    template: 'policy',
    topics: ['shipping', 'returns'],
    preferredTargets: [
      '/',
      '/shop',
      '/track-your-order',
      '/returns-and-refund',
      '/payment-policy',
      '/wholesale',
      '/deals',
      '/how-to-pay-with-crypto',
      '/faq',
      '/contact-us',
      '/about',
      '/terms-and-conditions',
    ],
  },
  {
    path: '/returns-and-refund',
    template: 'policy',
    topics: ['returns', 'terms'],
    preferredTargets: [
      '/',
      '/shop',
      '/shipping-policy',
      '/payment-policy',
      '/track-your-order',
      '/faq',
      '/contact-us',
      '/terms-and-conditions',
      '/privacy-policy',
      '/wholesale',
      '/about',
      '/official-website',
    ],
  },
  {
    path: '/faq',
    template: 'info',
    topics: ['faq', 'shipping', 'safety'],
    preferredTargets: [
      '/',
      '/shop',
      '/product-category/shroom-chocolates',
      '/product-category/magic-mushrooms',
      '/wholesale',
      '/how-to-pay-with-crypto',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
      '/shipping-policy',
      '/payment-policy',
      '/returns-and-refund',
      '/track-your-order',
      '/contact-us',
    ],
  },
  {
    path: '/privacy-policy',
    template: 'policy',
    topics: ['privacy', 'terms'],
    preferredTargets: [
      '/',
      '/shop',
      '/terms-and-conditions',
      '/payment-policy',
      '/shipping-policy',
      '/returns-and-refund',
      '/official-website',
      '/about',
      '/contact-us',
      '/faq',
      '/track-your-order',
      '/wholesale',
    ],
  },
  {
    path: '/terms-and-conditions',
    template: 'policy',
    topics: ['terms', 'privacy', 'returns'],
    preferredTargets: [
      '/',
      '/shop',
      '/privacy-policy',
      '/payment-policy',
      '/shipping-policy',
      '/returns-and-refund',
      '/official-website',
      '/about',
      '/contact-us',
      '/faq',
      '/wholesale',
      '/deals',
    ],
  },
  {
    path: '/official-website',
    template: 'info',
    topics: ['official', 'privacy', 'shipping'],
    preferredTargets: [
      '/',
      '/shop',
      '/about',
      '/contact-us',
      '/payment-policy',
      '/shipping-policy',
      '/how-to-pay-with-crypto',
      '/track-your-order',
      '/wholesale',
      '/deals',
      '/product-category/merch',
      '/faq',
      '/privacy-policy',
      '/terms-and-conditions',
    ],
  },
  // High-priority individual product pages from SEMrush
  {
    path: '/shop/penis-envy-mushrooms',
    template: 'product',
    topics: ['products', 'strains', 'mycology'],
    preferredTargets: [
      '/',
      '/product-category/magic-mushrooms',
      '/shop',
      '/shop/blue-meanie-magic-mushrooms',
      '/shop/makilla-gorilla-magic-mushrooms',
      '/shop/albino-mvp-mushrooms',
      '/product-category/shroom-chocolates',
      '/wholesale',
      '/how-to-pay-with-crypto',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/shipping-policy',
    ],
  },
  {
    path: '/shop/blue-meanie-magic-mushrooms',
    template: 'product',
    topics: ['products', 'strains', 'mycology'],
    preferredTargets: [
      '/',
      '/product-category/magic-mushrooms',
      '/shop',
      '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
      '/shop/penis-envy-mushrooms',
      '/shop/makilla-gorilla-magic-mushrooms',
      '/shop/albino-mvp-mushrooms',
      '/product-category/shroom-chocolates',
      '/wholesale',
      '/how-to-pay-with-crypto',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/shipping-policy',
    ],
  },
  {
    path: '/shop/makilla-gorilla-magic-mushrooms',
    template: 'product',
    topics: ['products', 'strains', 'mycology'],
    preferredTargets: [
      '/',
      '/product-category/magic-mushrooms',
      '/shop',
      '/shop/penis-envy-mushrooms',
      '/shop/blue-meanie-magic-mushrooms',
      '/shop/albino-mvp-mushrooms',
      '/product-category/shroom-chocolates',
      '/wholesale',
      '/how-to-pay-with-crypto',
      '/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know',
      '/blog/microdosing-magic-mushrooms',
      '/shipping-policy',
    ],
  },
  {
    path: '/shop/albino-mvp-mushrooms',
    template: 'product',
    topics: ['products', 'strains', 'mycology'],
    preferredTargets: [
      '/',
      '/product-category/magic-mushrooms',
      '/shop',
      '/shop/penis-envy-mushrooms',
      '/shop/blue-meanie-magic-mushrooms',
      '/shop/makilla-gorilla-magic-mushrooms',
      '/product-category/shroom-capsules',
      '/wholesale',
      '/how-to-pay-with-crypto',
      '/blog/microdosing-magic-mushrooms',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/shipping-policy',
    ],
  },
  // High-priority individual blog posts from SEMrush
  {
    path: '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
    template: 'blog',
    topics: ['alcohol', 'safety', 'research'],
    preferredTargets: [
      '/',
      '/shop',
      '/blog-news',
      '/blog/microdosing-magic-mushrooms',
      '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
      '/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-chocolates',
      '/product-category/shroom-capsules',
      '/faq',
      '/wholesale',
    ],
  },
  {
    path: '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
    template: 'blog',
    topics: ['strains', 'mycology', 'research'],
    preferredTargets: [
      '/',
      '/shop/blue-meanie-magic-mushrooms',
      '/product-category/magic-mushrooms',
      '/shop',
      '/blog-news',
      '/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/shop/penis-envy-mushrooms',
      '/product-category/shroom-chocolates',
      '/wholesale',
      '/how-to-pay-with-crypto',
    ],
  },
  {
    path: '/blog/microdosing-magic-mushrooms',
    template: 'blog',
    topics: ['research', 'mycology', 'blog'],
    preferredTargets: [
      '/',
      '/product-category/shroom-capsules',
      '/shop',
      '/blog-news',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/product-category/shroom-gummies',
      '/product-category/shroom-chocolates',
      '/wholesale',
      '/how-to-pay-with-crypto',
      '/faq',
    ],
  },
  {
    path: '/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know',
    template: 'blog',
    topics: ['strains', 'mycology', 'research'],
    preferredTargets: [
      '/',
      '/product-category/magic-mushrooms',
      '/shop',
      '/blog-news',
      '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
      '/blog/microdosing-magic-mushrooms',
      '/blog/how-to-lemon-tek-your-magic-mushrooms',
      '/shop/penis-envy-mushrooms',
      '/shop/makilla-gorilla-magic-mushrooms',
      '/product-category/shroom-chocolates',
      '/wholesale',
      '/how-to-pay-with-crypto',
    ],
  },
  {
    path: '/blog/how-to-lemon-tek-your-magic-mushrooms',
    template: 'blog',
    topics: ['mycology', 'research', 'blog'],
    preferredTargets: [
      '/',
      '/product-category/magic-mushrooms',
      '/shop',
      '/blog-news',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
      '/blog/golden-teacher-magic-mushrooms-everything-you-need-to-know',
      '/shop/penis-envy-mushrooms',
      '/shop/albino-mvp-mushrooms',
      '/product-category/shroom-chocolates',
      '/wholesale',
      '/faq',
    ],
  },
  // Reusable dynamic fallbacks for any other product or blog post
  {
    path: '/shop/:slug',
    template: 'product',
    topics: ['products', 'mycology', 'research'],
    preferredTargets: [
      '/',
      '/shop',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-chocolates',
      '/product-category/shroom-gummies',
      '/product-category/shroom-capsules',
      '/wholesale',
      '/deals',
      '/how-to-pay-with-crypto',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/blog/microdosing-magic-mushrooms',
      '/shipping-policy',
    ],
  },
  {
    path: '/blog/:slug',
    template: 'blog',
    topics: ['blog', 'research', 'mycology'],
    preferredTargets: [
      '/',
      '/shop',
      '/blog-news',
      '/product-category/magic-mushrooms',
      '/product-category/shroom-chocolates',
      '/product-category/shroom-gummies',
      '/product-category/shroom-capsules',
      '/wholesale',
      '/how-to-pay-with-crypto',
      '/blog/is-it-safe-to-mix-alcohol-with-psilocybin',
      '/blog/blue-meanie-magic-mushrooms-everything-you-need-to-know',
      '/faq',
    ],
  },
];

function computeHash(contents: string[]): string {
  const h = crypto.createHash('sha256');
  for (const c of contents) h.update(c);
  return h.digest('hex').slice(0, 16);
}

function selectOutboundLinks(topics: string[], sources: OutboundSource[], maxCount = 3): PlannedOutboundLink[] {
  const scored = sources
    .filter((s) => s.status === 200 && s.url.startsWith('https://'))
    .map((s) => {
      const overlap = s.topics.filter((t) => topics.includes(t)).length;
      return { source: s, score: overlap };
    })
    .sort((a, b) => b.score - a.score || a.source.id.localeCompare(b.source.id));

  const picked: PlannedOutboundLink[] = [];
  const usedDomains = new Set<string>();
  for (const item of scored) {
    if (picked.length >= maxCount) break;
    // Prefer distinct domains first
    if (usedDomains.has(item.source.domain) && scored.length > maxCount) continue;
    usedDomains.add(item.source.domain);
    picked.push({
      id: item.source.id,
      url: item.source.url,
      anchor: item.source.anchor,
      domain: item.source.domain,
      description: item.source.description,
    });
  }
  // Guarantee at least 2 outbound links
  for (const item of scored) {
    if (picked.length >= 2) break;
    if (picked.some((p) => p.id === item.source.id)) continue;
    picked.push({
      id: item.source.id,
      url: item.source.url,
      anchor: item.source.anchor,
      domain: item.source.domain,
      description: item.source.description,
    });
  }
  return picked;
}

function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has('--dry-run');
  const force = args.has('--force');

  const rawKeywords = fs.readFileSync(KEYWORDS_PATH, 'utf8');
  const rawOutbound = fs.readFileSync(OUTBOUND_PATH, 'utf8');
  const hash = computeHash([rawKeywords, rawOutbound, 'v1']);

  if (!force && !dryRun && fs.existsSync(LINK_PLAN_JSON_PATH) && fs.existsSync(LINK_PLAN_TS_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(LINK_PLAN_JSON_PATH, 'utf8')) as LinkPlanOutput;
      if (existing.hash === hash) {
        console.log(`[links:build] Up to date (hash=${hash}). Skipping regeneration.`);
        return;
      }
    } catch {
      // Regenerate if unreadable
    }
  }

  const registry = JSON.parse(rawKeywords) as KeywordRegistry;
  const outbound = JSON.parse(rawOutbound) as OutboundRegistry;

  // Validate zero keyword/variant cannibalization across targets
  const phraseToTarget = new Map<string, string>();
  const targetToEntry = new Map<string, KeywordEntry>();
  for (const entry of registry.keywords) {
    targetToEntry.set(entry.target, entry);
    const allPhrases = [entry.keyword, ...entry.variants];
    for (const p of allPhrases) {
      const norm = p.trim().toLowerCase();
      const prev = phraseToTarget.get(norm);
      if (prev && prev !== entry.target) {
        throw new Error(`Keyword cannibalization detected: "${p}" maps to both ${prev} and ${entry.target}`);
      }
      phraseToTarget.set(norm, entry.target);
    }
  }

  // Deterministic anchor rotator: guarantees <= 45% exact-match share per target
  const targetCounters = new Map<string, { total: number; exact: number }>();
  function pickAnchor(target: string): { anchor: string; isExact: boolean } {
    const entry = targetToEntry.get(target);
    if (!entry) {
      throw new Error(`Target URL "${target}" is missing from seo/keywords.json`);
    }
    const stat = targetCounters.get(target) ?? { total: 0, exact: 0 };
    const variants = entry.variants.filter((v) => v.trim().length > 0);

    // Target ~40% exact match (never > 50% once total >= 2)
    const canUseExact =
      variants.length === 0 ||
      (stat.total === 0 ? true : (stat.exact + 1) / (stat.total + 1) <= 0.45);

    let anchor: string;
    let isExact: boolean;
    if (canUseExact) {
      anchor = entry.keyword;
      isExact = true;
      stat.exact += 1;
    } else {
      const variantIdx = (stat.total - stat.exact) % variants.length;
      anchor = variants[variantIdx];
      isExact = false;
    }
    stat.total += 1;
    targetCounters.set(target, stat);
    return { anchor, isExact };
  }

  const pages: Record<string, PageLinkPlan> = {};

  for (const page of PAGE_INVENTORY) {
    const uniqueTargets = Array.from(
      new Set(
        page.preferredTargets.filter(
          (t) => t !== page.path && !EXCLUDED_PATHS.includes(t) && targetToEntry.has(t)
        )
      )
    );

    // Split into 8-10 contextual links + 4-5 related links (all distinct targets per page)
    const contextualCount = Math.min(9, Math.max(8, uniqueTargets.length - 4));
    const contextualTargets = uniqueTargets.slice(0, contextualCount);
    const relatedTargets = uniqueTargets.slice(contextualCount, contextualCount + 5);

    const contextualLinks: PlannedInternalLink[] = contextualTargets.map((target) => {
      const entry = targetToEntry.get(target)!;
      const picked = pickAnchor(target);
      return {
        target,
        anchor: picked.anchor,
        isExact: picked.isExact,
        intent: entry.intent,
        priority: entry.priority,
      };
    });

    const relatedLinks: PlannedInternalLink[] = relatedTargets.map((target) => {
      const entry = targetToEntry.get(target)!;
      const picked = pickAnchor(target);
      return {
        target,
        anchor: picked.anchor,
        isExact: picked.isExact,
        intent: entry.intent,
        priority: entry.priority,
      };
    });

    const outboundLinks = selectOutboundLinks(page.topics, outbound.sources, 3);

    pages[page.path] = {
      path: page.path,
      template: page.template,
      topics: page.topics,
      contextualLinks,
      relatedLinks,
      outboundLinks,
    };
  }

  const output: LinkPlanOutput = {
    hash,
    mode: registry.mode,
    generatedAt: registry.updatedAt,
    excludedPaths: EXCLUDED_PATHS,
    pages,
  };

  if (dryRun) {
    console.log(
      `[links:build --dry-run] Would generate link plan (hash=${hash}) for ${Object.keys(pages).length} pages from ${registry.keywords.length} keywords.`
    );
    return;
  }

  fs.mkdirSync(path.dirname(LINK_PLAN_JSON_PATH), { recursive: true });
  fs.mkdirSync(path.dirname(LINK_PLAN_TS_PATH), { recursive: true });

  fs.writeFileSync(LINK_PLAN_JSON_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

  const tsContent = `/* eslint-disable */
// AUTO-GENERATED by scripts/links-build.ts — DO NOT EDIT MANUALLY.
// Source of truth: seo/keywords.json & seo/outbound-sources.json (hash: ${hash})

export interface PlannedInternalLink {
  target: string;
  anchor: string;
  isExact: boolean;
  intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  priority: number;
}

export interface PlannedOutboundLink {
  id: string;
  url: string;
  anchor: string;
  domain: string;
  description: string;
}

export interface PageLinkPlan {
  path: string;
  template: 'home' | 'shop' | 'category' | 'wholesale' | 'deals' | 'guide' | 'product' | 'blog' | 'info' | 'policy';
  topics: string[];
  contextualLinks: PlannedInternalLink[];
  relatedLinks: PlannedInternalLink[];
  outboundLinks: PlannedOutboundLink[];
}

export interface LinkPlanData {
  hash: string;
  mode: 'provided' | 'discovered';
  generatedAt: string;
  excludedPaths: string[];
  pages: Record<string, PageLinkPlan>;
}

export const LINK_PLAN: LinkPlanData = ${JSON.stringify(output, null, 2)};

export function getPageLinkPlan(currentPath: string): PageLinkPlan | null {
  const normalized = currentPath === '/' ? '/' : currentPath.replace(/\\/+$/, '');
  if (
    normalized === '/checkout' ||
    normalized === '/admin' ||
    normalized.startsWith('/admin/')
  ) {
    return null;
  }
  if (LINK_PLAN.pages[normalized]) {
    return LINK_PLAN.pages[normalized];
  }
  if (normalized.startsWith('/shop/') || normalized.startsWith('/product/')) {
    return LINK_PLAN.pages['/shop/:slug'] ?? null;
  }
  if (normalized.startsWith('/blog/')) {
    return LINK_PLAN.pages['/blog/:slug'] ?? null;
  }
  if (normalized.startsWith('/product-category/')) {
    return LINK_PLAN.pages['/shop'] ?? null;
  }
  return LINK_PLAN.pages['/'] ?? null;
}
`;

  fs.writeFileSync(LINK_PLAN_TS_PATH, tsContent, 'utf8');
  console.log(
    `[links:build] Generated seo/link-plan.json & src/generated/linkPlan.ts (hash=${hash}, pages=${Object.keys(pages).length}, keywords=${registry.keywords.length}).`
  );
}

main();
