import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface RouterContextValue {
  currentPath: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function normalizePathname(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  return rawPath.replace(/\/+$/, '') || '/';
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [locationState, setLocationState] = useState<{ pathname: string; search: string }>(() => ({
    pathname: normalizePathname(window.location.pathname),
    search: window.location.search,
  }));

  useEffect(() => {
    const handlePopState = () => {
      setLocationState({
        pathname: normalizePathname(window.location.pathname),
        search: window.location.search,
      });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.origin);
    const nextPathname = normalizePathname(url.pathname);
    const nextSearch = url.search;
    const fullTarget = `${nextPathname}${nextSearch}`;

    if (
      nextPathname !== normalizePathname(window.location.pathname) ||
      nextSearch !== window.location.search
    ) {
      window.history.pushState({}, '', fullTarget);
      setLocationState({ pathname: nextPathname, search: nextSearch });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <RouterContext.Provider
      value={{
        currentPath: locationState.pathname,
        searchParams: new URLSearchParams(locationState.search),
        navigate,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}
