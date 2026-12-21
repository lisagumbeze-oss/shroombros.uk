import assert from 'node:assert/strict';
import {
  getLineTotalGbp,
  getLowestBulkUnitPriceGbp,
  getNextTier,
  getTierForQty,
  getTopTierDiscountPercent,
} from './wholesale.ts';

// 1. 6-tier boundary checks (MOQ 6, up to 30% OFF)
assert.equal(getTierForQty(1).discountPercent, 0);
assert.equal(getTierForQty(5).discountPercent, 0);
assert.equal(getTierForQty(6).discountPercent, 10);
assert.equal(getTierForQty(11).discountPercent, 10);
assert.equal(getTierForQty(12).discountPercent, 15);
assert.equal(getTierForQty(24).discountPercent, 15);
assert.equal(getTierForQty(25).discountPercent, 20);
assert.equal(getTierForQty(49).discountPercent, 20);
assert.equal(getTierForQty(50).discountPercent, 25);
assert.equal(getTierForQty(99).discountPercent, 25);
assert.equal(getTierForQty(100).discountPercent, 30);
assert.equal(getTierForQty(500).discountPercent, 30);
assert.equal(getTopTierDiscountPercent(), 30);

// 2. Integer pence precision & savings
const t1 = getLineTotalGbp(35, null, 6);
assert.equal(t1.unitPriceGbp, 31.5);
assert.equal(t1.lineTotalGbp, 189);
assert.equal(t1.savingsGbp, 21);
assert.equal(t1.discountPercent, 10);

const t5 = getLineTotalGbp(100, null, 100);
assert.equal(t5.unitPriceGbp, 70);
assert.equal(t5.lineTotalGbp, 7000);
assert.equal(t5.savingsGbp, 3000);

// 3. Mix-and-match whole-cart tier counting (3 units of item A in a 25-unit cart -> 20% OFF)
const mixMatch = getLineTotalGbp(50, null, 3, 25);
assert.equal(mixMatch.unitPriceGbp, 40);
assert.equal(mixMatch.lineTotalGbp, 120);
assert.equal(mixMatch.savingsGbp, 30);
assert.equal(mixMatch.discountPercent, 20);

// 4. Sale-price interaction (best-of, never charges more than sale price, no stacking)
const onSaleLowQty = getLineTotalGbp(100, 80, 6);
assert.equal(onSaleLowQty.unitPriceGbp, 80); // 10% off £100 = £90, sale £80 is lower -> keeps £80
assert.equal(onSaleLowQty.discountPercent, 0);

const onSaleHighQty = getLineTotalGbp(100, 80, 100);
assert.equal(onSaleHighQty.unitPriceGbp, 70); // 30% off £100 = £70 < sale £80 -> uses £70

// 5. Next tier nudge
assert.deepEqual(getNextTier(4), {
  needed: 2,
  nextTier: { id: 'bulk-1', label: 'Bulk 1', minQty: 6, maxQty: 11, discountPercent: 10 },
});
assert.equal(getNextTier(100), null);
assert.equal(getLowestBulkUnitPriceGbp(100, null), 70);

console.log('All wholesale v2 (6-tier + mix-and-match) pricing engine tests passed!');
