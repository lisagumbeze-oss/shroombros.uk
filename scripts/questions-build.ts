import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

interface QuestionBankItem {
  id: string;
  question: string;
  answer: string;
  type: 'how' | 'where' | 'what' | 'why' | 'when' | 'which' | 'can' | 'is' | 'does' | 'who';
  intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  appliesTo: string[];
  needs: string[];
  answerSource: string;
  status: 'ready' | 'needs-fact';
  source: 'template' | 'site' | 'search' | 'competitor' | 'owner';
}

interface QuestionBankFile {
  updatedAt: string;
  questions: QuestionBankItem[];
}

export interface PlannedQuestionItem {
  id: string;
  question: string;
  answer: string;
  type: QuestionBankItem['type'];
  answerSource: string;
}

export interface PageQuestionPlan {
  path: string;
  heading: string;
  questions: PlannedQuestionItem[];
}

interface QuestionPlanOutput {
  hash: string;
  generatedAt: string;
  readyCount: number;
  needsFactCount: number;
  pages: Record<string, PageQuestionPlan>;
}

const ROOT = process.cwd();
const FACTS_PATH = path.join(ROOT, 'seo', 'facts.json');
const QUESTIONS_PATH = path.join(ROOT, 'seo', 'questions.json');
const PLAN_JSON_PATH = path.join(ROOT, 'seo', 'question-plan.json');
const PLAN_TS_PATH = path.join(ROOT, 'src', 'generated', 'questionPlan.ts');

