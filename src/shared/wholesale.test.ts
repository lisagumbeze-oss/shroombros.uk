import assert from 'node:assert/strict';
import {
  getLineTotalGbp,
  getLowestBulkUnitPriceGbp,
  getNextTier,
  getTierForQty,
} from './wholesale.ts';

// 1. Tier boundary checks
assert.equal(getTierForQty(1).discountPercent, 0);
assert.equal(getTierForQty(9).discountPercent, 0);
assert.equal(getTierForQty(10).discountPercent, 5);
assert.equal(getTierForQty(49).discountPercent, 5);
assert.equal(getTierForQty(50).discountPercent, 10);
assert.equal(getTierForQty(99).discountPercent, 10);
assert.equal(getTierForQty(100).discountPercent, 15);
assert.equal(getTierForQty(500).discountPercent, 15);

// 2. Integer pence precision & savings
const t1 = getLineTotalGbp(35, null, 10);
assert.equal(t1.unitPriceGbp, 33.25);
assert.equal(t1.lineTotalGbp, 332.5);
assert.equal(t1.savingsGbp, 17.5);
assert.equal(t1.discountPercent, 5);

const t3 = getLineTotalGbp(100, null, 100);
assert.equal(t3.unitPriceGbp, 85);
assert.equal(t3.lineTotalGbp, 8500);
assert.equal(t3.savingsGbp, 1500);

// 3. Sale-price interaction (best-of, never charges more than sale price, no stacking)
const onSaleLowQty = getLineTotalGbp(100, 80, 10);
assert.equal(onSaleLowQty.unitPriceGbp, 80); // 5% off £100 = £95, sale £80 is lower -> keeps £80
assert.equal(onSaleLowQty.discountPercent, 0);

const onSaleHighQty = getLineTotalGbp(100, 90, 100);
assert.equal(onSaleHighQty.unitPriceGbp, 85); // 15% off £100 = £85 < sale £90 -> uses £85

// 4. Next tier nudge
assert.deepEqual(getNextTier(7), {
  needed: 3,
  nextTier: { id: 'bulk-1', label: 'Bulk Tier 1', minQty: 10, maxQty: 49, discountPercent: 5 },
});
assert.equal(getNextTier(100), null);
assert.equal(getLowestBulkUnitPriceGbp(100, null), 85);

console.log('All wholesale pricing engine tests passed!');
