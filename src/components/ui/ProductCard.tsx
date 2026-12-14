import React from 'react';
import { useRouter } from '../../context/RouterContext';
import { formatGbpOrEnquiry } from '../../shared/compliance';
import type { PublicProduct } from '../../shared/types';
import { MediaFrame } from './MediaFrame';

interface ProductCardProps {
  product: PublicProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate } = useRouter();
  const primaryImage = product.images[0];
  const defaultVariant = product.variants[0];
  const effectivePrice =
    defaultVariant?.salePriceGbp ??
    defaultVariant?.priceGbp ??
    product.salePriceGbp ??
    product.priceGbp;
  const basePrice = defaultVariant?.priceGbp ?? product.priceGbp;
  const hasSale =
    (defaultVariant?.salePriceGbp ?? product.salePriceGbp) !== null &&
    (defaultVariant?.salePriceGbp ?? product.salePriceGbp) !== undefined &&
    effectivePrice !== null &&
    basePrice !== null &&
    effectivePrice < basePrice;

  const handleOpen = () => {
    navigate(`/shop/${product.slug}`);
  };

  return (
    <article className="group flex min-w-0 flex-col">
      <a
        href={`/shop/${product.slug}`}
        onClick={(e) => {
          e.preventDefault();
          handleOpen();
        }}
        className="block overflow-hidden rounded-lg border border-charcoal/10 bg-paper transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:shadow-[var(--sb-shadow-hover)]"
      >
        <MediaFrame
          src={primaryImage?.url ?? ''}
          alt={primaryImage?.alt ?? product.name}
          aspect="4:3"
          imgClassName="transition-transform duration-300 ease-out group-hover:scale-[1.02]"
        />
      </a>

      <div className="mt-4 flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium tracking-wide text-charcoal-muted">
            <span className="truncate">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0 truncate">
              {product.isDemo ? 'Demo Merchandise' : (product.brand || 'UK Retail Merchandise')}
            </span>
          </div>

          <h3 className="mt-1.5 font-display text-lg font-medium leading-snug text-charcoal">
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

          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-charcoal-muted">
            {product.subtitle}
          </p>
        </div>

        <div className="mt-2 flex min-w-0 items-baseline justify-between gap-3 border-t border-charcoal/10 pt-3">
          <div className="flex shrink-0 items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-charcoal">
              {formatGbpOrEnquiry(effectivePrice, product.enquiryOnly ?? effectivePrice === null)}
            </span>
            {hasSale && basePrice !== null && (
              <span className="text-xs text-charcoal-muted line-through">
                {formatGbpOrEnquiry(basePrice, false)}
              </span>
            )}
          </div>

          <span className="min-w-0 truncate font-mono text-[11px] text-charcoal-muted tabular-nums">
            {product.sku}
          </span>
        </div>
      </div>
    </article>
  );
}
