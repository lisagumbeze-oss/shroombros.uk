import crypto from 'crypto';

export interface PriceCutConfig {
  mode: 'permanent' | 'scheduled';
  minPercent: number;
  maxPercent: number;
  stepPercent: number;
  distribution: 'uniform' | 'marginWeighted';
  seed: string;
  marginFloorPercent: number;
  rounding: {
    strategy: 'storeDefault' | 'plain';
    endings: string[];
    increment: number;
  };
  onSaleProducts: 'adjustBoth' | 'skip';
  groupBy: 'productId';
  excludeCategories: string[];
  excludeProducts: string[];
  minimumPrice: number;
  showPriceDropBadge: boolean;
  showStrikethrough: boolean;
}

/**
 * Deterministic seeded percent in [minPercent, maxPercent] stepped by stepPercent.
 * Identical across every visitor, session, variant, and re-run for the same groupKey.
 */
export function computeDeterministicPercent(
  seed: string,
  groupKey: string,
  minPercent: number,
  maxPercent: number,
  stepPercent: number
): number {
  const hash = crypto.createHash('sha256').update(`${seed}::${groupKey}`).digest();
  // Read unsigned 32-bit int -> uniform [0, 1)
  const intVal = hash.readUInt32BE(0);
  const u = intVal / 0xffffffff;
  const steps = Math.round((maxPercent - minPercent) / stepPercent);
  const pickedStep = Math.min(steps, Math.max(0, Math.round(u * steps)));
  return Number((minPercent + pickedStep * stepPercent).toFixed(2));
}

/**
 * Integer-pence price reduction with store-default rounding (.00 / .99) that
 * strictly keeps the effective reduction inside [minPercent, maxPercent].
 */
export function computeReducedPriceGbp(
  originalGbp: number,
  targetPercent: number,
  config: PriceCutConfig
): { newPriceGbp: number; effectivePercent: number } {
  const origPence = Math.round(originalGbp * 100);
  const minPence = Math.max(100, Math.round(config.minimumPrice * 100));
  const rawNewPence = Math.max(minPence, Math.round(origPence * (1 - targetPercent / 100)));

  let bestPence = rawNewPence;
  const isEffectiveInRange = (p: number) => {
    if (p < minPence || p >= origPence) return false;
    const eff = ((origPence - p) / origPence) * 100;
    return eff >= config.minPercent - 0.001 && eff <= config.maxPercent + 0.001;
  };

  if (config.rounding.strategy === 'storeDefault' && config.rounding.endings.length > 0) {
    const basePounds = Math.floor(rawNewPence / 100);
    const candidates: number[] = [];
    for (const poundDelta of [-1, 0, 1]) {
      const pnd = basePounds + poundDelta;
      if (pnd < 1) continue;
      for (const ending of config.rounding.endings) {
        const cents = Math.round(Number(ending) * 100);
        if (Number.isFinite(cents)) {
          candidates.push(pnd * 100 + cents);
        }
      }
    }
    const valid = candidates.filter(isEffectiveInRange);
    if (valid.length > 0) {
      // Pick closest valid ending to rawNewPence
      valid.sort((a, b) => Math.abs(a - rawNewPence) - Math.abs(b - rawNewPence));
      bestPence = valid[0];
    }
  }

  const effectivePercent = Number((((origPence - bestPence) / origPence) * 100).toFixed(2));
  return {
    newPriceGbp: Number((bestPence / 100).toFixed(2)),
    effectivePercent,
  };
}
