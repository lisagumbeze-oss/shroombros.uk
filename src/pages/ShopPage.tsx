import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { ContactIconRow } from '../components/ui/ContactIcons';
import { ProductCard } from '../components/ui/ProductCard';
import { useRouter } from '../context/RouterContext';
import { applyRouteSeo, setDynamicJsonLd } from '../lib/seo';
import { fetchPublishedCatalogueWithMeta } from '../services/catalogueClient';
import { SITE_CONFIG } from '../services/config';
import { getTopTierDiscountPercent } from '../shared/wholesale';
import type { PublicProduct } from '../shared/types';

type SortMode = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

const PAGE_SIZE = 30;

function effectiveSortPrice(product: PublicProduct): number | null {
  const variantPrices = product.variants
    .map((v) => v.salePriceGbp ?? v.priceGbp)
    .filter((p): p is number => p !== null && p !== undefined && Number.isFinite(p));
  if (variantPrices.length > 0) {
    return Math.min(...variantPrices);
  }
  const candidate = product.salePriceGbp ?? product.priceGbp;
  return candidate !== null && Number.isFinite(candidate) ? candidate : null;
}

const CATEGORY_SEO_COPY: Record<string, { h1: string; intro: string }> = {
  'SHROOM CHOCOLATES': {
    h1: 'Magic Mushroom Chocolate Bars UK',
    intro:
      'Shop artisan shroom chocolate bars and magic mushroom chocolates online in the UK. Air-tight sealed for freshness, discreet tracked delivery (Free over £500), bulk discounts up to 15%, and 5% OFF Crypto.',
  },
  'SHROOM GUMMIES': {
    h1: 'Magic Mushroom Gummies & Shroom Edibles UK',
    intro:
      'Explore fruit-infused magic mushroom gummies and shroom edibles delivered discreetly across the UK, Europe, and Worldwide. Enjoy automatic 5% OFF Crypto payments and up to 15% bulk tier savings.',
  },
  'MAGIC MUSHROOMS': {
    h1: 'Buy Dried Magic Mushrooms UK',
    intro:
      'Browse our full UK collection of dried magic mushrooms — including Golden Teachers, Blue Meanies, Jedi Mind Fuck, and Penis Envy — air-tight sealed and dispatched daily before 11am.',
  },
  'SHROOM CAPSULES': {
    h1: 'Microdose Shroom Capsules & Wavy Capsules UK',
    intro:
      'Precision-measured microdose shroom capsules and wavy capsules for clarity and balance. Discreet tracked UK shipping, automatic 5% Crypto discount, and public wholesale pricing.',
  },
  'DMT VAPE': {
    h1: 'DMT Vape Pens & Cartridges UK',
    intro:
      'Browse DMT vape pens, batteries, and cartridges with discreet tracked UK, European, and International shipping plus automatic 5% OFF Crypto checkout.',
  },
  MERCH: {
    h1: 'Official Shroom Bros UK Merch & Shroom Shop',
    intro:
      "Official Shroom Bros UK hoodies, t-shirts, and studio apparel from the UK's #1 shroom shop.",
  },
};

