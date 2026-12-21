import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const FACTS_PATH = path.join(ROOT, 'seo', 'facts.json');
const QUESTIONS_PATH = path.join(ROOT, 'seo', 'questions.json');
const PLAN_PATH = path.join(ROOT, 'seo', 'question-plan.json');

function getByPath(obj: Record<string, unknown>, dotPath: string): unknown {
  return dotPath.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function main() {
  const facts = JSON.parse(fs.readFileSync(FACTS_PATH, 'utf8')) as Record<string, unknown>;
  const bank = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf8')) as {
    questions: Array<{
      id: string;
      type: string;
      status: string;
      answerSource: string;
      needs: string[];
    }>;
  };
  const plan = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8')) as {
    hash: string;
    readyCount: number;
    needsFactCount: number;
    pages: Record<
      string,
      { path: string; heading: string; questions: Array<{ id: string; question: string; answer: string; answerSource: string }> }
    >;
  };

  const errors: string[] = [];
  const needsFactIds = new Set(bank.questions.filter((q) => q.status !== 'ready').map((q) => q.id));

  // Count bank by type
  const byType: Record<string, number> = {};
  for (const q of bank.questions) {
    if (q.status === 'ready') {
      byType[q.type] = (byType[q.type] ?? 0) + 1;
    }
  }

  // Uniqueness check across concrete pages
  const signatureToPage = new Map<string, string>();

  for (const [pagePath, page] of Object.entries(plan.pages)) {
    const seenIds = new Set<string>();
    const ids: string[] = [];

    if (page.questions.length < 3 || page.questions.length > 10) {
      errors.push(`${pagePath}: question count ${page.questions.length} out of bounds (3..10)`);
    }

    for (const q of page.questions) {
      if (needsFactIds.has(q.id)) {
        errors.push(`${pagePath}: leaked needs-fact question "${q.id}"`);
      }
      if (seenIds.has(q.id)) {
        errors.push(`${pagePath}: duplicate question "${q.id}"`);
      }
      seenIds.add(q.id);
      ids.push(q.id);

      const factVal = getByPath(facts, q.answerSource);
      if (factVal === undefined || factVal === null || factVal === '') {
        errors.push(`${pagePath}: question "${q.id}" references missing fact "${q.answerSource}"`);
      }
      if (!q.answer.trim()) {
        errors.push(`${pagePath}: question "${q.id}" has empty answer`);
      }
    }

    if (!pagePath.includes(':')) {
      const sig = ids.slice().sort().join(',');
      const dup = signatureToPage.get(sig);
      if (dup) {
        errors.push(`Duplicate identical FAQ list between ${dup} and ${pagePath}`);
      }
      signatureToPage.set(sig, pagePath);
    }
  }

  console.log('\n=== PHASE 8 QUESTION SEO QUALITY GATE REPORT ===');
  console.log({
    hash: plan.hash,
    totalBankQuestions: bank.questions.length,
    readyQuestions: plan.readyCount,
    needsFactParked: plan.needsFactCount,
    readyByType: byType,
    pagesCovered: Object.keys(plan.pages).length,
    uniqueConcreteFaqSets: signatureToPage.size,
    errors: errors.length,
  });

  if (errors.length > 0) {
    console.error('Errors:\n - ' + errors.join('\n - '));
    process.exit(1);
  }
  console.log('ALL QUESTION SEO QUALITY GATES PASSED!');
}

main();
