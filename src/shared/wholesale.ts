/**
 * Shroom Bros UK — Centralized Wholesale & Bulk Tier Pricing Engine (v2)
 *
 * Single source of truth used by BOTH client UI (Shop, Product Detail, Bag,
 * Wholesale Builder, Checkout) and server (POST /api/orders, Proforma Invoices).
 *
 * Features:
 * - 6-tier calibrated ladder (MOQ 6 units, up to 30% OFF at 100+ units)
 * - Mix-and-match whole-cart unit counting (tierCountingMode: 'wholeCart')
 * - Integer pence math (zero floating-point drift)
 * - Best-of sale interaction (stackWithSale: false by default)
 */

export interface WholesaleTier {
  id: 'retail' | 'bulk-1' | 'bulk-2' | 'bulk-3' | 'bulk-4' | 'bulk-5';
  label: string;
  badge?: 'Most Popular' | 'Best Value';
  minQty: number;
  maxQty: number | null;
  discountPercent: number;
}

export const WHOLESALE_CONFIG = {
  enabled: true,
  moq: 6,
  maxLineQty: 500,
  tierCountingMode: 'wholeCart' as 'perProduct' | 'perCategory' | 'wholeCart',
  stackWithSale: false,
  invoiceValidityDays: 7,
  invoicePrefix: 'PI',
  tiers: [
    { id: 'retail', label: 'Retail', minQty: 1, maxQty: 5, discountPercent: 0 },
    { id: 'bulk-1', label: 'Bulk 1', minQty: 6, maxQty: 11, discountPercent: 10 },
    { id: 'bulk-2', label: 'Bulk 2', minQty: 12, maxQty: 24, discountPercent: 15 },
    {
      id: 'bulk-3',
      label: 'Bulk 3',
      badge: 'Most Popular',
      minQty: 25,
      maxQty: 49,
      discountPercent: 20,
    },
    { id: 'bulk-4', label: 'Bulk 4', minQty: 50, maxQty: 99, discountPercent: 25 },
    {
      id: 'bulk-5',
      label: 'Bulk 5',
      badge: 'Best Value',
      minQty: 100,
      maxQty: null,
      discountPercent: 30,
    },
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

export function getTopTierDiscountPercent(): number {
  const last = WHOLESALE_CONFIG.tiers[WHOLESALE_CONFIG.tiers.length - 1];
  return last ? last.discountPercent : 0;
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
  const safeQty = Math.max(0, Math.floor(qty));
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
  effectiveTierQty: number
): {
  unitPricePence: number;
  regularUnitPricePence: number;
  tier: WholesaleTier;
  appliedDiscountPercent: number;
} {
  const tier = getTierForQty(effectiveTierQty);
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

  // Best-of rule: never charge more than existing sale price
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
  qty: number,
  effectiveTierQtyOverride?: number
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
  const tierQty =
    effectiveTierQtyOverride !== undefined
      ? Math.max(safeQty, Math.floor(effectiveTierQtyOverride))
      : safeQty;
  const calc = getWholesaleUnitPricePence(basePriceGbp, salePriceGbp, tierQty);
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
