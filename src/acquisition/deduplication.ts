import type {
  DeduplicationFieldDiff,
  DuplicateCandidateMatch,
  NormalisedStagedProduct,
} from './types.ts';

export interface DeduplicationComparable {
  id?: string;
  originalSourceRef: string;
  productName: string;
  normalizedName: string;
  brand: string;
  proposedSku: string;
  supplierProductRef: string;
  primaryCategory: string;
  proposedGbpPrice: number | null;
  supplierName: string;
  variants: Array<{
    sku: string;
    variantName: string;
    optionValues: Record<string, string>;
  }>;
}

function tokenJaccard(a: string, b: string): number {
  const setA = new Set(a.split(/\s+/).filter((t) => t.length > 1));
  const setB = new Set(b.split(/\s+/).filter((t) => t.length > 1));
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = new Set([...setA, ...setB]).size;
  return intersection / union;
}

export function buildFieldDiffs(
  primary: DeduplicationComparable,
  candidate: DeduplicationComparable
): DeduplicationFieldDiff[] {
  const diffs: DeduplicationFieldDiff[] = [];
  const pairs: Array<[string, string, string]> = [
    ['productName', primary.productName, candidate.productName],
    ['brand', primary.brand || '(none)', candidate.brand || '(none)'],
    ['proposedSku', primary.proposedSku, candidate.proposedSku],
    ['supplierProductRef', primary.supplierProductRef || '(none)', candidate.supplierProductRef || '(none)'],
    ['supplierName', primary.supplierName || '(none)', candidate.supplierName || '(none)'],
    ['primaryCategory', primary.primaryCategory, candidate.primaryCategory],
    [
      'proposedGbpPrice',
      primary.proposedGbpPrice !== null ? `£${primary.proposedGbpPrice.toFixed(2)}` : 'MISSING',
      candidate.proposedGbpPrice !== null ? `£${candidate.proposedGbpPrice.toFixed(2)}` : 'MISSING',
    ],
    [
      'variantCount',
      String(primary.variants.length),
      String(candidate.variants.length),
    ],
  ];

  for (const [field, pVal, cVal] of pairs) {
    if (pVal !== cVal) {
      diffs.push({ field, primaryValue: pVal, candidateValue: cVal });
    }
  }
  return diffs;
}

/**
 * Evaluates whether two distinct staged records (`originalSourceRef` differs)
 * represent a possible duplicate match without discarding either source record.
 */
export function evaluateDuplicatePair(
  primary: DeduplicationComparable,
  candidate: DeduplicationComparable
): DuplicateCandidateMatch | null {
  if (primary.originalSourceRef === candidate.originalSourceRef) {
    return null;
  }

  const reasons: string[] = [];
  let score = 0;

  if (primary.proposedSku && candidate.proposedSku && primary.proposedSku === candidate.proposedSku) {
    reasons.push('SKU');
    score += 45;
  }

  if (
    primary.supplierProductRef &&
    candidate.supplierProductRef &&
    primary.supplierProductRef.toLowerCase() === candidate.supplierProductRef.toLowerCase()
  ) {
    reasons.push('SUPPLIER_REFERENCE');
    score += 40;
  }

  const nameSimilarity = tokenJaccard(primary.normalizedName, candidate.normalizedName);
  if (primary.normalizedName === candidate.normalizedName) {
    reasons.push('NORMALIZED_NAME_EXACT');
    score += 40;
  } else if (nameSimilarity >= 0.6) {
    reasons.push('NORMALIZED_NAME_SIMILAR');
    score += Math.round(nameSimilarity * 30);
  }

  if (
    primary.brand &&
    candidate.brand &&
    primary.brand.toLowerCase() === candidate.brand.toLowerCase() &&
    reasons.length > 0
  ) {
    reasons.push('BRAND');
    score += 15;
  }

  const primaryVariantSkus = new Set(primary.variants.map((v) => v.sku).filter(Boolean));
  const sharedVariantSku = candidate.variants.some((v) => primaryVariantSkus.has(v.sku));
  if (sharedVariantSku) {
    reasons.push('VARIANT_SKU');
    score += 35;
  }

  const primaryAttrTokens = new Set(
    primary.variants.flatMap((v) => Object.values(v.optionValues).map((val) => val.toLowerCase()))
  );
  const sharedVariantAttr = candidate.variants.some((v) =>
    Object.values(v.optionValues).some((val) => primaryAttrTokens.has(val.toLowerCase()))
  );
  if (sharedVariantAttr && nameSimilarity >= 0.5) {
    reasons.push('VARIANT_ATTRIBUTES');
    score += 10;
  }

  if (reasons.length === 0 || score < 35) {
    return null;
  }

  return {
    primarySourceRef: primary.originalSourceRef,
    candidateSourceRef: candidate.originalSourceRef,
    matchReasons: reasons,
    confidenceScore: Math.min(100, score),
    fieldDiffs: buildFieldDiffs(primary, candidate),
  };
}

export function detectDuplicatesInBatch(
  incoming: NormalisedStagedProduct,
  existingRecords: DeduplicationComparable[]
): Array<{ existing: DeduplicationComparable; match: DuplicateCandidateMatch }> {
  const matches: Array<{ existing: DeduplicationComparable; match: DuplicateCandidateMatch }> = [];
  for (const existing of existingRecords) {
    const match = evaluateDuplicatePair(existing, incoming);
    if (match) {
      matches.push({ existing, match });
    }
  }
  return matches;
}
