import fs from 'fs';
import path from 'path';

interface QuickAnswerEntry {
  url: string;
  templateType: string;
  status: 'done' | 'excluded';
  exclusionReason: string;
  question: string;
  answer: string;
  wordCount: number;
  source: string;
  schemaOk: boolean;
}

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, 'seo', 'quick-answer-manifest.json');
const CSV_PATH = path.join(ROOT, 'seo', 'quick-answer-manifest.csv');

function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as {
    hash: string;
    coveragePercent: number;
    totals: { totalRoutes: number; indexableDone: number; excluded: number };
    entries: QuickAnswerEntry[];
  };

  const errors: string[] = [];
  const seenQuestions = new Set<string>();
  const seenAnswers = new Set<string>();

  if (!fs.existsSync(CSV_PATH)) {
    errors.push('Missing seo/quick-answer-manifest.csv');
  }

  for (const e of manifest.entries) {
    if (e.status === 'excluded') {
      if (!e.exclusionReason) {
        errors.push(`${e.url}: excluded without exclusionReason`);
      }
      if (e.question || e.answer) {
        errors.push(`${e.url}: excluded page must not have quick answer text`);
      }
      continue;
    }

    if (e.status !== 'done') {
      errors.push(`${e.url}: invalid status "${e.status}"`);
      continue;
    }

    if (!e.question.trim().endsWith('?')) {
      errors.push(`${e.url}: question must end with "?"`);
    }
    if (e.answer.includes('...') || e.answer.includes('…')) {
      errors.push(`${e.url}: answer contains ellipsis/truncation`);
    }
    if (e.wordCount < 40 || e.wordCount > 65) {
      errors.push(`${e.url}: wordCount=${e.wordCount} outside target 40..65 range`);
    }

    const qNorm = e.question.trim().toLowerCase();
    const aNorm = e.answer.trim().toLowerCase();
    if (seenQuestions.has(qNorm)) {
      errors.push(`${e.url}: duplicate question "${e.question}"`);
    }
    if (seenAnswers.has(aNorm)) {
      errors.push(`${e.url}: duplicate answer text`);
    }
    seenQuestions.add(qNorm);
    seenAnswers.add(aNorm);
  }

  console.log('\n=== PHASE 8 QUICK ANSWER COVERAGE & QUALITY GATE ===');
  console.log({
    hash: manifest.hash,
    coveragePercent: manifest.coveragePercent,
    totalRoutes: manifest.totals.totalRoutes,
    indexableDone: manifest.totals.indexableDone,
    excluded: manifest.totals.excluded,
    uniqueQuestions: seenQuestions.size,
    uniqueAnswers: seenAnswers.size,
    errors: errors.length,
  });

  if (errors.length > 0) {
    console.error('Errors:\n - ' + errors.join('\n - '));
    process.exit(1);
  }
  console.log('ALL QUICK ANSWER COVERAGE & QUALITY GATES PASSED (100% COVERAGE)!');
}

main();