function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function ShopPage() {
  const { currentPath, searchParams, navigate } = useRouter();
  const initialQuery = searchParams.get('q') ?? '';
  const initialCategory = searchParams.get('category') ?? 'All';
  const pathCategorySlug = currentPath.startsWith('/product-category/')
    ? currentPath.slice('/product-category/'.length).replace(/\/+$/, '').toLowerCase()
    : '';

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [wholesaleView, setWholesaleView] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchQuery(searchParams.get('q') ?? '');
    const catParam = searchParams.get('category');
    if (catParam) {
      setSelectedCategory(catParam);
      return;
    }
    if (pathCategorySlug && products.length > 0) {
      const matched = products.find(
        (p) => slugifyCategory(p.category) === pathCategorySlug
      );
      if (matched) {
        setSelectedCategory(matched.category);
        return;
      }
    }
    if (!pathCategorySlug) {
      setSelectedCategory('All');
    }
  }, [searchParams, pathCategorySlug, products]);

  useEffect(() => {
    if (selectedCategory === 'All') {
      setDynamicJsonLd('collection', null);
      return;
    }
    const slug = slugifyCategory(selectedCategory);
    const copy = CATEGORY_SEO_COPY[selectedCategory];
    const title = copy
      ? `${copy.h1} | Shroom Bros UK`
      : `${selectedCategory} UK | Shroom Bros UK`;
    const description =
      copy?.intro ??
      `Shop ${selectedCategory} online at Shroom Bros UK. Discreet tracked UK delivery (Free over £500), 5% OFF Crypto, and bulk discounts up to 15%.`;

    applyRouteSeo({
      title,
      description,
      canonicalPath: `/product-category/${slug}`,
    });
    setDynamicJsonLd('collection', {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: copy?.h1 ?? selectedCategory,
          description,
          url: `${SITE_CONFIG.domain}/product-category/${slug}`,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_CONFIG.domain },
            { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_CONFIG.domain}/shop` },
            {
              '@type': 'ListItem',
              position: 3,
              name: selectedCategory,
              item: `${SITE_CONFIG.domain}/product-category/${slug}`,
            },
          ],
        },
      ],
    });
    return () => setDynamicJsonLd('collection', null);
  }, [selectedCategory]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, sortMode]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedCatalogueWithMeta({ limit: 300 })
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load the storefront catalogue right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      if (p.category) {
        counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
      }
    }
    return counts;
  }, [products]);

  const categoryOptions = useMemo(() => {
    const dynamic = Array.from(categoryCounts.keys()).sort((a, b) => a.localeCompare(b));
    return ['All', ...dynamic];
  }, [categoryCounts]);

  const visibleProducts = useMemo(() => {
    const cleanQuery = searchQuery.trim().toLowerCase();
    const filtered = products.filter((product) => {
      if (selectedCategory !== 'All' && product.category !== selectedCategory) {
        return false;
      }
      if (cleanQuery.length > 0) {
        const haystack = [
          product.name,
          product.brand ?? '',
          product.sku,
          product.category,
          product.subtitle,
          product.searchMetadata.searchableText,
          ...product.variants.map((v) => `${v.label} ${v.sku}`),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(cleanQuery);
      }
      return true;
    });

    if (sortMode === 'price-asc' || sortMode === 'price-desc') {
      return [...filtered].sort((a, b) => {
        const pa = effectiveSortPrice(a);
        const pb = effectiveSortPrice(b);
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return sortMode === 'price-asc' ? pa - pb : pb - pa;
      });
    }
    if (sortMode === 'name-asc') {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    return filtered;
  }, [products, selectedCategory, searchQuery, sortMode]);

  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const paginatedProducts = visibleProducts.slice(pageStart, pageStart + PAGE_SIZE);

  const pageNumbers = useMemo(() => {
    const pages: Array<number | 'ellipsis'> = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safePage > 3) pages.push('ellipsis');
      const start = Math.max(2, safePage - 1);
      const end = Math.min(totalPages - 1, safePage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (safePage < totalPages - 2) pages.push('ellipsis');
      pages.push(totalPages);
    }
    return pages;
  }, [totalPages, safePage]);

  const goToPage = (target: number) => {
    setCurrentPage(Math.min(totalPages, Math.max(1, target)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters = selectedCategory !== 'All' || searchQuery.trim().length > 0;

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Modern Storefront Header Card */}
        <section className="hero-light-banner relative overflow-hidden rounded-2xl border border-[#eaeaec] p-6 sm:p-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <nav
                aria-label="Breadcrumb"
                className="mb-3 flex items-center gap-1.5 text-xs text-charcoal-muted"
              >
                <button type="button" onClick={() => navigate('/')} className="hover:text-forest">
                  Home
                </button>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-semibold text-[#191919]">Shop</span>
              </nav>

              <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {loading ? 'Loading Catalogue...' : `${products.length} Products · UK Dispatch`}
                </span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-5xl">
                {selectedCategory === 'All'
                  ? 'Shop Shroom Bros UK'
                  : CATEGORY_SEO_COPY[selectedCategory]?.h1 ?? selectedCategory}
              </h1>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
                {selectedCategory !== 'All' && CATEGORY_SEO_COPY[selectedCategory]?.intro
                  ? CATEGORY_SEO_COPY[selectedCategory].intro
                  : `Discreet UK, European & International tracked delivery · Minimum order £${SITE_CONFIG.minimumOrderGbp}.00 · Same-day dispatch on orders before 11am.`}
              </p>
              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
                  <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
                    5% OFF
                  </span>
                  <span>
                    Save 5% automatically at checkout when paying with Cryptocurrency
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/wholesale')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-forest/25 bg-[#fdf3f9] px-3.5 py-2 text-xs font-bold text-forest transition-colors hover:bg-forest hover:text-white"
                >
                  <span>
                    Buying in bulk? Save up to {getTopTierDiscountPercent()}% on Wholesale →
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-charcoal-muted tabular-nums">
              <button
                type="button"
                aria-pressed={wholesaleView}
                onClick={() => setWholesaleView((v) => !v)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                  wholesaleView
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs'
                    : 'border-[#eaeaec] bg-white text-[#191919] hover:border-forest hover:text-forest'
                }`}
              >
                {wholesaleView
                  ? 'Showing Bulk Prices (100+)'
                  : `Show Bulk Prices (-${getTopTierDiscountPercent()}%)`}
              </button>
              <span className="rounded-lg border border-[#eaeaec] bg-white px-3.5 py-2 font-semibold text-[#191919] shadow-2xs">
                {visibleProducts.length} matching {visibleProducts.length === 1 ? 'item' : 'items'}
              </span>
              <span className="rounded-lg border border-[#eaeaec] bg-white px-3.5 py-2 font-mono text-charcoal-muted shadow-2xs">
                {PAGE_SIZE} / page
              </span>
            </div>
          </div>
        </section>

        {/* Modern Filter & Search Toolbar */}
        <div className="mt-6 rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-4 shadow-2xs">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
            {/* Search Input */}
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, strains, or SKU..."
                aria-label="Search catalogue by title or SKU"
                className="min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white pr-4 pl-10 text-sm text-charcoal placeholder:text-charcoal-muted/70 focus:border-forest focus:outline-none"
              />
            </div>

            {/* Category Dropdown */}
            <div className="md:col-span-4">
              <label htmlFor="category-filter" className="sr-only">
                Filter by product category
              </label>
              <select
                id="category-filter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm font-semibold text-[#191919] focus:border-forest focus:outline-none"
              >
                {categoryOptions.map((category) => {
                  const count =
                    category === 'All' ? products.length : (categoryCounts.get(category) ?? 0);
                  return (
                    <option key={category} value={category}>
                      {category === 'All'
                        ? `All Categories (${count})`
                        : `${category} (${count})`}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 md:col-span-3">
              <SlidersHorizontal
                className="hidden h-4 w-4 shrink-0 text-charcoal-muted sm:block"
                aria-hidden="true"
              />
              <label htmlFor="sort-catalogue" className="sr-only">
                Sort products
              </label>
              <select
                id="sort-catalogue"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white px-3.5 text-sm font-medium text-charcoal focus:border-forest focus:outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High (£)</option>
                <option value="price-desc">Price: High to Low (£)</option>
                <option value="name-asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#eaeaec] pt-3 text-xs">
              <span className="text-charcoal-muted">Active filters:</span>
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#fdf3f9] px-3 py-1 font-semibold text-forest hover:bg-forest hover:text-white"
                >
                  <span>{selectedCategory}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              {searchQuery.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-semibold text-charcoal ring-1 ring-[#d6d6dc] hover:ring-forest"
                >
                  <span>&ldquo;{searchQuery.trim()}&rdquo;</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="ml-auto font-semibold text-charcoal-muted underline underline-offset-4 hover:text-forest"
              >
                Reset all
              </button>
            </div>
          )}
        </div>

        {/* Results Meta Row */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-muted tabular-nums">
          <span>
            {visibleProducts.length > 0
              ? `Showing ${pageStart + 1}–${Math.min(pageStart + PAGE_SIZE, visibleProducts.length)} of ${visibleProducts.length} products`
              : 'Showing 0 products'}
          </span>
          {totalPages > 1 && (
            <span className="font-mono">
              Page {safePage} of {totalPages}
            </span>
          )}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-2xl border border-[#eaeaec] bg-[#f8f7fa]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-6 rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-10 text-center text-sm text-charcoal-muted">
            {error}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-12 text-center">
            <p className="font-display text-xl text-[#191919]">No products match your filters</p>
            <p className="mt-2 text-sm text-charcoal-muted">
              Try clearing your search term or switching back to All Categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="mt-5 min-h-[44px] rounded-xl bg-forest px-6 py-2.5 text-sm font-bold text-white hover:bg-forest-deep"
            >
              Reset Filters
            </button>
            <div className="mt-6 flex flex-col items-center gap-2">
              <span className="text-xs text-charcoal-muted">Can&apos;t find what you&apos;re looking for?</span>
              <ContactIconRow
                variant="compact-buttons"
                location="search_empty"
                pageType="shop_empty"
                params={{ ctx: 'general', page: '/shop', title: 'Shop Search' }}
                className="justify-center"
              />
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
              {paginatedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  showWholesalePricing={wholesaleView}
                />
              ))}
            </div>

            {/* Numbered Pagination (30 per page) */}
            {totalPages > 1 && (
              <nav
                aria-label="Shop pagination"
                className="mt-12 flex flex-wrap items-center justify-center gap-2"
              >
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#eaeaec] bg-white px-3.5 text-xs font-bold text-charcoal transition-colors hover:border-forest hover:text-forest disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Prev</span>
                </button>

                {pageNumbers.map((entry, idx) =>
                  entry === 'ellipsis' ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-2 text-xs font-semibold text-charcoal-muted"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => goToPage(entry)}
                      aria-current={entry === safePage ? 'page' : undefined}
                      className={`min-h-[40px] min-w-[40px] rounded-xl px-3 text-xs font-bold tabular-nums transition-colors ${
                        entry === safePage
                          ? 'bg-forest text-white shadow-xs'
                          : 'border border-[#eaeaec] bg-white text-charcoal hover:border-forest hover:text-forest'
                      }`}
                    >
                      {entry}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#eaeaec] bg-white px-3.5 text-xs font-bold text-charcoal transition-colors hover:border-forest hover:text-forest disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
