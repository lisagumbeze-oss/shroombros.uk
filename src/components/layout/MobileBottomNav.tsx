import React from 'react';
import { Home, PackageSearch, Search, ShoppingBag, Store } from 'lucide-react';
import { useBag } from '../../context/BagContext';
import { useRouter } from '../../context/RouterContext';

interface MobileBottomNavProps {
  onOpenSearch: () => void;
}

export function MobileBottomNav({ onOpenSearch }: MobileBottomNavProps) {
  const { currentPath, navigate } = useRouter();
  const { totalCount, openBag } = useBag();

  const isHome = currentPath === '/';
  const isShop =
    currentPath === '/shop' ||
    currentPath.startsWith('/shop/') ||
    currentPath.startsWith('/product-category/');
  const isTrack =
    currentPath === '/track-your-order' ||
    currentPath === '/tracking-order' ||
    currentPath === '/parcel-panel';

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#eaeaec] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(36,39,45,0.06)] backdrop-blur-md md:hidden"
    >
      <div className="grid h-16 grid-cols-5">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-current={isHome ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
            isHome ? 'text-forest' : 'text-charcoal-muted hover:text-charcoal'
          }`}
        >
          {isHome && (
            <span className="absolute top-0 h-0.5 w-8 rounded-b bg-forest" aria-hidden="true" />
          )}
          <Home className="h-5 w-5" aria-hidden="true" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/shop')}
          aria-current={isShop ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
            isShop ? 'text-forest' : 'text-charcoal-muted hover:text-charcoal'
          }`}
        >
          {isShop && (
            <span className="absolute top-0 h-0.5 w-8 rounded-b bg-forest" aria-hidden="true" />
          )}
          <Store className="h-5 w-5" aria-hidden="true" />
          <span>Shop</span>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-charcoal-muted transition-colors hover:text-forest"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
          <span>Search</span>
        </button>

        <button
          type="button"
          onClick={openBag}
          aria-label={`Shopping bag, ${totalCount} items`}
          className="relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-charcoal-muted transition-colors hover:text-forest"
        >
          <span className="relative">
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-forest px-1 text-[10px] font-bold text-white tabular-nums">
                {totalCount}
              </span>
            )}
          </span>
          <span>Bag</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/track-your-order')}
          aria-current={isTrack ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
            isTrack ? 'text-forest' : 'text-charcoal-muted hover:text-charcoal'
          }`}
        >
          {isTrack && (
            <span className="absolute top-0 h-0.5 w-8 rounded-b bg-forest" aria-hidden="true" />
          )}
          <PackageSearch className="h-5 w-5" aria-hidden="true" />
          <span>Track</span>
        </button>
      </div>
    </nav>
  );
}
