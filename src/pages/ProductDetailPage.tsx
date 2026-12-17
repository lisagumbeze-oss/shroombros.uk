import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import { MediaFrame } from '../components/ui/MediaFrame';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { useBag } from '../context/BagContext';
import { useRouter } from '../context/RouterContext';
import { fetchPublishedProductDetail } from '../services/catalogueClient';
import { SITE_CONFIG } from '../services/config';
import { formatGbpOrEnquiry } from '../shared/compliance';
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
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedProductDetail(slug)
      .then(({ product: item }) => {
        if (!active) return;
        setProduct(item);
        setSelectedVariant(item?.variants[0] ?? null);
        setActiveImageIndex(0);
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

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-medium text-charcoal">
          Product Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
          This listing may not exist, or it may remain unpublished pending UK compliance review.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 min-h-[44px] rounded-md bg-forest px-5 py-2.5 text-sm font-medium text-cream hover:bg-forest-deep"
        >
          Return to Catalogue
        </button>
      </div>
    );
  }

  const effectivePrice = selectedVariant
    ? (selectedVariant.salePriceGbp ?? selectedVariant.priceGbp)
    : (product.salePriceGbp ?? product.priceGbp);
  const basePrice = selectedVariant ? selectedVariant.priceGbp : product.priceGbp;
  const hasSale =
    effectivePrice !== null &&
    basePrice !== null &&
    effectivePrice < basePrice;
  const isEnquiryOnly = Boolean(product.enquiryOnly) || effectivePrice === null;
  const activeSku = selectedVariant?.sku ?? product.sku;
  const activeStockQty = selectedVariant?.inventoryQuantity ?? product.inventory.totalQuantity;
  const activeAvailability = selectedVariant?.availability ?? product.inventory.availability;

  const handleAdd = () => {
    if (isEnquiryOnly || effectivePrice === null) return;
    const bagVariant: ProductVariant = selectedVariant ?? {
      id: product.id,
      sku: product.sku,
      label: 'Standard',
      optionName: 'Edition',
      optionValue: 'Standard',
      priceGbp: product.priceGbp,
      salePriceGbp: product.salePriceGbp,
      inventoryQuantity: product.inventory.totalQuantity,
      availability: product.inventory.availability,
    };
    addToBag(product, bagVariant, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  const activeImage = product.images[activeImageIndex] ?? product.images[0];
  const specEntries = product.specifications ? Object.entries(product.specifications) : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-charcoal-muted transition-colors hover:text-forest sm:min-h-[40px]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{product.isDemo ? 'Back to Demo Catalogue' : 'Back to Shop Catalogue'}</span>
      </button>

      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left Sticky Gallery */}
        <div className="lg:sticky lg:top-24 lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-charcoal/10 bg-paper">
            <MediaFrame
              src={activeImage?.url ?? ''}
              alt={activeImage?.alt ?? product.name}
              aspect="4:3"
              priority
            />
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2 sm:gap-3" role="group" aria-label="Product image gallery">
              {product.images.map((img, idx) => {
                const selected = idx === activeImageIndex;
                return (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`View image ${idx + 1} of ${product.images.length}`}
                    aria-pressed={selected}
                    className={`overflow-hidden rounded-md border bg-paper transition-colors ${
                      selected
                        ? 'border-forest ring-2 ring-forest/40'
                        : 'border-charcoal/15 hover:border-forest/50'
                    }`}
                  >
                    <MediaFrame src={img.url} alt={img.alt || product.name} aspect="4:3" />
                  </button>
                );
              })}
            </div>
          )}
          <p className="mt-3 text-xs text-charcoal-muted">
            {product.isDemo
              ? 'Demonstration product photography placeholder · Non-controlled UK merchandise item'
              : `${product.brand ? `${product.brand} · ` : ''}Non-controlled UK retail merchandise`}
          </p>
          {(activeImage?.licence || activeImage?.source) && (
            <p className="mt-1 text-xs text-charcoal-muted">
              Image Attribution &amp; Licence:{' '}
              {[activeImage.licence, activeImage.source].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-charcoal/10 bg-paper p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-muted">
              <span>
                {product.category} ·{' '}
                {product.isDemo ? 'Demo Item' : product.brand || 'UK Retail Merchandise'}
              </span>
              <span className="font-mono tabular-nums">{activeSku}</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-medium tracking-tight text-charcoal sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-1.5 text-sm text-charcoal-muted">{product.subtitle}</p>

            <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-charcoal/10 py-4 tabular-nums">
              <span className="text-2xl font-semibold text-charcoal">
                {formatGbpOrEnquiry(effectivePrice, isEnquiryOnly)}
              </span>
              {hasSale && basePrice !== null && (
                <span className="text-sm text-charcoal-muted line-through">
                  {formatGbpOrEnquiry(basePrice, false)}
                </span>
              )}
              <span className="ml-auto text-xs font-medium text-forest">
                {product.isDemo
                  ? `Demo Stock: ${activeStockQty} units`
                  : activeAvailability === 'OUT_OF_STOCK'
                    ? 'Currently Out of Stock'
                    : isEnquiryOnly
                      ? 'Available for UK Enquiry'
                      : product.inventory.trackInventory && activeStockQty > 0
                        ? `In Stock (${activeStockQty} available)`
                        : 'Catalogue Preview (Enquiry)'}
              </span>
            </div>

            {/* Variant Selector */}
            {product.variants.length > 0 && selectedVariant && (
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
            )}

            {/* Primary Action */}
            <div className="mt-6">
              {isEnquiryOnly || effectivePrice === null ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md border border-forest bg-cream px-6 text-sm font-semibold text-forest transition-colors hover:bg-forest hover:text-cream"
                  >
                    <span>Request UK Pricing &amp; Order Enquiry</span>
                  </button>
                  <a
                    href={SITE_CONFIG.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Enquire on WhatsApp"
                    className="mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-[#25D366]/45 bg-paper px-6 text-sm font-semibold text-[#25D366] transition-colors hover:border-[#25D366] hover:bg-[#25D366]/10"
                  >
                    <WhatsAppIcon className="h-4 w-4 shrink-0" />
                    <span>Enquire on WhatsApp</span>
                  </a>
                  <p className="mt-2.5 text-center text-xs text-charcoal-muted">
                    Price on Enquiry — customer ordering, live shipping rates, and print production
                    fulfilment are disabled until UK GBP pricing &amp; supplier integration are verified.
                  </p>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleAdd}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-forest px-6 text-sm font-semibold text-cream transition-colors hover:bg-forest-deep"
                  >
                    {justAdded ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>{product.isDemo ? 'Added to Demo Bag' : 'Added to Bag'}</span>
                      </>
                    ) : (
                      <span>
                        {product.isDemo ? 'Add to Demo Bag' : 'Add to Bag'} —{' '}
                        {formatGbpOrEnquiry(effectivePrice, false)}
                      </span>
                    )}
                  </button>
                  <p className="mt-2.5 text-center text-xs text-charcoal-muted">
                    {product.isDemo
                      ? 'Phase 1 demo interaction only. Payment & live checkout are disabled.'
                      : 'Basket selection only. Payment processing is not enabled on preview.'}
                  </p>
                </>
              )}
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
                  Materials &amp; Composition
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                  {product.materialsAndComposition}
                </p>
              </div>

              {product.details.length > 0 && (
                <div>
                  <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-charcoal">
                    {product.isDemo ? 'Specifications (Demo)' : 'Highlights'}
                  </h2>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-charcoal-muted">
                    {product.details.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                </div>
              )}

              {specEntries.length > 0 && (
                <div>
                  <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-charcoal">
                    Catalogue Metadata &amp; Attribution
                  </h2>
                  <dl className="mt-2 divide-y divide-charcoal/10 rounded-md border border-charcoal/10 bg-cream px-3 text-xs">
                    {specEntries.map(([key, val]) => (
                      <div key={key} className="flex flex-wrap justify-between gap-2 py-2">
                        <dt className="font-medium text-charcoal">{key}</dt>
                        <dd className="text-right text-charcoal-muted">{val}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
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
