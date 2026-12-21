import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import { evaluateBlogQualityGates, type GeneratedBlogDraft } from './blog-gates.ts';

const ROOT = process.cwd();
const OUTBOUND_PATH = path.join(ROOT, 'seo', 'outbound-sources.json');
const CALENDAR_PATH = path.join(ROOT, 'seo', 'content-calendar.json');

function makeValidDraft(): GeneratedBlogDraft {
  const fillerPara =
    '<p>Shroom Bros UK prepares every order in air-tight sealed pouches using sanitized handling before dispatching plain, unmarked tracked parcels across the United Kingdom, Europe, and worldwide. Orders confirmed before 11:00 am ship the same working day with live tracking available through our order tracking page and automatic status notification emails.</p>';
  const bodyHtml = [
    '<h2>Overview of Shroom Chocolate Bars in the UK</h2>',
    fillerPara,
    fillerPara,
    '<h2>How to Compare Dark, Milk, and Flavoured Chocolate Options</h2>',
    fillerPara,
    fillerPara,
    fillerPara,
    '<h2>Packaging, Storage, and Discreet Tracked Delivery</h2>',
    fillerPara,
    fillerPara,
    fillerPara,
    '<h2>Saving With 5% Crypto Discounts and 6-Tier Wholesale Pricing</h2>',
    fillerPara,
    fillerPara,
    fillerPara,
    fillerPara,
    '<h2>Ordering Checklist and Next Steps</h2>',
    fillerPara,
    fillerPara,
    fillerPara,
    fillerPara,
    fillerPara,
    fillerPara,
  ].join('\n');

  return {
    title: 'How to Choose Shroom Chocolate Bars in the UK: Complete Guide',
    slug: 'how-to-choose-shroom-chocolate-bars-uk',
    metaDescription:
      'Compare dark, milk, and flavoured shroom chocolate bars at Shroom Bros UK with discreet tracked UK, EU & worldwide shipping, 10%–30% wholesale tiers, and 5% OFF Crypto.',
    excerpt:
      'Compare cocoa styles, air-tight packaging, wholesale tiers, and tracked UK/EU delivery for Shroom Bros UK chocolate bars.',
    primaryKeyword: 'shroom chocolate bars',
    targetPage: '/product-category/shroom-chocolates',
    quickAnswer: {
      question: 'Which shroom chocolate bars can I order from Shroom Bros UK?',
      answer:
        'Shroom Bros UK stocks dark, milk, and flavoured magic mushroom chocolate bars sealed in air-tight wrappers for freshness and consistent portioning. Orders start at £100 GBP with discreet tracked UK, European, and worldwide shipping, automatic 5% cryptocurrency savings, and 10% to 30% wholesale tiers from 6 units.',
    },
    bodyHtml,
    faq: [
      {
        question: 'How much is UK shipping for shroom chocolate bars?',
        answer: 'UK Tracked Priority Shipping is £9.99 and is FREE on UK orders over £500.',
      },
      {
        question: 'Can I mix chocolate bars with other items for wholesale discounts?',
        answer: 'Yes. Mixing 6 or more units across the cart unlocks 10% to 30% automatic discounts.',
      },
      {
        question: 'How should shroom chocolate bars be stored?',
        answer: 'Store sealed in a cool, dark, dry place away from heat and direct sunlight.',
      },
    ],
    internalLinks: [
      { href: '/product-category/shroom-chocolates', anchor: 'shroom chocolate bars' },
      { href: '/wholesale', anchor: 'wholesale magic mushrooms' },
      { href: '/how-to-pay-with-crypto', anchor: 'how to pay with crypto' },
      { href: '/shipping-policy', anchor: 'shipping policy' },
    ],
    outboundLinks: [
      { url: 'https://www.imperial.ac.uk/psychedelic-research-centre/', anchor: 'Imperial College London Centre for Psychedelic Research' },
      { url: 'https://www.royalmail.com/track-your-item', anchor: 'Royal Mail official parcel tracking portal' },
    ],
    featuredImageUrl: '/api/media/ffe36fee-a277-454d-b582-2951385a5764',
    featuredImageAlt: 'Editorial photograph of artisan dark and milk chocolate bars on a clean studio backdrop',
    claimsToVerify: [],
  };
}

