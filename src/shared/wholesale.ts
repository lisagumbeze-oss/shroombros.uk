/**
 * Shroom Bros UK — Centralized Wholesale & Bulk Tier Pricing Engine
 *
 * Single source of truth used by BOTH client UI (Shop, Product Detail, Bag,
 * Wholesale Builder, Checkout) and server (POST /api/orders).
 *
 * Uses integer pence math to avoid floating-point rounding drift.
 */

export interface WholesaleTier {
  id: 'retail' | 'bulk-1' | 'bulk-2' | 'bulk-3';
  label: string;
  minQty: number;
  maxQty: number | null;
  discountPercent: number;
}

export const WHOLESALE_CONFIG = {
  enabled: true,
  moq: 10,
  maxLineQty: 500,
  stackWithSale: false,
  tiers: [
    { id: 'retail', label: 'Retail', minQty: 1, maxQty: 9, discountPercent: 0 },
    { id: 'bulk-1', label: 'Bulk Tier 1', minQty: 10, maxQty: 49, discountPercent: 5 },
    { id: 'bulk-2', label: 'Bulk Tier 2', minQty: 50, maxQty: 99, discountPercent: 10 },
    { id: 'bulk-3', label: 'Bulk Tier 3', minQty: 100, maxQty: null, discountPercent: 15 },
  ] as readonly WholesaleTier[],
} as const;

export function toPence(gbp: number): number {
  return Math.round(gbp * 100);
}

export function fromPence(pence: number): number {
  return Math.round(pence) / 100;
}

export function getTiers(): readonly WholesaleTier[] {
  return WHOLESALE_CONFIG.tiers;
}

export function getTierForQty(qty: number): WholesaleTier {
  const safeQty = Math.max(1, Math.floor(qty));
  for (let i = WHOLESALE_CONFIG.tiers.length - 1; i >= 0; i--) {
    const tier = WHOLESALE_CONFIG.tiers[i];
    if (safeQty >= tier.minQty) {
      return tier;
    }
  }
  return WHOLESALE_CONFIG.tiers[0];
}

export function getNextTier(qty: number): {
  needed: number;
  nextTier: WholesaleTier;
} | null {
  const safeQty = Math.max(1, Math.floor(qty));
  for (const tier of WHOLESALE_CONFIG.tiers) {
    if (tier.minQty > safeQty && tier.discountPercent > 0) {
      return {
        needed: tier.minQty - safeQty,
        nextTier: tier,
      };
    }
  }
  return null;
}

export function getWholesaleUnitPricePence(
  basePriceGbp: number,
  salePriceGbp: number | null | undefined,
  qty: number
): {
  unitPricePence: number;
  regularUnitPricePence: number;
  tier: WholesaleTier;
  appliedDiscountPercent: number;
} {
  const tier = getTierForQty(qty);
  const basePence = Math.max(0, toPence(basePriceGbp));
  const salePence =
    typeof salePriceGbp === 'number' && Number.isFinite(salePriceGbp) && salePriceGbp > 0
      ? toPence(salePriceGbp)
      : null;

  const effectiveRetailPence = salePence !== null && salePence < basePence ? salePence : basePence;

  if (!WHOLESALE_CONFIG.enabled || tier.discountPercent <= 0) {
    return {
      unitPricePence: effectiveRetailPence,
      regularUnitPricePence: effectiveRetailPence,
      tier,
      appliedDiscountPercent: 0,
    };
  }

  const discountBasePence = WHOLESALE_CONFIG.stackWithSale ? effectiveRetailPence : basePence;
  const tieredPence = Math.round((discountBasePence * (100 - tier.discountPercent)) / 100);

  // Never charge more than the existing sale price
  const finalUnitPence = Math.min(effectiveRetailPence, tieredPence);
  const effectiveDiscountPct =
    effectiveRetailPence > 0
      ? Math.round(((effectiveRetailPence - finalUnitPence) / effectiveRetailPence) * 100)
      : 0;

  return {
    unitPricePence: finalUnitPence,
    regularUnitPricePence: effectiveRetailPence,
    tier,
    appliedDiscountPercent: effectiveDiscountPct > 0 ? tier.discountPercent : 0,
  };
}

export function getLineTotalGbp(
  basePriceGbp: number,
  salePriceGbp: number | null | undefined,
  qty: number
): {
  quantity: number;
  unitPriceGbp: number;
  regularUnitPriceGbp: number;
  lineTotalGbp: number;
  regularLineTotalGbp: number;
  savingsGbp: number;
  discountPercent: number;
  tierLabel: string;
} {
  const safeQty = Math.max(1, Math.min(WHOLESALE_CONFIG.maxLineQty, Math.floor(qty)));
  const calc = getWholesaleUnitPricePence(basePriceGbp, salePriceGbp, safeQty);
  const lineTotalPence = calc.unitPricePence * safeQty;
  const regularLineTotalPence = calc.regularUnitPricePence * safeQty;
  const savingsPence = Math.max(0, regularLineTotalPence - lineTotalPence);

  return {
    quantity: safeQty,
    unitPriceGbp: fromPence(calc.unitPricePence),
    regularUnitPriceGbp: fromPence(calc.regularUnitPricePence),
    lineTotalGbp: fromPence(lineTotalPence),
    regularLineTotalGbp: fromPence(regularLineTotalPence),
    savingsGbp: fromPence(savingsPence),
    discountPercent: calc.appliedDiscountPercent,
    tierLabel: calc.tier.label,
  };
}

export function getLowestBulkUnitPriceGbp(
  basePriceGbp: number,
  salePriceGbp: number | null | undefined
): number {
  const maxTier = WHOLESALE_CONFIG.tiers[WHOLESALE_CONFIG.tiers.length - 1];
  const calc = getWholesaleUnitPricePence(basePriceGbp, salePriceGbp, maxTier.minQty);
  return fromPence(calc.unitPricePence);
}
