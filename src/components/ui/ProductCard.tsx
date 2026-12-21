import React from 'react';
import { useRouter } from '../../context/RouterContext';
import { formatGbpOrEnquiry, getProductPriceDisplay } from '../../shared/compliance';
import type { PublicProduct } from '../../shared/types';

interface ProductCardProps {
  product: PublicProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate } = useRouter();
  const primaryImage = product.images[0];
  const priceDisplay = getProductPriceDisplay(product);

  const handleOpen = () => {
    navigate(`/shop/${product.slug}`);
  };

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#eaeaec] bg-white p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-[0_12px_28px_rgba(200,18,132,0.10)]">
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

        <div className="mt-2 flex min-w-0 items-center justify-between gap-2 border-t border-[#eaeaec] pt-2.5">
          <div className="flex min-w-0 items-baseline gap-1.5 tabular-nums">
            <span className="truncate text-sm font-extrabold text-[#191919]">
              {priceDisplay.label}
            </span>
            {priceDisplay.hasSale && priceDisplay.strikePrice !== null && (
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
      </div>
    </article>
  );
}
