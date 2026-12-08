import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import { MediaFrame } from '../components/ui/MediaFrame';
import { useBag } from '../context/BagContext';
import { useRouter } from '../context/RouterContext';
import { fetchPublishedProductBySlug } from '../services/catalogueClient';
import { formatGbp } from '../shared/compliance';
import type { ProductVariant, PublicProduct } from '../shared/types';

interface ProductDetailPageProps {
  slug: string;
}

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const { navigate } = useRouter();
  const { addToBag } = useBag();

  const [product, setProduct] = useState<PublicProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedProductBySlug(slug)
      .then((item) => {
        if (!active) return;
        setProduct(item);
        setSelectedVariant(item?.variants[0] ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="aspect-[4/3] animate-pulse rounded-lg bg-cream-surface lg:col-span-7" />
          <div className="h-96 animate-pulse rounded-lg bg-cream-surface lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (!product || !selectedVariant) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-medium text-charcoal">
          Demonstration Product Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
          This listing may not exist, or it may remain unpublished pending human UK compliance
          review.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 min-h-[44px] rounded-md bg-forest px-5 py-2.5 text-sm font-medium text-cream hover:bg-forest-deep"
        >
          Return to Demo Catalogue
        </button>
      </div>
    );
  }

  const effectivePrice = selectedVariant.salePriceGbp ?? selectedVariant.priceGbp;
  const hasSale =
    selectedVariant.salePriceGbp !== null &&
    selectedVariant.salePriceGbp !== undefined &&
    selectedVariant.salePriceGbp < selectedVariant.priceGbp;

  const handleAdd = () => {
    addToBag(product, selectedVariant, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-charcoal-muted transition-colors hover:text-forest sm:min-h-[40px]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Demo Catalogue</span>
      </button>

      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left Sticky Gallery */}
        <div className="lg:sticky lg:top-24 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-charcoal/10 bg-paper">
            <MediaFrame
              src={product.images[0]?.url ?? ''}
              alt={product.images[0]?.alt ?? product.name}
              aspect="4:3"
              priority
            />
          </div>
          <p className="mt-3 text-xs text-charcoal-muted">
            Demonstration product photography placeholder · Non-controlled UK merchandise item
          </p>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-charcoal/10 bg-paper p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-muted">
              <span>{product.category} · Demo Item</span>
              <span className="font-mono tabular-nums">{selectedVariant.sku}</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-medium tracking-tight text-charcoal sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-1.5 text-sm text-charcoal-muted">{product.subtitle}</p>

            <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-charcoal/10 py-4 tabular-nums">
              <span className="text-2xl font-semibold text-charcoal">
                {formatGbp(effectivePrice)}
              </span>
              {hasSale && (
                <span className="text-sm text-charcoal-muted line-through">
                  {formatGbp(selectedVariant.priceGbp)}
                </span>
              )}
              <span className="ml-auto text-xs font-medium text-forest">
                Demo Stock: {selectedVariant.inventoryQuantity} units
              </span>
            </div>

            {/* Variant Selector */}
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                {selectedVariant.optionName}: {selectedVariant.label}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const isSelected = variant.id === selectedVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`min-h-[44px] rounded-md px-4 py-2 text-xs font-medium transition-colors sm:min-h-[40px] ${
                        isSelected
                          ? 'bg-forest text-cream'
                          : 'border border-charcoal/20 bg-cream text-charcoal hover:border-forest'
                      }`}
                    >
                      {variant.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Add to Demo Bag Action */}
            <div className="mt-6">
              <button
                type="button"
                onClick={handleAdd}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-forest px-6 text-sm font-semibold text-cream transition-colors hover:bg-forest-deep"
              >
                {justAdded ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Added to Demo Bag</span>
                  </>
                ) : (
                  <span>Add to Demo Bag — {formatGbp(effectivePrice)}</span>
                )}
              </button>
              <p className="mt-2.5 text-center text-xs text-charcoal-muted">
                Phase 1 demo interaction only. Payment & live checkout are disabled.
              </p>
            </div>

            {/* Description & Details */}
            <div className="mt-7 space-y-4 border-t border-charcoal/10 pt-6">
              <div>
                <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-charcoal">
                  Description
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                  {product.description}
                </p>
              </div>

              <div>
                <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-charcoal">
                  Materials & Composition
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                  {product.materialsAndComposition}
                </p>
              </div>

              <div>
                <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-charcoal">
                  Specifications (Demo)
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-charcoal-muted">
                  {product.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Public Compliance Notice (Zero internal reviewer data exposed) */}
            <div className="mt-7 rounded-lg border border-charcoal/10 bg-cream p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-forest">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>UK Retail Scope Notice</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
                {product.publicComplianceNotice} Internal governance audit logs and reviewer
                records are restricted to authenticated compliance staff.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
