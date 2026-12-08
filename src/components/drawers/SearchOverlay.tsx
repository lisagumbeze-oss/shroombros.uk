import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import { formatGbp } from '../../shared/compliance';
import { PUBLIC_DEMO_PRODUCTS } from '../../shared/demoCatalogue';
import type { PublicProduct } from '../../shared/types';
import { MediaFrame } from '../ui/MediaFrame';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const { navigate } = useRouter();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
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
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const results = useMemo<PublicProduct[]>(() => {
    const term = query.trim().toLowerCase();
    if (!term) return PUBLIC_DEMO_PRODUCTS.slice(0, 4);
    return PUBLIC_DEMO_PRODUCTS.filter((product) => {
      const haystack = [
        product.name,
        product.sku,
        product.category,
        product.subtitle,
        product.searchMetadata.searchableText,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [query]);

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
      className="fixed inset-0 z-50 flex items-start justify-center bg-charcoal/50 px-3 pt-12 backdrop-blur-xs sm:px-4 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Search demonstration catalogue"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-charcoal/15 bg-paper shadow-2xl">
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
            placeholder="Search demo merchandise, SKU, or material..."
            aria-label="Search demonstration merchandise"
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
              {query.trim() ? `Matching demo items (${results.length})` : 'Published Demo Merchandise'}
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
              No published demo merchandise matched &ldquo;{query}&rdquo;. Staged unpublished items
              are excluded from public search.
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
                      {formatGbp(product.priceGbp)}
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
