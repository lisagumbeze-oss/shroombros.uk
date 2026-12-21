import React, { useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import { useBag } from '../../context/BagContext';
import { useRouter } from '../../context/RouterContext';
import { SITE_CONFIG } from '../../services/config';
import { formatGbpOrEnquiry, getProductPriceDisplay } from '../../shared/compliance';
import type { PublicProduct } from '../../shared/types';
import { getLowestBulkUnitPriceGbp, getTopTierDiscountPercent } from '../../shared/wholesale';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductCardProps {
  product: PublicProduct;
  showWholesalePricing?: boolean;
}

export function ProductCard({ product, showWholesalePricing = false }: ProductCardProps) {
  const { navigate } = useRouter();
  const { addToBag } = useBag();
  const [justAdded, setJustAdded] = useState(false);

  const primaryImage = product.images[0];
  const priceDisplay = getProductPriceDisplay(product);
  const defaultVariant = product.variants[0];
  const addablePrice =
    defaultVariant?.salePriceGbp ??
    defaultVariant?.priceGbp ??
    product.salePriceGbp ??
    product.priceGbp;
  const canQuickAdd = Boolean(
    defaultVariant && !product.enquiryOnly && addablePrice !== null && addablePrice > 0
  );
  const lowestBulkPrice =
    canQuickAdd && addablePrice !== null
      ? getLowestBulkUnitPriceGbp(
          defaultVariant?.priceGbp ?? addablePrice,
          defaultVariant?.salePriceGbp ?? product.salePriceGbp
        )
      : null;

  const productUrl = `${SITE_CONFIG.domain}/shop/${product.slug}`;
  const whatsappMessage = encodeURIComponent(
    `Hi Shroom Bros UK, I'm interested in "${product.name}" (${priceDisplay.label}) on ${productUrl}. Could you share more details or help me place an order?`
  );
  const whatsappHref = `${SITE_CONFIG.whatsappUrl}?text=${whatsappMessage}`;

  const handleOpen = () => {
    navigate(`/shop/${product.slug}`);
  };

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!canQuickAdd || !defaultVariant) {
      handleOpen();
      return;
    }
    addToBag(product, defaultVariant, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <article className="sb-card-lift group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#eaeaec] bg-white p-3.5 shadow-xs hover:border-forest/40">
      <a
        href={`/shop/${product.slug}`}
        onClick={(e) => {
          e.preventDefault();
          handleOpen();
        }}
        className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#f8f7fa] p-4"
      >
        {priceDisplay.hasSale && (
          <span className="absolute top-2.5 left-2.5 z-10 rounded-full bg-forest px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
            Sale
          </span>
        )}
        {canQuickAdd && (
          <span className="absolute top-2.5 right-2.5 z-10 rounded-full bg-emerald-600/95 px-2 py-0.5 text-[9px] font-extrabold tracking-wide text-white uppercase">
            Bulk -{getTopTierDiscountPercent()}%
          </span>
        )}
        {primaryImage?.url ? (
          <img
            src={primaryImage.url}
            alt={primaryImage.alt || product.name}
            loading="lazy"
            className="max-h-full max-w-full rounded-lg object-contain transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <span className="text-xs text-charcoal-muted">No image</span>
        )}
      </a>

      <div className="mt-3.5 flex min-w-0 flex-1 flex-col justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-bold tracking-wider text-forest uppercase">
            {product.category}
          </p>

          <h3 className="mt-1 line-clamp-2 font-display text-base leading-snug text-[#191919]">
            <a
              href={`/shop/${product.slug}`}
              onClick={(e) => {
                e.preventDefault();
                handleOpen();
              }}
              className="transition-colors hover:text-forest"
            >
              {product.name}
            </a>
          </h3>
        </div>

        <div>
          <div className="mt-2 flex min-w-0 items-center justify-between gap-2 border-t border-[#eaeaec] pt-2.5">
            <div className="flex min-w-0 items-baseline gap-1.5 tabular-nums">
              <span className="truncate text-sm font-extrabold text-[#191919]">
                {showWholesalePricing && lowestBulkPrice !== null
                  ? `From ${formatGbpOrEnquiry(lowestBulkPrice, false)}`
                  : priceDisplay.label}
              </span>
              {!showWholesalePricing && priceDisplay.hasSale && priceDisplay.strikePrice !== null && (
                <span className="text-xs text-charcoal-muted line-through">
                  {formatGbpOrEnquiry(priceDisplay.strikePrice, false)}
                </span>
              )}
            </div>

            {priceDisplay.variantCount > 1 ? (
              <span className="shrink-0 rounded-full bg-[#fdf3f9] px-2 py-0.5 text-[10px] font-bold text-forest">
                {priceDisplay.variantCount} options
              </span>
            ) : (
              <span className="min-w-0 truncate font-mono text-[10px] text-charcoal-muted tabular-nums">
                {product.sku}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickAdd}
              className={`sb-btn-press inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold ${
                justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-forest text-white hover:bg-forest-deep'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Order or enquire about ${product.name} on WhatsApp`}
              title={`Ask about ${product.name} on WhatsApp`}
              className="sb-btn-press inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#25D366]/50 bg-[#f2fbf5] text-[#25D366] hover:border-[#25D366] hover:bg-[#25D366] hover:text-white"
            >
              <WhatsAppIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
