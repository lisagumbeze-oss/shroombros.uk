/**
 * Shroom Bros UK — Centralized Seasonal Promo Engine
 *
 * Single source of truth used by BOTH client UI (Deals page, Homepage strip,
 * BagDrawer, Checkout) and server (POST /api/orders).
 *
 * Automatically activates and deactivates based on real UK UTC/GMT timestamps.
 * Uses integer pence math and enforces margin guardrails (best-of with bulk tiers).
 */

export interface SpendAndSaveTier {
  id: string;
  minSpendGbp: number;
  discountGbp: number;
  label: string;
}

export interface SeasonalCampaignConfig {
  id: string;
  enabled: boolean;
  name: string;
  shortBadge: string;
  headline: string;
  subheadline: string;
  startsAtIso: string;
  endsAtIso: string;
  timezoneLabel: string;
  spendTiers: readonly SpendAndSaveTier[];
  nextCampaignTeaser: string;
}

export const ACTIVE_SEASONAL_CAMPAIGN: SeasonalCampaignConfig = {
  id: 'winter-festive-2026',
  enabled: true,
  name: 'Winter & Boxing Day Event',
  shortBadge: 'Winter Deals',
  headline: 'Save Up to £35 Automatically This Winter',
  subheadline:
    'Spend £250+ for £15 OFF or £400+ for £35 OFF automatically at checkout — plus Free UK Shipping over £500 and an extra 5% OFF with Crypto.',
  startsAtIso: '2026-12-21T00:00:00Z',
  endsAtIso: '2027-01-03T23:59:59Z',
  timezoneLabel: 'GMT (UK)',
  spendTiers: [
    { id: 'winter-t1', minSpendGbp: 250, discountGbp: 15, label: '£15 OFF (£250+)' },
    { id: 'winter-t2', minSpendGbp: 400, discountGbp: 35, label: '£35 OFF (£400+)' },
  ],
  nextCampaignTeaser: 'New Year Wellness & Microdose Reset begins 4 January 2027.',
};

export function isSeasonalPromoActive(nowMs = Date.now()): boolean {
  if (typeof process !== 'undefined' && process.env?.PROMO_ENGINE_ENABLED === 'false') {
    return false;
  }
  if (!ACTIVE_SEASONAL_CAMPAIGN.enabled) return false;
  const start = Date.parse(ACTIVE_SEASONAL_CAMPAIGN.startsAtIso);
  const end = Date.parse(ACTIVE_SEASONAL_CAMPAIGN.endsAtIso);
  return nowMs >= start && nowMs <= end;
}

export function getSeasonalCountdown(nowMs = Date.now()): {
  active: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const active = isSeasonalPromoActive(nowMs);
  const end = Date.parse(ACTIVE_SEASONAL_CAMPAIGN.endsAtIso);
  const remainingMs = Math.max(0, end - nowMs);
  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { active, days, hours, minutes, seconds };
}

export function calculateSeasonalPromoDiscount(
  subtotalGbp: number,
  options?: { hasBulkTierDiscount?: boolean; nowMs?: number }
): {
  active: boolean;
  campaignName: string;
  discountGbp: number;
  appliedLabel: string | null;
  nextTier: SpendAndSaveTier | null;
  remainingForNextTierGbp: number;
  suppressedByBulkTier: boolean;
} {
  const nowMs = options?.nowMs ?? Date.now();
  const active = isSeasonalPromoActive(nowMs);
  const campaignName = ACTIVE_SEASONAL_CAMPAIGN.name;

  if (!active || subtotalGbp <= 0) {
    return {
      active,
      campaignName,
      discountGbp: 0,
      appliedLabel: null,
      nextTier: active ? ACTIVE_SEASONAL_CAMPAIGN.spendTiers[0] ?? null : null,
      remainingForNextTierGbp:
        active && ACTIVE_SEASONAL_CAMPAIGN.spendTiers[0]
          ? Math.max(0, ACTIVE_SEASONAL_CAMPAIGN.spendTiers[0].minSpendGbp - subtotalGbp)
          : 0,
      suppressedByBulkTier: false,
    };
  }

  // Margin guardrail: do not stack seasonal spend-and-save on top of wholesale bulk tier discounts
  if (options?.hasBulkTierDiscount) {
    return {
      active: true,
      campaignName,
      discountGbp: 0,
      appliedLabel: null,
      nextTier: null,
      remainingForNextTierGbp: 0,
      suppressedByBulkTier: true,
    };
  }

  const subtotalPence = Math.round(subtotalGbp * 100);
  let matched: SpendAndSaveTier | null = null;
  let nextTier: SpendAndSaveTier | null = null;

  for (const tier of ACTIVE_SEASONAL_CAMPAIGN.spendTiers) {
    if (subtotalPence >= Math.round(tier.minSpendGbp * 100)) {
      matched = tier;
    } else if (!nextTier) {
      nextTier = tier;
    }
  }

  const discountGbp = matched ? matched.discountGbp : 0;
  const remainingForNextTierGbp = nextTier
    ? Math.max(0, Math.round((nextTier.minSpendGbp - subtotalGbp) * 100) / 100)
    : 0;

  return {
    active: true,
    campaignName,
    discountGbp,
    appliedLabel: matched ? `${campaignName}: ${matched.label}` : null,
    nextTier,
    remainingForNextTierGbp,
    suppressedByBulkTier: false,
  };
}
