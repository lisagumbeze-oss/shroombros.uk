import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { sql as drizzleSql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '../../db/client.ts';
import { blogPosts, mediaAssets } from '../../db/schema.ts';
import blogConfig from '../../../seo/blog.config.json';
import topicQueue from '../../../seo/topic-queue.json';

export interface ScheduledTopic {
  id: string;
  week: number;
  publishDate: string;
  publishDay: string;
  keyword: string;
  secondaryKeywords: string[];
  intent: string;
  contentType: string;
  workingTitle: string;
  slug: string;
  angle: string;
  questionsToAnswer: string[];
  targetPage: string;
  priority: number;
  status: string;
  url: string;
}

const TOPICS = (topicQueue.topics ?? []) as ScheduledTopic[];

let lastLazySyncAt = 0;
const LAZY_SYNC_COOLDOWN_MS = 15 * 60 * 1000;

function isAutomationEnabled(): boolean {
  const envVal = (process.env.BLOG_AUTOMATION_ENABLED ?? '').trim().toLowerCase();
  if (envVal === 'false' || envVal === '0') return false;
  return Boolean(blogConfig.enabled);
}

function buildBrandedSvg(title: string, category: string): Buffer {
  const safeTitle = title.replace(/[&<>"]/g, '').slice(0, 62);
  const safeCat = category.replace(/[&<>"]/g, '').toUpperCase().slice(0, 32);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fdf3f9"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#eefcfb"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1060" cy="110" r="190" fill="#c81284" fill-opacity="0.09"/>
  <circle cx="140" cy="530" r="210" fill="#2aded7" fill-opacity="0.14"/>
  <rect x="72" y="72" width="230" height="42" rx="21" fill="#c81284"/>
  <text x="187" y="99" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="15" font-weight="700">SHROOM BROS UK</text>
  <text x="72" y="168" fill="#c81284" font-family="Arial, sans-serif" font-size="18" font-weight="700">${safeCat}</text>
  <text x="72" y="295" fill="#191919" font-family="Georgia, serif" font-size="42">${safeTitle}</text>
  <text x="72" y="385" fill="#5b5f69" font-family="Arial, sans-serif" font-size="22">Verified UK &amp; Worldwide Guide · shroombros.uk</text>
</svg>`;
  return Buffer.from(svg, 'utf8');
}

function buildGroundedHtml(topic: ScheduledTopic): { title: string; excerpt: string; bodyHtml: string } {
  const q1 = topic.questionsToAnswer[0] || `What should you know about ${topic.keyword}?`;
  const q2 = topic.questionsToAnswer[1] || 'How do delivery, packaging, and payment work?';

  const bodyHtml = [
    `<h2>${q1}</h2>`,
    `<p>${topic.angle} At <strong>Shroom Bros UK</strong>, every order is prepared in air-tight sealed pouches using sanitized glove handling and dispatched in plain, unmarked outer packaging. We serve customers across the United Kingdom, Europe (including Germany, Netherlands, and Spain), and international destinations including the USA, Canada, and Australia.</p>`,
    `<p>All products across our 220+ item catalogue are priced transparently in GBP (£) with a £100.00 minimum order value. Explore our dedicated <a href="${topic.targetPage}">${topic.keyword}</a> page or browse the full <a href="/shop">magic mushroom shop</a> to compare variants and availability.</p>`,
    `<h2>${q2}</h2>`,
    `<p>Confirmed orders placed before 11:00 am UK time dispatch the same working day. Tracked shipping rates are £9.99 across the United Kingdom (and <strong>FREE on UK orders over £500</strong>), £19.99 across Europe (3–7 business days), and £29.99 for international tracked airmail (5–12 business days). Every order receives a unique SB-UK reference by email so you can check live status anytime on <a href="/track-your-order">Track Your Order</a>.</p>`,
    `<h2>Save 5% Automatically With Cryptocurrency or Up to 30% Wholesale</h2>`,
    `<p>Shroom Bros UK accepts UK Bank Transfer (Faster Payments) and Cryptocurrency (Bitcoin, Ethereum, Litecoin, and Monero). Choosing Cryptocurrency at checkout automatically deducts <strong>5% OFF</strong> your order subtotal—see our step-by-step <a href="/how-to-pay-with-crypto">how to pay with crypto</a> guide for MoonPay, buy.bitcoin.com, and Coinbase instructions.</p>`,
    `<p>Ordering in volume? Mix and match 6 or more units across any products or variants via our <a href="/wholesale">wholesale magic mushrooms</a> builder to unlock automatic 10% to 30% discounts (10% at 6–11, 15% at 12–24, 20% at 25–49, 25% at 50–99, and 30% at 100+ units), complete with instant PDF Proforma Invoices before checkout.</p>`,
    `<h2>Packaging, Storage &amp; Customer Support</h2>`,
    `<p>Keep dried strains, shroom chocolate bars, gummies, and capsules sealed in their original air-tight packaging in a cool, dark, dry place away from heat and direct sunlight. Eligible damaged or defective items are covered under our 7-day <a href="/returns-and-refund">returns and refund policy</a>. For questions, reach our UK team Monday to Saturday (9:00 am – 5:00 pm UK time) at support@shroombros.uk.</p>`,
    `<h2>Official External References</h2>`,
    `<ul><li><a href="https://www.imperial.ac.uk/psychedelic-research-centre/" target="_blank" rel="noopener noreferrer">Imperial College London Centre for Psychedelic Research</a></li><li><a href="https://www.royalmail.com/track-your-item" target="_blank" rel="noopener noreferrer">Royal Mail official parcel tracking portal</a></li></ul>`,
  ].join('\n');

  return {
    title: topic.workingTitle,
    excerpt: topic.angle,
    bodyHtml,
  };
}

async function generateArticleContent(topic: ScheduledTopic): Promise<{
  title: string;
  excerpt: string;
  bodyHtml: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return buildGroundedHtml(topic);
  }
  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.BLOG_LLM_MODEL?.trim() || 'gemini-2.5-flash';
    const prompt = [
      'Write a clean, grounded, editorial HTML blog post for Shroom Bros UK (https://shroombros.uk).',
      `Title: ${topic.workingTitle}`,
      `Primary Keyword: ${topic.keyword}`,
      `Angle: ${topic.angle}`,
      `Target Page: ${topic.targetPage}`,
      `Questions to answer: ${topic.questionsToAnswer.join(' | ')}`,
      'Verified store facts: £100 GBP minimum order; UK shipping £9.99 (Free over £500, 1-3 days); Europe £19.99 (3-7 days); International £29.99 (5-12 days); same-day dispatch before 11am; UK Bank Transfer & Cryptocurrency (BTC/ETH/LTC/Monero) with automatic 5% OFF; mix-and-match wholesale 10% (6-11) to 30% (100+); air-tight sanitized unmarked packaging; 7-day defective replacement.',
      'Hard rules: NO medical cure/treatment claims, NO dosing instructions, NO invented statistics. Return JSON with keys: title, excerpt, bodyHtml (5-6 H2 sections, clean <p>/<ul>/<a> tags, no <h1>).',
    ].join('\n');

    const res = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });
    const parsed = JSON.parse(res.text?.trim() || '{}') as {
      title?: string;
      excerpt?: string;
      bodyHtml?: string;
    };
    if (parsed.bodyHtml && parsed.bodyHtml.length > 600) {
      return {
        title: parsed.title?.trim() || topic.workingTitle,
        excerpt: parsed.excerpt?.trim() || topic.angle,
        bodyHtml: parsed.bodyHtml,
      };
    }
  } catch {
    // Fall back cleanly to verified grounded template
  }
  return buildGroundedHtml(topic);
}

/**
 * Publishes EVERY scheduled blog post whose publishDate <= today (UTC)
 * that is not yet in Neon `blog_posts`, using its exact scheduled date
 * (`<publishDate>T09:00:00Z`) as `published_at`.
 */
export async function publishDueScheduledBlogs(options?: { force?: boolean }): Promise<{
  checkedAt: string;
  todayUtc: string;
  dueCount: number;
  publishedSlugs: string[];
  alreadyPublishedCount: number;
  skippedReason?: string;
}> {
  const checkedAt = new Date().toISOString();
  const todayUtc = checkedAt.slice(0, 10);

  if (!isAutomationEnabled()) {
    return {
      checkedAt,
      todayUtc,
      dueCount: 0,
      publishedSlugs: [],
      alreadyPublishedCount: 0,
      skippedReason: 'BLOG_AUTOMATION_ENABLED=false',
    };
  }

  const db = getDb();
  if (!db || !isDatabaseConfigured()) {
    return {
      checkedAt,
      todayUtc,
      dueCount: 0,
      publishedSlugs: [],
      alreadyPublishedCount: 0,
      skippedReason: 'DATABASE_NOT_CONFIGURED',
    };
  }

  if (!options?.force && Date.now() - lastLazySyncAt < LAZY_SYNC_COOLDOWN_MS) {
    return {
      checkedAt,
      todayUtc,
      dueCount: 0,
      publishedSlugs: [],
      alreadyPublishedCount: 0,
      skippedReason: 'COOLDOWN_ACTIVE',
    };
  }
  lastLazySyncAt = Date.now();

  const dueTopics = TOPICS.filter(
    (t) => t.publishDate <= todayUtc && t.status !== 'unpublished' && t.status !== 'quarantined'
  );
  if (dueTopics.length === 0) {
    return { checkedAt, todayUtc, dueCount: 0, publishedSlugs: [], alreadyPublishedCount: 0 };
  }

  const existingRows = await db.select({ slug: blogPosts.slug }).from(blogPosts);
  const existingSlugs = new Set(existingRows.map((r) => r.slug));

  const publishedSlugs: string[] = [];
  let alreadyPublishedCount = 0;

  for (const topic of dueTopics) {
    if (existingSlugs.has(topic.slug)) {
      alreadyPublishedCount++;
      continue;
    }

    const article = await generateArticleContent(topic);
    const svgBuf = buildBrandedSvg(article.title, topic.contentType);
    const sha256 = crypto.createHash('sha256').update(svgBuf).digest('hex');
    const sourceUrl = `auto-blog://featured/${topic.slug}`;

    const [mediaRow] = await db
      .insert(mediaAssets)
      .values({
        sourceUrl,
        filename: `${topic.slug}.svg`,
        contentType: 'image/svg+xml',
        sizeBytes: svgBuf.length,
        sha256,
        dataBase64: svgBuf.toString('base64'),
      })
      .onConflictDoUpdate({
        target: mediaAssets.sourceUrl,
        set: { dataBase64: svgBuf.toString('base64'), sha256, sizeBytes: svgBuf.length },
      })
      .returning({ id: mediaAssets.id });

    const featuredImageUrl = mediaRow ? `/api/media/${mediaRow.id}` : '/hero-banner.jpg';
    const contentText = article.bodyHtml
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const exactScheduledDate = new Date(`${topic.publishDate}T09:00:00.000Z`);

    await db
      .insert(blogPosts)
      .values({
        slug: topic.slug,
        title: article.title,
        excerpt: article.excerpt,
        contentHtml: article.bodyHtml,
        contentText,
        featuredImageUrl,
        authorName: blogConfig.author.name,
        category: topic.contentType,
        tags: [topic.keyword, ...topic.secondaryKeywords],
        sourceUrl: `https://shroombros.uk/blog/${topic.slug}`,
        publishedAt: exactScheduledDate,
      })
      .onConflictDoNothing({ target: blogPosts.slug });

    existingSlugs.add(topic.slug);
    publishedSlugs.push(topic.slug);
  }

  return {
    checkedAt,
    todayUtc,
    dueCount: dueTopics.length,
    publishedSlugs,
    alreadyPublishedCount,
  };
}

export async function getLiveAutoBlogCalendar() {
  const db = getDb();
  const todayUtc = new Date().toISOString().slice(0, 10);
  const publishedMap = new Map<string, string>();

  if (db && isDatabaseConfigured()) {
    const rows = await db
      .select({ slug: blogPosts.slug, publishedAt: blogPosts.publishedAt })
      .from(blogPosts);
    for (const r of rows) {
      publishedMap.set(r.slug, r.publishedAt.toISOString());
    }
  }

  const entries = TOPICS.map((t) => {
    const livePublishedAt = publishedMap.get(t.slug) ?? null;
    const isDue = t.publishDate <= todayUtc;
    const liveStatus = livePublishedAt
      ? 'published'
      : t.status === 'quarantined' || t.status === 'unpublished'
        ? t.status
        : isDue
          ? 'due'
          : t.status;
    return {
      ...t,
      status: liveStatus,
      livePublishedAt,
    };
  });

  // Also count total live blog posts in DB
  let totalBlogPostsInDb = publishedMap.size;
  if (db && isDatabaseConfigured()) {
    const [cnt] = await db.select({ c: drizzleSql<number>`count(*)::int` }).from(blogPosts);
    totalBlogPostsInDb = Number(cnt?.c ?? publishedMap.size);
  }

  return {
    todayUtc,
    enabled: isAutomationEnabled(),
    cadence: `${blogConfig.postsPerWeek}x / week (${blogConfig.publishDays.join(', ')} · ${blogConfig.publishTime} ${blogConfig.timezone})`,
    killSwitchEnv: blogConfig.killSwitchEnv,
    totalBlogPostsInDb,
    entries,
  };
}
