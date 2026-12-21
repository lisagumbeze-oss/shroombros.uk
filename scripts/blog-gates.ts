export interface GeneratedBlogDraft {
  title: string;
  slug: string;
  metaDescription: string;
  excerpt: string;
  primaryKeyword: string;
  targetPage: string;
  quickAnswer: { question: string; answer: string };
  bodyHtml: string;
  faq: Array<{ question: string; answer: string }>;
  internalLinks: Array<{ href: string; anchor: string }>;
  outboundLinks: Array<{ url: string; anchor: string }>;
  featuredImageUrl: string;
  featuredImageAlt: string;
  claimsToVerify: string[];
}

export interface GateCheckResult {
  passed: boolean;
  wordCount: number;
  failures: string[];
}

const SENSITIVE_CLAIM_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: 'medical cure/treatment claim', re: /\b(cures?|heals?|treats?|prevents?)\s+(depression|anxiety|ptsd|cancer|addiction|adhd|illness|disease)\b/i },
  { label: 'guaranteed health outcome', re: /\b(clinically proven to cure|100%\s+safe|guaranteed\s+healing|medical\s+prescription)\b/i },
  { label: 'dosing prescription', re: /\b(take\s+exactly\s+\d+\s*(mg|g|grams?)\s+(daily|every\s+day|for\s+depression))\b/i },
  { label: 'fabricated study percentage', re: /\b(according\s+to\s+a\s+202[56]\s+study\s+of\s+\d+,?\d*\s+patients|99\.?\d*%\s+of\s+users\s+were\s+cured)\b/i },
];

const EXCLUDED_INTERNAL_PREFIXES = ['/checkout', '/admin'];

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function evaluateBlogQualityGates(
  draft: GeneratedBlogDraft,
  options: {
    minWords?: number;
    maxWords?: number;
    existingSlugs?: Set<string>;
    vettedOutboundDomains?: Set<string>;
  } = {}
): GateCheckResult {
  const minWords = options.minWords ?? 900;
  const maxWords = options.maxWords ?? 2400;
  const failures: string[] = [];

  const plainBody = stripHtml(draft.bodyHtml);
  const fullText = `${draft.title} ${draft.quickAnswer.answer} ${plainBody} ${draft.faq.map((f) => `${f.question} ${f.answer}`).join(' ')}`;
  const wordCount = countWords(plainBody);

  // 1. Claims to verify must be empty
  if (draft.claimsToVerify.length > 0) {
    failures.push(`Unverified claims remain: ${draft.claimsToVerify.join('; ')}`);
  }

  // 2. Sensitive-claims detector (auto-quarantine regulated claims)
  for (const rule of SENSITIVE_CLAIM_PATTERNS) {
    if (rule.re.test(fullText)) {
      failures.push(`Sensitive-claims detector triggered (${rule.label})`);
    }
  }

  // 3. SEO & structure checks
  if (draft.title.trim().length < 25 || draft.title.trim().length > 85) {
    failures.push(`Title length ${draft.title.length} outside 25..85 chars`);
  }
  if (draft.metaDescription.trim().length < 100 || draft.metaDescription.trim().length > 175) {
    failures.push(`Meta description length ${draft.metaDescription.length} outside 100..175 chars`);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug)) {
    failures.push(`Invalid slug format: "${draft.slug}"`);
  }
  if (options.existingSlugs?.has(draft.slug)) {
    failures.push(`Duplicate slug detected: "${draft.slug}"`);
  }
  if (wordCount < minWords || wordCount > maxWords) {
    failures.push(`Body wordCount=${wordCount} outside ${minWords}..${maxWords}`);
  }
  if (!/<h2[\s>]/i.test(draft.bodyHtml)) {
    failures.push('Missing H2 section headings in bodyHtml');
  }

  // 4. Quick Answer & FAQ checks
  const qaWords = countWords(draft.quickAnswer.answer);
  if (!draft.quickAnswer.question.trim().endsWith('?')) {
    failures.push('Quick Answer question must end with "?"');
  }
  if (qaWords < 35 || qaWords > 70) {
    failures.push(`Quick Answer wordCount=${qaWords} outside 35..70`);
  }
  if (draft.faq.length < 3 || draft.faq.length > 6) {
    failures.push(`FAQ count=${draft.faq.length} outside 3..6`);
  }

  // 5. Internal & Outbound link checks
  if (draft.internalLinks.length < 3) {
    failures.push(`Too few internal links (${draft.internalLinks.length}, minimum 3)`);
  }
  for (const link of draft.internalLinks) {
    if (EXCLUDED_INTERNAL_PREFIXES.some((p) => link.href.startsWith(p))) {
      failures.push(`Internal link points to excluded/noindex path: ${link.href}`);
    }
  }
  if (draft.outboundLinks.length < 2 || draft.outboundLinks.length > 3) {
    failures.push(`Outbound link count=${draft.outboundLinks.length} must be 2..3`);
  }
  for (const out of draft.outboundLinks) {
    if (!out.url.startsWith('https://')) {
      failures.push(`Non-HTTPS outbound URL: ${out.url}`);
    }
    if (options.vettedOutboundDomains && options.vettedOutboundDomains.size > 0) {
      try {
        const host = new URL(out.url).hostname.replace(/^www\./, '');
        if (!options.vettedOutboundDomains.has(host)) {
          failures.push(`Outbound URL domain not in vetted registry: ${host}`);
        }
      } catch {
        failures.push(`Malformed outbound URL: ${out.url}`);
      }
    }
  }

  // 6. Featured image & alt text required
  if (!draft.featuredImageUrl.trim()) {
    failures.push('Missing featuredImageUrl');
  }
  if (draft.featuredImageAlt.trim().length < 10) {
    failures.push('Missing descriptive featuredImageAlt');
  }

  return {
    passed: failures.length === 0,
    wordCount,
    failures,
  };
}