function getByPath(obj: Record<string, unknown>, dotPath: string): unknown {
  return dotPath.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

const PAGE_SELECTORS: Array<{
  path: string;
  heading: string;
  tag: string;
  minCount: number;
  maxCount: number;
}> = [
  { path: '/', heading: 'Frequently Asked Questions About Shroom Bros UK', tag: 'home', minCount: 5, maxCount: 6 },
  { path: '/shop', heading: 'Ordering & Catalogue Questions', tag: 'shop', minCount: 4, maxCount: 6 },
  { path: '/product-category/shroom-chocolates', heading: 'Shroom Chocolate Bars: Questions & Answers', tag: 'category:shroom-chocolates', minCount: 5, maxCount: 6 },
  { path: '/product-category/shroom-gummies', heading: 'Magic Mushroom Gummies: Questions & Answers', tag: 'category:shroom-gummies', minCount: 5, maxCount: 6 },
  { path: '/product-category/magic-mushrooms', heading: 'Dried Magic Mushrooms: Questions & Answers', tag: 'category:magic-mushrooms', minCount: 5, maxCount: 6 },
  { path: '/product-category/shroom-capsules', heading: 'Microdose Shroom Capsules: Questions & Answers', tag: 'category:shroom-capsules', minCount: 5, maxCount: 6 },
  { path: '/product-category/dmt-vape', heading: 'DMT Vape Pens & Cartridges: Questions & Answers', tag: 'category:dmt-vape', minCount: 5, maxCount: 6 },
  { path: '/product-category/merch', heading: 'Official Shroom Bros UK Merch: Questions & Answers', tag: 'category:merch', minCount: 5, maxCount: 6 },
  { path: '/deals', heading: 'Deals, Crypto Discounts & Free Shipping Questions', tag: 'deals', minCount: 4, maxCount: 6 },
  { path: '/how-to-pay-with-crypto', heading: 'Crypto Payment Questions & Answers', tag: 'crypto', minCount: 4, maxCount: 5 },
  { path: '/about', heading: 'Questions About Shroom Bros UK', tag: 'about', minCount: 4, maxCount: 6 },
  { path: '/shipping-policy', heading: 'UK, European & International Shipping Questions', tag: 'shipping', minCount: 4, maxCount: 6 },
  { path: '/payment-policy', heading: 'Payment & Security Questions', tag: 'payment', minCount: 4, maxCount: 5 },
  { path: '/returns-and-refund', heading: 'Returns & Replacement Questions', tag: 'returns', minCount: 4, maxCount: 5 },
  { path: '/contact-us', heading: 'Customer Support Questions', tag: 'contact', minCount: 4, maxCount: 5 },
  { path: '/track-your-order', heading: 'Order Tracking Questions', tag: 'track', minCount: 4, maxCount: 5 },
  { path: '/official-website', heading: 'Domain Verification Questions', tag: 'official', minCount: 4, maxCount: 5 },
  { path: '/shop/:slug', heading: 'Questions & Answers About This Product', tag: 'product', minCount: 4, maxCount: 5 },
  { path: '/blog/:slug', heading: 'Reader Questions & Quick Answers', tag: 'blog', minCount: 3, maxCount: 5 },
];

function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has('--dry-run');
  const force = args.has('--force');

  const rawFacts = fs.readFileSync(FACTS_PATH, 'utf8');
  const rawQuestions = fs.readFileSync(QUESTIONS_PATH, 'utf8');
  const hash = crypto.createHash('sha256').update(rawFacts).update(rawQuestions).update('q-v1').digest('hex').slice(0, 16);

  if (!force && !dryRun && fs.existsSync(PLAN_JSON_PATH) && fs.existsSync(PLAN_TS_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(PLAN_JSON_PATH, 'utf8')) as QuestionPlanOutput;
      if (existing.hash === hash) {
        console.log(`[questions:build] Up to date (hash=${hash}). Skipping regeneration.`);
        return;
      }
    } catch {
      // Regenerate
    }
  }

  const facts = JSON.parse(rawFacts) as Record<string, unknown>;
  const bank = JSON.parse(rawQuestions) as QuestionBankFile;

  const readyQuestions: QuestionBankItem[] = [];
  let needsFactCount = 0;

  for (const q of bank.questions) {
    if (q.status !== 'ready') {
      needsFactCount++;
      continue;
    }
    // Verify every needed fact exists in seo/facts.json
    const missingNeed = q.needs.find((p) => {
      const val = getByPath(facts, p);
      return val === undefined || val === null || val === '';
    });
    if (missingNeed || !q.answer.trim()) {
      throw new Error(`Question "${q.id}" is marked ready but missing verified fact "${missingNeed ?? 'answer'}" in seo/facts.json`);
    }
    readyQuestions.push(q);
  }

  const pages: Record<string, PageQuestionPlan> = {};

  for (const sel of PAGE_SELECTORS) {
    const matched = readyQuestions
      .filter((q) => q.appliesTo.includes(sel.tag))
      .slice(0, sel.maxCount)
      .map((q) => ({
        id: q.id,
        question: q.question,
        answer: q.answer,
        type: q.type,
        answerSource: q.answerSource,
      }));

    if (matched.length < sel.minCount) {
      throw new Error(`Page "${sel.path}" matched only ${matched.length} ready questions (min ${sel.minCount})`);
    }

    pages[sel.path] = {
      path: sel.path,
      heading: sel.heading,
      questions: matched,
    };
  }

  const output: QuestionPlanOutput = {
    hash,
    generatedAt: bank.updatedAt,
    readyCount: readyQuestions.length,
    needsFactCount,
    pages,
  };

  if (dryRun) {
    console.log(
      `[questions:build --dry-run] Would generate question plan (hash=${hash}) for ${Object.keys(pages).length} pages (${readyQuestions.length} ready, ${needsFactCount} needs-fact).`
    );
    return;
  }

  fs.mkdirSync(path.dirname(PLAN_JSON_PATH), { recursive: true });
  fs.mkdirSync(path.dirname(PLAN_TS_PATH), { recursive: true });

  fs.writeFileSync(PLAN_JSON_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

  const tsContent = `/* eslint-disable */
// AUTO-GENERATED by scripts/questions-build.ts — DO NOT EDIT MANUALLY.
// Source of truth: seo/facts.json & seo/questions.json (hash: ${hash})

export interface PlannedQuestionItem {
  id: string;
  question: string;
  answer: string;
  type: 'how' | 'where' | 'what' | 'why' | 'when' | 'which' | 'can' | 'is' | 'does' | 'who';
  answerSource: string;
}

export interface PageQuestionPlan {
  path: string;
  heading: string;
  questions: PlannedQuestionItem[];
}

export interface QuestionPlanData {
  hash: string;
  generatedAt: string;
  readyCount: number;
  needsFactCount: number;
  pages: Record<string, PageQuestionPlan>;
}

export const QUESTION_PLAN: QuestionPlanData = ${JSON.stringify(output, null, 2)};

export function getPageQuestionPlan(currentPath: string): PageQuestionPlan | null {
  const normalized = currentPath === '/' ? '/' : currentPath.replace(/\\/+$/, '');
  if (
    normalized === '/checkout' ||
    normalized === '/admin' ||
    normalized.startsWith('/admin/') ||
    normalized === '/faq' ||
    normalized === '/wholesale' ||
    normalized === '/bulk-orders'
  ) {
    return null;
  }
  if (QUESTION_PLAN.pages[normalized]) {
    return QUESTION_PLAN.pages[normalized];
  }
  if (normalized.startsWith('/shop/') || normalized.startsWith('/product/')) {
    return QUESTION_PLAN.pages['/shop/:slug'] ?? null;
  }
  if (normalized.startsWith('/blog/')) {
    return QUESTION_PLAN.pages['/blog/:slug'] ?? null;
  }
  return null;
}
`;

  fs.writeFileSync(PLAN_TS_PATH, tsContent, 'utf8');
  console.log(
    `[questions:build] Generated seo/question-plan.json & src/generated/questionPlan.ts (hash=${hash}, pages=${Object.keys(pages).length}, ready=${readyQuestions.length}, needs-fact=${needsFactCount}).`
  );
}

main();