function main() {
  const outbound = JSON.parse(fs.readFileSync(OUTBOUND_PATH, 'utf8')) as {
    sources: Array<{ domain: string }>;
  };
  const vettedDomains = new Set(outbound.sources.map((s) => s.domain.replace(/^www\./, '')));

  // 1. Calendar integrity check
  const cal = JSON.parse(fs.readFileSync(CALENDAR_PATH, 'utf8')) as {
    weeksPlanned: number;
    entries: Array<{ slug: string; week: number }>;
  };
  assert.equal(cal.weeksPlanned, 12, 'Calendar must plan 12 weeks');
  assert.equal(cal.entries.length, 36, 'Calendar must contain 36 topics (3/week x 12 weeks)');

  // 2. Valid draft passes all gates
  const valid = evaluateBlogQualityGates(makeValidDraft(), {
    existingSlugs: new Set(['existing-post']),
    vettedOutboundDomains: vettedDomains,
  });
  assert.equal(valid.passed, true, `Valid draft failed gates: ${valid.failures.join('; ')}`);

  // 3. Failure test A: Medical cure claim -> MUST QUARANTINE
  const medicalDraft = makeValidDraft();
  medicalDraft.bodyHtml += '<p>This chocolate bar cures depression permanently.</p>';
  const medRes = evaluateBlogQualityGates(medicalDraft, { vettedOutboundDomains: vettedDomains });
  assert.equal(medRes.passed, false, 'Medical cure claim must be quarantined');

  // 4. Failure test B: Unverified claimsToVerify -> MUST QUARANTINE
  const unverifiedDraft = makeValidDraft();
  unverifiedDraft.claimsToVerify = ['Unverified 2026 clinical stat'];
  const unvRes = evaluateBlogQualityGates(unverifiedDraft, { vettedOutboundDomains: vettedDomains });
  assert.equal(unvRes.passed, false, 'Unverified claims must be quarantined');

  // 5. Failure test C: Unvetted / competitor outbound link -> MUST QUARANTINE
  const badLinkDraft = makeValidDraft();
  badLinkDraft.outboundLinks = [
    { url: 'https://random-competitor-shop.example/buy', anchor: 'buy shrooms' },
    { url: 'https://www.royalmail.com/track-your-item', anchor: 'Royal Mail' },
  ];
  const linkRes = evaluateBlogQualityGates(badLinkDraft, { vettedOutboundDomains: vettedDomains });
  assert.equal(linkRes.passed, false, 'Unvetted outbound domain must be quarantined');

  // 6. Failure test D: Duplicate slug -> MUST QUARANTINE
  const dupRes = evaluateBlogQualityGates(makeValidDraft(), {
    existingSlugs: new Set(['how-to-choose-shroom-chocolate-bars-uk']),
    vettedOutboundDomains: vettedDomains,
  });
  assert.equal(dupRes.passed, false, 'Duplicate slug must be quarantined');

  // 7. Failure test E: Link to /checkout -> MUST QUARANTINE
  const noindexDraft = makeValidDraft();
  noindexDraft.internalLinks.push({ href: '/checkout', anchor: 'checkout' });
  const noindexRes = evaluateBlogQualityGates(noindexDraft, { vettedOutboundDomains: vettedDomains });
  assert.equal(noindexRes.passed, false, 'Link to /checkout must be quarantined');

  console.log('\n=== PHASE 10 AUTO-BLOG GATE & CALENDAR VERIFICATION ===');
  console.log({
    calendarWeeks: cal.weeksPlanned,
    plannedTopics: cal.entries.length,
    validDraftWordCount: valid.wordCount,
    quarantineTestsPassed: '5/5 (medical claim, unverified stat, unvetted link, duplicate slug, /checkout link)',
  });
  console.log('ALL AUTO-BLOG QUALITY GATE & FAILURE TESTS PASSED!');
}

main();
