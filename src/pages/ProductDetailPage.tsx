import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Boxes,
  Check,
  ChevronRight,
  Clock,
  Lock,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { QuestionFaqSection } from '../components/seo/QuestionFaqSection';
import { QuickAnswerBox } from '../components/seo/QuickAnswerBox';
import { useBag } from '../context/BagContext';
import { useRouter } from '../context/RouterContext';
import {
  fetchPublishedCatalogueWithMeta,
  fetchPublishedProductDetail,
} from '../services/catalogueClient';
import { SITE_CONFIG } from '../services/config';
import { applyRouteSeo, setDynamicJsonLd } from '../lib/seo';
import { formatGbpOrEnquiry } from '../shared/compliance';
import type { ProductVariant, PublicProduct } from '../shared/types';
import { getLineTotalGbp, getNextTier, getTiers, WHOLESALE_CONFIG } from '../shared/wholesale';

interface ProductDetailPageProps {
  slug: string;
}

type DetailTab = 'description' | 'additional' | 'shipping';

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const { navigate } = useRouter();
  const { addToBag } = useBag();

  const [product, setProduct] = useState<PublicProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [activeTab, setActiveTab] = useState<DetailTab>('description');
  const [relatedProducts, setRelatedProducts] = useState<PublicProduct[]>([]);
  const [alsoLikeProducts, setAlsoLikeProducts] = useState<PublicProduct[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<PublicProduct[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQuantity(1);
    setActiveTab('description');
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

  // Fetch Related Products (same category), Cross-Category "You May Also Like", and track Recently Viewed
  useEffect(() => {
    if (!product) return;
    let active = true;

    const RECENT_KEY = 'sb_uk_recent_slugs';
    let recentSlugs: string[] = [];
    try {
      const raw = window.localStorage.getItem(RECENT_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      if (Array.isArray(parsed)) {
        recentSlugs = parsed.filter((s): s is string => typeof s === 'string');
      }
      const nextRecent = [product.slug, ...recentSlugs.filter((s) => s !== product.slug)].slice(0, 8);
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(nextRecent));
    } catch {
      // Ignore storage errors
    }

    Promise.all([
      fetchPublishedCatalogueWithMeta({ category: product.category, limit: 12 }),
      fetchPublishedCatalogueWithMeta({ limit: 36 }),
    ])
      .then(([sameCatRes, allRes]) => {
        if (!active) return;
        const related = sameCatRes.products
          .filter((p) => p.id !== product.id && p.slug !== product.slug)
          .slice(0, 8);
        setRelatedProducts(related);

        const relatedIds = new Set([product.id, ...related.map((p) => p.id)]);
        const crossCat = allRes.products
          .filter((p) => !relatedIds.has(p.id) && p.category !== product.category)
          .slice(0, 4);
        const fallbackCross =
          crossCat.length >= 4
            ? crossCat
            : allRes.products.filter((p) => !relatedIds.has(p.id)).slice(0, 4);
        setAlsoLikeProducts(fallbackCross);

        const recentSet = new Set(recentSlugs.filter((s) => s !== product.slug));
        if (recentSet.size > 0) {
          const bySlug = new Map(allRes.products.map((p) => [p.slug, p]));
          const matchedRecent = recentSlugs
            .filter((s) => s !== product.slug)
            .map((s) => bySlug.get(s))
            .filter((p): p is PublicProduct => Boolean(p))
            .slice(0, 4);
          setRecentlyViewed(matchedRecent);
        } else {
          setRecentlyViewed([]);
        }
      })
      .catch(() => {
        if (!active) return;
        setRelatedProducts([]);
        setAlsoLikeProducts([]);
      });

    return () => {
      active = false;
    };
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const primaryImg = product.images[0]?.url || `${SITE_CONFIG.domain}/og-image.png`;
    const prices = product.variants
      .map((v) => v.salePriceGbp ?? v.priceGbp)
      .filter((p): p is number => p !== null && Number.isFinite(p));
    const lowPrice = prices.length > 0 ? Math.min(...prices) : (product.salePriceGbp ?? product.priceGbp);
    const highPrice = prices.length > 0 ? Math.max(...prices) : lowPrice;

    const cleanDesc = (product.subtitle || product.description || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);

    applyRouteSeo({
      title: `${product.name} | Shroom Bros UK`,
      description:
        cleanDesc ||
        `Buy ${product.name} at Shroom Bros UK. Discreet tracked UK, EU & Worldwide delivery, 5% OFF Crypto, and bulk wholesale discounts.`,
      canonicalPath: `/shop/${product.slug}`,
      ogType: 'product',
      ogImage: primaryImg,
    });

    setDynamicJsonLd('product', {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Product',
          name: product.name,
          sku: product.sku,
          image: product.images.map((i) => i.url),
          description: cleanDesc || product.name,
          brand: { '@type': 'Brand', name: product.brand || 'Shroom Bros UK' },
          category: product.category,
          ...(lowPrice !== null
            ? {
                offers:
                  highPrice !== null && highPrice > lowPrice
                    ? {
                        '@type': 'AggregateOffer',
                        priceCurrency: 'GBP',
                        lowPrice: lowPrice.toFixed(2),
                        highPrice: highPrice.toFixed(2),
                        offerCount: product.variants.length,
                        availability: 'https://schema.org/InStock',
                        url: `${SITE_CONFIG.domain}/shop/${product.slug}`,
                      }
                    : {
                        '@type': 'Offer',
                        priceCurrency: 'GBP',
                        price: lowPrice.toFixed(2),
                        availability: 'https://schema.org/InStock',
                        url: `${SITE_CONFIG.domain}/shop/${product.slug}`,
                      },
              }
            : {}),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_CONFIG.domain },
            { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_CONFIG.domain}/shop` },
            {
              '@type': 'ListItem',
              position: 3,
              name: product.name,
              item: `${SITE_CONFIG.domain}/shop/${product.slug}`,
            },
          ],
        },
      ],
    });

    return () => setDynamicJsonLd('product', null);
  }, [product]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="aspect-square animate-pulse rounded-2xl bg-[#f8f7fa] lg:col-span-6" />
          <div className="h-[460px] animate-pulse rounded-2xl bg-[#f8f7fa] lg:col-span-6" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl text-[#191919]">Product Not Found</h1>
        <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
          This listing may not exist or is currently unavailable.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 min-h-[44px] rounded-lg bg-forest px-6 py-2.5 text-sm font-bold text-white hover:bg-forest-deep"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const effectivePrice = selectedVariant
    ? (selectedVariant.salePriceGbp ?? selectedVariant.priceGbp)
    : (product.salePriceGbp ?? product.priceGbp);
  const basePrice = selectedVariant ? selectedVariant.priceGbp : product.priceGbp;
  const hasSale =
    effectivePrice !== null && basePrice !== null && effectivePrice < basePrice;
  const savingsPct =
    hasSale && basePrice !== null && basePrice > 0 && effectivePrice !== null
      ? Math.round(((basePrice - effectivePrice) / basePrice) * 100)
      : 0;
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
    addToBag(product, bagVariant, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  const activeImage = product.images[activeImageIndex] ?? product.images[0];
  const specEntries = product.specifications ? Object.entries(product.specifications) : [];
  const descriptionParagraphs = (product.description || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-charcoal-muted"
        >
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:text-forest"
          >
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="hover:text-forest"
          >
            Shop
          </button>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => navigate(`/shop?category=${encodeURIComponent(product.category)}`)}
            className="hover:text-forest"
          >
            {product.category}
          </button>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="truncate font-semibold text-[#191919]">{product.name}</span>
        </nav>

        {/* Top 2-Column Product Showcase & Buy Box */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Product Image Gallery */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6 sm:p-10">
              {hasSale && savingsPct > 0 && (
                <span className="absolute top-4 left-4 z-10 rounded-full bg-forest px-3 py-1 text-xs font-bold text-white shadow-xs">
                  Save {savingsPct}%
                </span>
              )}

              <div className="flex aspect-square items-center justify-center">
                {activeImage?.url ? (
                  <img
                    src={activeImage.url}
                    alt={activeImage.alt || product.name}
                    className="max-h-full max-w-full rounded-xl object-contain transition-transform duration-300 hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-charcoal-muted">
                    No image available
                  </div>
                )}
              </div>
            </div>

            {product.images.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {product.images.map((img, idx) => {
                  const isActive = idx === activeImageIndex;
                  return (
                    <button
                      key={img.id || `${img.url}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`View image ${idx + 1} of ${product.name}`}
                      className={`h-20 w-20 overflow-hidden rounded-xl border-2 bg-[#f8f7fa] p-1.5 transition-all ${
                        isActive
                          ? 'border-forest ring-2 ring-forest/20'
                          : 'border-[#eaeaec] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={img.alt || product.name}
                        className="h-full w-full rounded-md object-contain"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Modern Sticky Buy Box */}
          <div className="lg:sticky lg:top-24 lg:col-span-6">
            <div className="rounded-2xl border border-[#eaeaec] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/shop?category=${encodeURIComponent(product.category)}`)
                  }
                  className="rounded-full bg-[#fdf3f9] px-3 py-1 text-[11px] font-bold tracking-wider text-forest uppercase hover:bg-forest hover:text-white"
                >
                  {product.category}
                </button>
                <span className="font-mono text-xs text-charcoal-muted">{activeSku}</span>
              </div>

              <h1 className="mt-3 font-display text-3xl leading-tight font-normal text-[#191919] sm:text-4xl">
                {product.name}
              </h1>

              {/* Price & Stock Row */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y border-[#eaeaec] py-4 tabular-nums">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-extrabold tracking-tight text-[#191919]">
                    {formatGbpOrEnquiry(effectivePrice, isEnquiryOnly)}
                  </span>
                  {hasSale && basePrice !== null && (
                    <span className="text-base text-charcoal-muted line-through">
                      {formatGbpOrEnquiry(basePrice, false)}
                    </span>
                  )}
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    activeAvailability === 'OUT_OF_STOCK'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      activeAvailability === 'OUT_OF_STOCK' ? 'bg-red-500' : 'bg-emerald-500'
                    }`}
                  />
                  {activeAvailability === 'OUT_OF_STOCK'
                    ? 'Out of Stock'
                    : isEnquiryOnly
                      ? 'Available for UK Enquiry'
                      : activeStockQty > 0
                        ? `In Stock (${activeStockQty})`
                        : 'In Stock'}
                </span>
              </div>

              {/* 5% Crypto Payment Discount Callout */}
              {effectivePrice !== null && !isEnquiryOnly && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs text-emerald-900">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
                      5% OFF CRYPTO
                    </span>
                    <span className="font-medium">
                      Pay with Crypto at checkout for{' '}
                      <strong className="font-extrabold tabular-nums">
                        {formatGbpOrEnquiry(Math.round(effectivePrice * 0.95 * 100) / 100, false)}
                      </strong>
                    </span>
                  </div>
                  <span className="text-[11px] text-emerald-800">BTC · ETH · LTC · Monero</span>
                </div>
              )}

              {/* Variant Selector */}
              {product.variants.length > 0 && selectedVariant && (
                <div className="mt-6">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold tracking-wider text-charcoal-muted uppercase">
                      {selectedVariant.optionName || 'Option'}
                    </span>
                    <span className="font-bold text-[#191919]">{selectedVariant.label}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {product.variants.map((variant) => {
                      const isSelected = variant.id === selectedVariant.id;
                      const vPrice = variant.salePriceGbp ?? variant.priceGbp;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => setSelectedVariant(variant)}
                          className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-all ${
                            isSelected
                              ? 'border-forest bg-forest text-white shadow-sm'
                              : 'border-[#eaeaec] bg-[#f8f7fa] text-[#191919] hover:border-forest/50 hover:bg-white'
                          }`}
                        >
                          <span className="text-xs font-bold">{variant.label}</span>
                          {vPrice !== null && (
                            <span
                              className={`mt-0.5 font-mono text-[11px] tabular-nums ${
                                isSelected ? 'text-white/90' : 'text-charcoal-muted'
                              }`}
                            >
                              {formatGbpOrEnquiry(vPrice, false)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity & Primary CTA */}
              <div className="mt-6 space-y-3">
                {isEnquiryOnly || effectivePrice === null ? (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate('/contact')}
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-forest px-6 text-sm font-bold text-white transition-colors hover:bg-forest-deep"
                    >
                      <span>Request UK Pricing &amp; Order Enquiry</span>
                    </button>
                    <a
                      href={`${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
                        `Hi Shroom Bros UK, I'm viewing "${product.name}"${selectedVariant ? ` (${selectedVariant.label})` : ''} at ${SITE_CONFIG.domain}/shop/${product.slug} and would like to enquire about ordering.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Enquire on WhatsApp"
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#25D366]/50 bg-[#f8fdf9] px-6 text-sm font-bold text-[#128C7E] transition-colors hover:border-[#25D366]"
                    >
                      <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366]" />
                      <span>Enquire on WhatsApp</span>
                    </a>
                  </>
                ) : (
                  <>
                    <div className="flex items-stretch gap-3">
                      <div className="inline-flex items-center rounded-xl border border-[#eaeaec] bg-[#f8f7fa]">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          aria-label="Decrease quantity"
                          className="inline-flex h-12 w-11 items-center justify-center text-charcoal hover:text-forest"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="w-10 text-center text-sm font-bold text-[#191919] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(WHOLESALE_CONFIG.maxLineQty, q + 1))
                          }
                          aria-label="Increase quantity"
                          className="inline-flex h-12 w-11 items-center justify-center text-charcoal hover:text-forest"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      {(() => {
                        const bulkCalc = getLineTotalGbp(
                          basePrice ?? effectivePrice,
                          hasSale ? effectivePrice : null,
                          quantity
                        );
                        return (
                          <button
                            type="button"
                            onClick={handleAdd}
                            className="sb-btn-press flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-forest px-6 text-sm font-bold text-white shadow-sm hover:bg-forest-deep"
                          >
                            {justAdded ? (
                              <>
                                <Check className="h-4 w-4" aria-hidden="true" />
                                <span>Added to Bag</span>
                              </>
                            ) : (
                              <>
                                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                                <span>
                                  Add to Bag — {formatGbpOrEnquiry(bulkCalc.lineTotalGbp, false)}
                                </span>
                              </>
                            )}
                          </button>
                        );
                      })()}
                    </div>

                    {/* Bulk & Wholesale Quantity Tier Table */}
                    {(() => {
                      const tiers = getTiers();
                      const activeCalc = getLineTotalGbp(
                        basePrice ?? effectivePrice,
                        hasSale ? effectivePrice : null,
                        quantity
                      );
                      const nextTierInfo = getNextTier(quantity);
                      return (
                        <div className="rounded-xl border border-[#eaeaec] bg-[#f8f7fa] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold tracking-wider text-[#191919] uppercase">
                              Bulk &amp; Wholesale Discounts
                            </span>
                            {activeCalc.discountPercent > 0 ? (
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                                Saving {activeCalc.discountPercent}% ({formatGbpOrEnquiry(activeCalc.savingsGbp, false)})
                              </span>
                            ) : nextTierInfo ? (
                              <span className="text-[11px] font-semibold text-forest">
                                Add {nextTierInfo.needed} more to save {nextTierInfo.nextTier.discountPercent}%
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {tiers.map((t) => {
                              const tCalc = getLineTotalGbp(
                                basePrice ?? effectivePrice,
                                hasSale ? effectivePrice : null,
                                t.minQty
                              );
                              const isActive = activeCalc.tierLabel === t.label;
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => setQuantity(t.minQty)}
                                  className={`rounded-lg border px-2.5 py-2 text-left transition-all ${
                                    isActive
                                      ? 'border-forest bg-white ring-1 ring-forest/30'
                                      : 'border-[#eaeaec] bg-white/70 hover:border-forest/40'
                                  }`}
                                >
                                  <span className="block text-[10px] font-bold text-charcoal-muted">
                                    {t.maxQty ? `${t.minQty}–${t.maxQty}` : `${t.minQty}+`} units
                                  </span>
                                  <span className="mt-0.5 block font-mono text-xs font-extrabold text-[#191919] tabular-nums">
                                    {formatGbpOrEnquiry(tCalc.unitPriceGbp, false)}
                                  </span>
                                  <span className="block text-[10px] font-bold text-emerald-700">
                                    {t.discountPercent > 0 ? `Save ${t.discountPercent}%` : 'Retail'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="mt-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => navigate('/wholesale')}
                              className="text-[11px] font-bold text-forest underline underline-offset-2 hover:text-forest-deep"
                            >
                              Need 500+ units? Request custom wholesale quote →
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    <a
                      href={`${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
                        `Hi Shroom Bros UK, I'm viewing "${product.name}"${selectedVariant ? ` (${selectedVariant.label} — ${formatGbpOrEnquiry(effectivePrice, false)})` : ''} at ${SITE_CONFIG.domain}/shop/${product.slug}. Could you help me with this product?`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Chat on WhatsApp"
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#25D366]/45 bg-[#f8fdf9] px-5 text-xs font-bold text-[#128C7E] transition-colors hover:border-[#25D366]"
                    >
                      <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366]" />
                      <span>Questions? Chat on WhatsApp</span>
                    </a>
                  </>
                )}
              </div>

              {/* Compact Delivery & Minimum Order Highlights */}
              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#eaeaec] pt-5 sm:grid-cols-3">
                <div className="flex items-center gap-2 text-xs text-charcoal-muted">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#2aded7]" aria-hidden="true" />
                  <span>Min. order £{SITE_CONFIG.minimumOrderGbp}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-charcoal-muted">
                  <Truck className="h-4 w-4 shrink-0 text-[#2aded7]" aria-hidden="true" />
                  <span>1–3 day UK delivery</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-charcoal-muted">
                  <Clock className="h-4 w-4 shrink-0 text-[#2aded7]" aria-hidden="true" />
                  <span>Same-day dispatch</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Answer Callout for AI Search & Users */}
        <QuickAnswerBox
          currentPath={`/shop/${product.slug}`}
          variables={{
            product: product.name,
            category: product.category,
            price: formatGbpOrEnquiry(effectivePrice, isEnquiryOnly),
          }}
          inline
        />

        {/* Full-Width Product Details Tabs BELOW Images & Buy Box */}
        <section className="mt-12 rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-6 sm:p-8">
          <div
            role="tablist"
            aria-label="Product information tabs"
            className="flex flex-wrap gap-2 border-b border-[#eaeaec] pb-4"
          >
            {(
              [
                { key: 'description', label: 'Description' },
                { key: 'additional', label: 'Additional Information' },
                { key: 'shipping', label: 'Shipping & Packaging' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`min-h-[40px] rounded-full px-5 text-xs font-bold transition-colors sm:text-sm ${
                    active
                      ? 'bg-forest text-white shadow-xs'
                      : 'bg-white text-charcoal-muted hover:text-forest'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            {activeTab === 'description' && (
              <div className="max-w-4xl space-y-4 text-sm leading-relaxed text-charcoal-muted sm:text-base">
                <h2 className="font-display text-2xl font-normal text-[#191919]">
                  About {product.name}
                </h2>
                {descriptionParagraphs.length > 0 ? (
                  descriptionParagraphs.map((para, idx) => <p key={idx}>{para}</p>)
                ) : (
                  <p>{product.description}</p>
                )}
              </div>
            )}

            {activeTab === 'additional' && (
              <div className="max-w-3xl">
                <h2 className="font-display text-2xl font-normal text-[#191919]">
                  Product Specifications
                </h2>
                <dl className="mt-4 divide-y divide-[#eaeaec] rounded-xl border border-[#eaeaec] bg-white px-5 text-sm">
                  <div className="flex flex-wrap justify-between gap-2 py-3">
                    <dt className="font-bold text-[#191919]">SKU</dt>
                    <dd className="font-mono text-charcoal-muted">{activeSku}</dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 py-3">
                    <dt className="font-bold text-[#191919]">Category</dt>
                    <dd className="text-charcoal-muted">{product.category}</dd>
                  </div>
                  {product.variants.length > 0 && (
                    <div className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="font-bold text-[#191919]">Available Options</dt>
                      <dd className="text-right text-charcoal-muted">
                        {product.variants
                          .map(
                            (v) =>
                              `${v.label} (${formatGbpOrEnquiry(v.salePriceGbp ?? v.priceGbp, false)})`
                          )
                          .join(' · ')}
                      </dd>
                    </div>
                  )}
                  {specEntries.map(([key, val]) => (
                    <div key={key} className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="font-bold text-[#191919]">{key}</dt>
                      <dd className="text-right text-charcoal-muted">{val}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {activeTab === 'shipping' && (
              <div className="grid max-w-4xl grid-cols-1 gap-5 sm:grid-cols-3">
                <div className="rounded-xl border border-[#eaeaec] bg-white p-5">
                  <Package className="h-5 w-5 text-forest" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-lg text-[#191919]">Discreet Packaging</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">
                    Every order is air-sealed in tear-proof, unmarked outer packaging with zero
                    indication of contents.
                  </p>
                </div>
                <div className="rounded-xl border border-[#eaeaec] bg-white p-5">
                  <Truck className="h-5 w-5 text-forest" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-lg text-[#191919]">Tracked UK Dispatch</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">
                    Orders confirmed before 11am dispatch the same working day via tracked UK
                    Priority delivery (1–3 business days).
                  </p>
                </div>
                <div className="rounded-xl border border-[#eaeaec] bg-white p-5">
                  <ShieldCheck className="h-5 w-5 text-forest" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-lg text-[#191919]">
                    £{SITE_CONFIG.minimumOrderGbp} Minimum Order
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-charcoal-muted">
                    Minimum order value is £{SITE_CONFIG.minimumOrderGbp}.00 GBP. Report any
                    damaged or defective items within 7 days of delivery.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        <QuestionFaqSection
          currentPath={`/shop/${product.slug}`}
          headingOverride={`Questions & Answers About ${product.name}`}
          variables={{
            product: product.name,
            category: product.category,
            price: formatGbpOrEnquiry(effectivePrice, isEnquiryOnly),
          }}
          compact
        />

        {/* Why Shop Shroom Bros UK Conversion & Trust Strip */}
        <section className="mt-12 rounded-2xl border border-[#eaeaec] bg-gradient-to-r from-[#fdf3f9] via-white to-[#effbfa] p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-forest shadow-2xs ring-1 ring-forest/15">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#191919]">5% OFF Crypto Payments</h3>
                <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                  Pay with BTC, ETH, LTC, or Monero at checkout for an instant 5% discount.{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/how-to-pay-with-crypto')}
                    className="font-semibold text-forest underline"
                  >
                    Crypto guide
                  </button>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-forest shadow-2xs ring-1 ring-forest/15">
                <Boxes className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#191919]">Mix &amp; Match Wholesale</h3>
                <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                  Save 10%–30% automatically from 6+ units across any items.{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/wholesale')}
                    className="font-semibold text-forest underline"
                  >
                    Bulk builder
                  </button>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#128C7E] shadow-2xs ring-1 ring-[#2aded7]/30">
                <Truck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#191919]">Free UK Shipping £500+</h3>
                <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                  Tracked UK (£9.99), Europe (£19.99), and Worldwide (£29.99) delivery.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#191919] shadow-2xs ring-1 ring-charcoal/10">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#191919]">Air-Tight &amp; Discreet</h3>
                <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                  Sanitized air-sealed pouches in plain, unmarked outer parcels.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Related Products (Same Category) */}
        {relatedProducts.length > 0 && (
          <section className="mt-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-wider text-forest uppercase">
                  More in {product.category}
                </p>
                <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                  Related Products
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate(`/shop?category=${encodeURIComponent(product.category)}`)
                }
                className="inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:underline"
              >
                <span>View all {product.category}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}

        {/* You May Also Like (Cross-Category Discovery) */}
        {alsoLikeProducts.length > 0 && (
          <section className="mt-14 border-t border-[#eaeaec] pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-wider text-forest uppercase">
                  Mix &amp; Match for Up to 30% OFF
                </p>
                <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                  You May Also Like
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-forest hover:underline"
              >
                <span>Browse full shop</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {alsoLikeProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed Products */}
        {recentlyViewed.length > 0 && (
          <section className="mt-14 border-t border-[#eaeaec] pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-wider text-charcoal-muted uppercase">
                  Pick up where you left off
                </p>
                <h2 className="mt-1 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
                  Recently Viewed
                </h2>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {recentlyViewed.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
