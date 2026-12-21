import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '../components/ui/ProductCard';
import { useRouter } from '../context/RouterContext';
import { fetchPublishedCatalogueWithMeta } from '../services/catalogueClient';
import type { PublicProduct } from '../shared/types';

const BASE_CATEGORY_OPTIONS = ['All', 'MERCH'] as const;

type SortMode = 'featured' | 'price-asc' | 'price-desc';

function effectiveSortPrice(product: PublicProduct): number | null {
  const candidate = product.salePriceGbp ?? product.priceGbp;
  return candidate !== null && Number.isFinite(candidate) ? candidate : null;
}

export function ShopPage() {
  const { searchParams, navigate } = useRouter();
  const initialQuery = searchParams.get('q') ?? '';
  const initialCategory = searchParams.get('category') ?? 'All';

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [isDemoCatalogue, setIsDemoCatalogue] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageSize = 24;

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, sortMode]);

  useEffect(() => {
    setSearchQuery(searchParams.get('q') ?? '');
    const catParam = searchParams.get('category');
    if (catParam) setSelectedCategory(catParam);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedCatalogueWithMeta()
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setIsDemoCatalogue(res.isDemoCatalogue);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load the storefront catalogue.');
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
    const merged = new Set<string>(['All', ...dynamic]);
    for (const base of BASE_CATEGORY_OPTIONS) {
      if (base === 'All' || categoryCounts.has(base)) merged.add(base);
    }
    return Array.from(merged);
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
    return filtered;
  }, [products, selectedCategory, searchQuery, sortMode]);

  const showLiveCopy = !isDemoCatalogue && products.length > 0;
  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const paginatedProducts = visibleProducts.slice(pageStart, pageStart + pageSize);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="border-b border-charcoal/10 pb-8">
        <p className="text-xs font-medium tracking-wider text-forest uppercase">
          {showLiveCopy
            ? 'Verified Retail Catalogue · Non-Controlled UK Merchandise'
            : 'Demo Catalogue · Non-Controlled Merchandise'}
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-charcoal sm:text-4xl">
          {showLiveCopy ? 'Shop Official Shroom Bros UK Merchandise' : 'Shop Shroom Bros UK'}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          {showLiveCopy ? (
            <>
              Browse our live UK storefront merchandise imported from the reference catalogue
              (minimum order £100). Restricted or controlled items remain isolated in{' '}
              <a
                href="/governance"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/governance');
                }}
                className="font-medium text-forest underline underline-offset-4"
              >
                Catalogue Governance
              </a>{' '}
              pending compliance review.
            </>
          ) : (
            <>
              All listings shown below are demonstration placeholders representing non-controlled UK
              retail merchandise. Unapproved or staged product imports are excluded from this view and
              remain isolated in{' '}
              <a
                href="/governance"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/governance');
                }}
                className="font-medium text-forest underline underline-offset-4"
              >
                Catalogue Governance
              </a>
              .
            </>
          )}
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-8 flex flex-col gap-3 rounded-xl border border-[#eaeaec] bg-[#f8f7fa] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="w-full sm:w-64">
            <label htmlFor="category-filter" className="sr-only">
              Filter by product category
            </label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="min-h-[44px] w-full rounded-md border border-[#d6d6dc] bg-white px-3.5 text-sm font-medium text-charcoal focus:border-forest focus:outline-none sm:min-h-[40px]"
            >
              {categoryOptions.map((category) => {
                const count =
                  category === 'All' ? products.length : (categoryCounts.get(category) ?? 0);
                return (
                  <option key={category} value={category}>
                    {category === 'All' ? `All Categories (${count})` : `${category} (${count})`}
                  </option>
                );
              })}
            </select>
          </div>

          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="text-xs font-semibold text-forest underline underline-offset-4 hover:text-forest-deep"
            >
              Clear category
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by title or SKU..."
              aria-label="Filter catalogue by title or SKU"
              className="min-h-[44px] w-full rounded-md border border-charcoal/15 bg-paper pr-3 pl-9 text-sm text-charcoal placeholder:text-charcoal-muted/70 focus:border-forest focus:outline-none sm:min-h-[40px] sm:w-60"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-charcoal-muted" aria-hidden="true" />
            <label htmlFor="sort-catalogue" className="sr-only">
              Sort products
            </label>
            <select
              id="sort-catalogue"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="min-h-[44px] w-full rounded-md border border-charcoal/15 bg-paper px-3 text-sm text-charcoal focus:border-forest focus:outline-none sm:min-h-[40px] sm:w-auto"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High (£)</option>
              <option value="price-desc">Price: High to Low (£)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-muted tabular-nums">
        <span>
          {visibleProducts.length > 0
            ? `Showing ${pageStart + 1}–${Math.min(pageStart + pageSize, visibleProducts.length)} of ${visibleProducts.length} ${showLiveCopy ? 'published' : 'approved demo'} ${visibleProducts.length === 1 ? 'item' : 'items'}`
            : `Showing 0 ${showLiveCopy ? 'published' : 'approved demo'} items`}
        </span>
        {totalPages > 1 && (
          <span className="font-mono">
            Page {safePage} of {totalPages}
          </span>
        )}
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="aspect-[4/3] animate-pulse rounded-lg bg-cream-surface" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-lg border border-charcoal/15 bg-paper p-8 text-center text-sm text-charcoal-muted">
          {error}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="mt-6 rounded-lg border border-charcoal/15 bg-paper p-10 text-center">
          <p className="font-display text-lg font-medium text-charcoal">
            No {showLiveCopy ? 'catalogue items' : 'demonstration items'} match your filters
          </p>
          <p className="mt-2 text-sm text-charcoal-muted">
            Reset the category or search filter to view all available non-controlled merchandise.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-5 min-h-[44px] rounded-md bg-forest px-5 py-2.5 text-sm font-medium text-cream hover:bg-forest-deep"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="min-h-[40px] rounded-md border border-charcoal/20 bg-paper px-4 text-xs font-semibold text-charcoal hover:border-forest hover:text-forest disabled:opacity-40"
              >
                ← Previous
              </button>
              <span className="font-mono text-xs text-charcoal-muted tabular-nums">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setCurrentPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="min-h-[40px] rounded-md border border-charcoal/20 bg-paper px-4 text-xs font-semibold text-charcoal hover:border-forest hover:text-forest disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
