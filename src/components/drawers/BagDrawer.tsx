import React, { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useBag } from '../../context/BagContext';
import { useRouter } from '../../context/RouterContext';
import { formatGbp } from '../../shared/compliance';
import { serializeCartItemsParam } from '../../shared/contactChannels';
import { calculateSeasonalPromoDiscount } from '../../shared/seasonalPromo';
import { getNextTier } from '../../shared/wholesale';
import { ContactIconRow } from '../ui/ContactIcons';
import { MediaFrame } from '../ui/MediaFrame';

export function BagDrawer() {
  const {
    items,
    subtotalGbp,
    totalBulkSavingsGbp,
    minimumOrderGbp,
    meetsMinimumOrder,
    remainingForMinimumOrderGbp,
    isBagOpen,
    closeBag,
    updateQuantity,
    removeItem,
    clearBag,
  } = useBag();
  const { navigate } = useRouter();

  useEffect(() => {
    if (!isBagOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeBag();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBagOpen, closeBag]);

  if (!isBagOpen) return null;

  return (
    <div
      className="sb-backdrop-in fixed inset-0 z-50 flex justify-end bg-charcoal/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div className="sb-drawer-right-in flex h-full w-full max-w-md flex-col border-l border-charcoal/15 bg-paper shadow-2xl">
        <div className="flex items-center justify-between border-b border-charcoal/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={closeBag}
            aria-label="Close shopping bag"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-charcoal-muted hover:bg-cream-surface hover:text-charcoal"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-charcoal/10 bg-cream-surface px-6 py-3 text-xs leading-relaxed text-charcoal-muted">
          Minimum order value is <strong className="text-forest">{formatGbp(minimumOrderGbp)}</strong>.
          Spend over <strong className="text-charcoal">£500.00</strong> for free tracked UK Priority delivery.{' '}
          <strong className="text-emerald-700">Save 5% with Crypto at checkout.</strong>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <p className="font-display text-lg font-medium text-charcoal">Your demo bag is empty</p>
              <p className="mt-2 max-w-xs text-sm text-charcoal-muted">
                Browse the non-controlled botanical lifestyle merchandise to test variant selection
                and bag state.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeBag();
                  navigate('/shop');
                }}
                className="mt-6 rounded-md bg-forest px-5 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forest-deep"
              >
                Explore Demo Catalogue
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-charcoal/10">
              {items.map((item) => (
                <li key={item.sku} className="flex items-start gap-4 py-4">
                  <div className="w-24 shrink-0 self-start overflow-hidden rounded-md border border-charcoal/10">
                    <MediaFrame src={item.imageUrl} alt={item.imageAlt} aspect="4:3" />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <a
                          href={`/shop/${item.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            closeBag();
                            navigate(`/shop/${item.slug}`);
                          }}
                          className="truncate font-display text-sm font-semibold text-charcoal hover:text-forest"
                        >
                          {item.name}
                        </a>
                        <button
                          type="button"
                          onClick={() => removeItem(item.sku)}
                          aria-label={`Remove ${item.name}`}
                          className="text-charcoal-muted hover:text-charcoal"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-charcoal-muted">
                        {item.variantLabel} · <span className="font-mono">{item.sku}</span>
                      </p>
                      {item.discountPercent > 0 ? (
                        <p className="mt-1 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          {item.tierLabel}: {item.discountPercent}% OFF (-{formatGbp(item.savingsGbp)})
                        </p>
                      ) : (
                        (() => {
                          const next = getNextTier(item.quantity);
                          return next ? (
                            <p className="mt-1 text-[10px] font-medium text-forest">
                              Add {next.needed} more for {next.nextTier.discountPercent}% bulk off
                            </p>
                          ) : null;
                        })()
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-md border border-charcoal/15 bg-cream">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.sku, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-charcoal hover:bg-cream-surface"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="w-8 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.sku, item.quantity + 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-charcoal hover:bg-cream-surface"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-charcoal tabular-nums">
                        {formatGbp(item.unitPriceGbp * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-charcoal/10 bg-cream px-6 py-5">
            <div className="mb-3 rounded-lg border border-ochre/20 bg-paper p-3">
              <div className="flex items-center justify-between text-xs">
                <span className={meetsMinimumOrder ? 'font-semibold text-forest' : 'text-ochre'}>
                  {meetsMinimumOrder
                    ? `Minimum order of ${formatGbp(minimumOrderGbp)} met`
                    : `Add ${formatGbp(remainingForMinimumOrderGbp)} more to meet the ${formatGbp(minimumOrderGbp)} minimum order`}
                </span>
                <span className="font-mono text-[11px] text-charcoal-muted tabular-nums">
                  {Math.min(100, Math.round((subtotalGbp / minimumOrderGbp) * 100))}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cream-surface">
                <div
                  className={`h-full transition-all duration-300 ${
                    meetsMinimumOrder ? 'bg-forest' : 'bg-ochre'
                  }`}
                  style={{ width: `${Math.min(100, (subtotalGbp / minimumOrderGbp) * 100)}%` }}
                />
              </div>
            </div>

            {totalBulkSavingsGbp > 0 && (
              <div className="mb-2 flex items-center justify-between text-xs font-bold text-emerald-700">
                <span>Wholesale Bulk Savings</span>
                <span className="tabular-nums">-{formatGbp(totalBulkSavingsGbp)}</span>
              </div>
            )}

            {(() => {
              const promo = calculateSeasonalPromoDiscount(subtotalGbp, {
                hasBulkTierDiscount: totalBulkSavingsGbp > 0,
              });
              if (!promo.active) return null;
              if (promo.discountGbp > 0 && promo.appliedLabel) {
                return (
                  <div className="mb-2 flex items-center justify-between text-xs font-bold text-forest">
                    <span>{promo.appliedLabel}</span>
                    <span className="tabular-nums">-{formatGbp(promo.discountGbp)}</span>
                  </div>
                );
              }
              if (promo.nextTier && promo.remainingForNextTierGbp > 0) {
                return (
                  <p className="mb-2 rounded-lg bg-[#fdf3f9] px-2.5 py-1.5 text-[11px] font-semibold text-forest">
                    Add {formatGbp(promo.remainingForNextTierGbp)} more for{' '}
                    <strong>£{promo.nextTier.discountGbp} OFF</strong> ({promo.campaignName})!
                  </p>
                );
              }
              return null;
            })()}

            <div className="flex items-center justify-between text-sm">
              <span className="text-charcoal-muted">Subtotal (GBP)</span>
              <span className="text-base font-semibold text-charcoal tabular-nums">
                {formatGbp(subtotalGbp)}
              </span>
            </div>
            <p className="mt-2 text-xs text-charcoal-muted">
              {meetsMinimumOrder
                ? `Your bag meets the ${formatGbp(minimumOrderGbp)} minimum order. Proceed to checkout to complete your UK delivery details.`
                : `Orders must be at least ${formatGbp(minimumOrderGbp)} before proceeding to checkout.`}
            </p>
            <div className="mt-4 flex gap-3">
              {meetsMinimumOrder ? (
                <button
                  type="button"
                  onClick={() => {
                    closeBag();
                    navigate('/checkout');
                  }}
                  className="flex-1 rounded-md bg-forest px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-forest-deep"
                >
                  Proceed to Checkout
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="flex-1 cursor-not-allowed rounded-md bg-charcoal/15 px-4 py-2.5 text-sm font-medium text-charcoal/55"
                >
                  Minimum Order {formatGbp(minimumOrderGbp)} Required
                </button>
              )}
              <button
                type="button"
                onClick={clearBag}
                className="rounded-md border border-charcoal/20 px-4 py-2.5 text-sm font-medium text-charcoal hover:bg-cream-surface"
              >
                Clear
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-charcoal/10 pt-3">
              <span className="text-xs font-semibold text-charcoal-muted">
                Need help with your order?
              </span>
              <ContactIconRow
                variant="card"
                location="cart"
                pageType="bag_drawer"
                params={{ ctx: 'cart', items: serializeCartItemsParam(items) }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
