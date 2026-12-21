import fs from 'fs';
import path from 'path';

interface PlannedInternalLink {
  target: string;
  anchor: string;
  isExact: boolean;
}

interface PlannedOutboundLink {
  id: string;
  url: string;
  anchor: string;
}

interface PageLinkPlan {
  path: string;
  contextualLinks: PlannedInternalLink[];
  relatedLinks: PlannedInternalLink[];
  outboundLinks: PlannedOutboundLink[];
}

interface LinkPlanOutput {
  hash: string;
  mode: string;
  excludedPaths: string[];
  pages: Record<string, PageLinkPlan>;
}

const ROOT = process.cwd();
const PLAN_PATH = path.join(ROOT, 'seo', 'link-plan.json');
const KEYWORDS_PATH = path.join(ROOT, 'seo', 'keywords.json');
const OUTBOUND_PATH = path.join(ROOT, 'seo', 'outbound-sources.json');

async function main() {
  const liveOutbound = process.argv.includes('--live-outbound');
  const plan = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8')) as LinkPlanOutput;
  const keywords = JSON.parse(fs.readFileSync(KEYWORDS_PATH, 'utf8')) as {
    keywords: Array<{ keyword: string; variants: string[]; target: string }>;
  };
  const outboundRegistry = JSON.parse(fs.readFileSync(OUTBOUND_PATH, 'utf8')) as {
    sources: Array<{ id: string; url: string; anchor: string; status: number }>;
  };

  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Keyword registry set + cannibalization check
  const allRegistryAnchors = new Set<string>();
  const anchorToTarget = new Map<string, string>();
  for (const k of keywords.keywords) {
    for (const phrase of [k.keyword, ...k.variants]) {
      const norm = phrase.trim().toLowerCase();
      allRegistryAnchors.add(norm);
      const existing = anchorToTarget.get(norm);
      if (existing && existing !== k.target) {
        errors.push(`Cannibalization: "${phrase}" maps to both ${existing} and ${k.target}`);
      }
      anchorToTarget.set(norm, k.target);
    }
  }

  // 2. Concrete pages (exclude wildcard templates from graph reachability)
  const concretePages = Object.values(plan.pages).filter((p) => !p.path.includes(':'));
  const concreteSet = new Set(concretePages.map((p) => p.path));

  const inboundCounts = new Map<string, number>();
  for (const p of concretePages) inboundCounts.set(p.path, 0);

  const targetExactStats = new Map<string, { exact: number; total: number }>();

  for (const page of Object.values(plan.pages)) {
    const allInternal = [...page.contextualLinks, ...page.relatedLinks];
    const seenTargets = new Set<string>();

    // Caps checks
    if (page.contextualLinks.length < 8 || page.contextualLinks.length > 15) {
      errors.push(`${page.path}: contextualLinks=${page.contextualLinks.length} (expected 8..15)`);
    }
    if (page.relatedLinks.length < 3 || page.relatedLinks.length > 6) {
      errors.push(`${page.path}: relatedLinks=${page.relatedLinks.length} (expected 3..6)`);
    }
    if (page.outboundLinks.length < 2 || page.outboundLinks.length > 3) {
      errors.push(`${page.path}: outboundLinks=${page.outboundLinks.length} (expected 2..3)`);
    }

    for (const link of allInternal) {
      if (link.target === page.path) {
        errors.push(`${page.path}: self-link detected`);
      }
      if (plan.excludedPaths.includes(link.target)) {
        errors.push(`${page.path}: links to excluded/noindex path ${link.target}`);
      }
      if (seenTargets.has(link.target)) {
        errors.push(`${page.path}: duplicate internal link to ${link.target}`);
      }
      seenTargets.add(link.target);

      const normAnchor = link.anchor.trim().toLowerCase();
      if (!allRegistryAnchors.has(normAnchor)) {
        errors.push(`${page.path}: anchor "${link.anchor}" is not in seo/keywords.json`);
      }
      if (anchorToTarget.get(normAnchor) !== link.target) {
        errors.push(
          `${page.path}: anchor "${link.anchor}" points to ${link.target} instead of canonical ${anchorToTarget.get(normAnchor)}`
        );
      }

      if (!page.path.includes(':') && concreteSet.has(link.target)) {
        inboundCounts.set(link.target, (inboundCounts.get(link.target) ?? 0) + 1);
      }

      const stat = targetExactStats.get(link.target) ?? { exact: 0, total: 0 };
      stat.total += 1;
      if (link.isExact) stat.exact += 1;
      targetExactStats.set(link.target, stat);
    }

    // Outbound anchor must NOT reuse target keywords
    for (const out of page.outboundLinks) {
      if (!out.url.startsWith('https://')) {
        errors.push(`${page.path}: non-HTTPS outbound URL ${out.url}`);
      }
      if (allRegistryAnchors.has(out.anchor.trim().toLowerCase())) {
        errors.push(`${page.path}: outbound anchor "${out.anchor}" reuses a target keyword`);
      }
    }
  }

  // 3. BFS Reachability from '/'
  const depthFromHome = new Map<string, number>([['/', 0]]);
  const queue: string[] = ['/'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curDepth = depthFromHome.get(cur)!;
    const node = plan.pages[cur];
    if (!node) continue;
    for (const link of [...node.contextualLinks, ...node.relatedLinks]) {
      if (concreteSet.has(link.target) && !depthFromHome.has(link.target)) {
        depthFromHome.set(link.target, curDepth + 1);
        queue.push(link.target);
      }
    }
  }

  let maxDepth = 0;
  const orphans: string[] = [];
  for (const p of concretePages) {
    const d = depthFromHome.get(p.path);
    if (d === undefined) {
      orphans.push(p.path);
      errors.push(`Unreachable orphan page from /: ${p.path}`);
    } else {
      if (d > maxDepth) maxDepth = d;
      if (d > 3) errors.push(`Click depth > 3 from /: ${p.path} (depth=${d})`);
    }
    const inbound = inboundCounts.get(p.path) ?? 0;
    if (inbound < 3) {
      errors.push(`Low inbound count (< 3): ${p.path} has ${inbound} inbound links`);
    }
  }

  // 4. Exact-match anchor ratio check (flag > 50%)
  for (const [target, stat] of targetExactStats.entries()) {
    const ratio = stat.total > 0 ? stat.exact / stat.total : 0;
    if (stat.total >= 2 && ratio > 0.5) {
      warnings.push(`Exact-match share > 50% for ${target}: ${(ratio * 100).toFixed(0)}% (${stat.exact}/${stat.total})`);
    }
  }

  // 5. Optional live outbound HTTP verification
  let outboundChecked = 0;
  if (liveOutbound) {
    for (const src of outboundRegistry.sources) {
      outboundChecked++;
      try {
        const res = await fetch(src.url, {
          method: 'GET',
          redirect: 'follow',
          headers: { 'User-Agent': 'Mozilla/5.0 Chrome/126.0.0.0' },
        });
        if (res.status !== 200) {
          errors.push(`Outbound source returned HTTP ${res.status}: ${src.url}`);
        }
      } catch (err) {
        errors.push(`Outbound source failed: ${src.url} (${err instanceof Error ? err.message : String(err)})`);
      }
    }
  }

  console.log('\n=== PHASE 7 INTERNAL LINKING VALIDATION REPORT ===');
  console.log({
    mode: plan.mode,
    hash: plan.hash,
    concretePagesChecked: concretePages.length,
    maxClickDepthFromHome: maxDepth,
    orphanPages: orphans.length,
    minInboundLinks: Math.min(...inboundCounts.values()),
    outboundSourcesInRegistry: outboundRegistry.sources.length,
    liveOutboundChecked: outboundChecked,
    warnings: warnings.length,
    errors: errors.length,
  });

  if (warnings.length > 0) {
    console.warn('Warnings:\n - ' + warnings.join('\n - '));
  }
  if (errors.length > 0) {
    console.error('Errors:\n - ' + errors.join('\n - '));
    process.exit(1);
  }
  console.log('ALL INTERNAL LINKING & OUTBOUND CHECKS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
