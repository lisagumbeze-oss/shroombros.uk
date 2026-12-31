import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import { fetchPublishedCatalogueWithMeta } from '../../services/catalogueClient';
import { getProductPriceDisplay } from '../../shared/compliance';
import { PUBLIC_DEMO_PRODUCTS } from '../../shared/demoCatalogue';
import type { PublicProduct } from '../../shared/types';
import { ContactIconRow } from '../ui/ContactIcons';
import { MediaFrame } from '../ui/MediaFrame';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const { navigate } = useRouter();
  const [query, setQuery] = useState('');
  const [catalogue, setCatalogue] = useState<PublicProduct[]>(PUBLIC_DEMO_PRODUCTS);
  const [isDemoCatalogue, setIsDemoCatalogue] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetchPublishedCatalogueWithMeta()
      .then((res) => {
        if (!active) return;
        setCatalogue(res.products);
        setIsDemoCatalogue(res.isDemoCatalogue);
      })
      .catch(() => {
        // Fallback already handled inside catalogueClient
      });

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const results = useMemo<PublicProduct[]>(() => {
    const term = query.trim().toLowerCase();
    if (!term) return catalogue.slice(0, 6);
    return catalogue.filter((product) => {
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
      return haystack.includes(term);
    });
  }, [query, catalogue]);

  if (!isOpen) return null;

  const handleSelectProduct = (slug: string) => {
    onClose();
    navigate(`/shop/${slug}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClose();
    const encoded = encodeURIComponent(query.trim());
    navigate(encoded ? `/shop?q=${encoded}` : '/shop');
  };

  return (
    <div
      className="sb-backdrop-in fixed inset-0 z-50 flex items-start justify-center bg-charcoal/50 px-3 pt-12 backdrop-blur-xs sm:px-4 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Search retail catalogue"
    >
      <div className="sb-modal-in w-full max-w-2xl overflow-hidden rounded-xl border border-charcoal/15 bg-paper shadow-2xl">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 border-b border-charcoal/10 px-3 py-3 sm:gap-3 sm:px-6"
        >
          <Search className="h-5 w-5 shrink-0 text-charcoal-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isDemoCatalogue
                ? 'Search demo merchandise, SKU, or material...'
                : 'Search merchandise, art prints, SKU, or brand...'
            }
            aria-label="Search retail merchandise"
            className="h-11 min-w-0 flex-1 bg-transparent text-base text-charcoal placeholder:text-charcoal-muted/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-charcoal-muted hover:bg-cream-surface hover:text-charcoal"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>

        <div className="max-h-[65vh] overflow-y-auto p-4 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2 text-xs text-charcoal-muted">
            <span>
              {query.trim()
                ? `Matching items (${results.length})`
                : isDemoCatalogue
                  ? 'Published Demo Merchandise'
                  : 'Published UK Retail Merchandise'}
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/shop');
              }}
              className="min-h-[36px] shrink-0 font-medium text-forest hover:underline"
            >
              View full catalogue
            </button>
          </div>

          {results.length === 0 ? (
            <div className="rounded-lg border border-charcoal/10 bg-cream p-6 text-center text-sm text-charcoal-muted">
              <p>
                No published merchandise matched &ldquo;{query}&rdquo;. Staged unpublished items are
                excluded from public search.
              </p>
              <div className="mt-4 flex flex-col items-center gap-2">
                <span className="text-xs font-semibold text-charcoal">
                  Looking for something specific? Ask our team:
                </span>
                <ContactIconRow
                  variant="compact-buttons"
                  location="search_empty"
                  pageType="search_overlay"
                  params={{ ctx: 'general', page: '/shop', title: 'Product Search' }}
                  className="justify-center"
                />
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-charcoal/10">
              {results.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectProduct(product.slug)}
                    className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-cream/80 sm:gap-4"
                  >
                    <div className="w-16 shrink-0 overflow-hidden rounded-md border border-charcoal/10 sm:w-20">
                      <MediaFrame
                        src={product.images[0]?.url ?? ''}
                        alt={product.name}
                        aspect="4:3"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-medium text-charcoal sm:text-base">
                        {product.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-charcoal-muted">
                        {product.category} · <span className="font-mono">{product.sku}</span>
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-charcoal tabular-nums">
                      {getProductPriceDisplay(product).label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
