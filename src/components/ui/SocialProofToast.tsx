import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';

interface SocialProofNotice {
  id: string;
  type: 'purchase' | 'new_arrival' | 'low_stock' | 'delivery_info' | 'crypto_promo';
  productId: string | null;
  productSlug: string | null;
  productName: string;
  productImage: string;
  productUrl: string;
  productKind: 'retail' | 'promo';
  locationLabel: string | null;
  timeBucket: string | null;
  headline: string;
  subline: string;
}

interface SocialProofFeed {
  enabled: boolean;
  mode: 'purchases' | 'truthful_fallback' | 'disabled';
  items: SocialProofNotice[];
  config: {
    displaySeconds: number;
    startDelaySeconds: number;
    intervalSeconds: number;
    maxPerSession: number;
  };
}

const EXCLUDED_PATH_PREFIXES = [
  '/checkout',
  '/admin',
  '/privacy',
  '/terms',
  '/contact',
  '/track-your-order',
  '/tracking-order',
  '/parcel-panel',
];

const SESSION_OFF_KEY = 'sb_social_proof_off';

function isSessionOptedOut(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_OFF_KEY) === '1';
  } catch {
    return false;
  }
}

function setSessionOptedOut(): void {
  try {
    window.sessionStorage.setItem(SESSION_OFF_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export function SocialProofToast() {
  const { currentPath, navigate } = useRouter();
  const [feed, setFeed] = useState<SocialProofFeed | null>(null);
  const [activeNotice, setActiveNotice] = useState<SocialProofNotice | null>(null);
  const [optedOut, setOptedOut] = useState<boolean>(() => isSessionOptedOut());
  const pausedRef = useRef(false);
  const shownIdsRef = useRef<Set<string>>(new Set());
  const shownCountRef = useRef(0);

  const isExcludedRoute = EXCLUDED_PATH_PREFIXES.some(
    (prefix) => currentPath === prefix || currentPath.startsWith(`${prefix}/`)
  );

  // Fetch sanitized feed once after browser idle
  useEffect(() => {
    if (optedOut) return;
    let cancelled = false;

    const load = () => {
      fetch('/api/social-proof')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: SocialProofFeed | null) => {
          if (!cancelled && data?.enabled && Array.isArray(data.items) && data.items.length > 0) {
            setFeed(data);
          }
        })
        .catch(() => undefined);
    };

    const idleWin = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof idleWin.requestIdleCallback === 'function') {
      const id = idleWin.requestIdleCallback(load, { timeout: 3500 });
      return () => {
        cancelled = true;
        idleWin.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(load, 2500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [optedOut]);

  // Dismiss immediately when navigating to an excluded route
  useEffect(() => {
    if (isExcludedRoute && activeNotice) {
      setActiveNotice(null);
    }
  }, [isExcludedRoute, activeNotice]);

  // Esc key dismissal
  useEffect(() => {
    if (!activeNotice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveNotice(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeNotice]);

  // Scheduling loop (respects display time, hover/focus pause, tab visibility, session cap)
  useEffect(() => {
    if (!feed || !feed.enabled || optedOut || isExcludedRoute) return;

    const { displaySeconds, startDelaySeconds, intervalSeconds, maxPerSession } = feed.config;
    const displayMs = Math.max(3000, displaySeconds * 1000);
    const intervalMs = Math.max(15000, intervalSeconds * 1000);
    const startMs = Math.max(5000, startDelaySeconds * 1000);

    let showTimer: number | null = null;
    let hideTimer: number | null = null;

    const pickNextNotice = (): SocialProofNotice | null => {
      if (shownCountRef.current >= maxPerSession) return null;
      const currentSlug = currentPath.startsWith('/shop/')
        ? currentPath.slice('/shop/'.length)
        : null;

      for (const item of feed.items) {
        if (shownIdsRef.current.has(item.id)) continue;
        if (currentSlug && item.productSlug === currentSlug) continue;
        return item;
      }
      return null;
    };

    const scheduleHide = (remainingMs: number) => {
      hideTimer = window.setTimeout(() => {
        if (pausedRef.current || document.hidden) {
          scheduleHide(1000);
          return;
        }
        setActiveNotice(null);
        if (shownCountRef.current < maxPerSession) {
          scheduleNext(intervalMs);
        }
      }, remainingMs);
    };

    const scheduleNext = (delayMs: number) => {
      showTimer = window.setTimeout(() => {
        if (document.hidden || pausedRef.current) {
          scheduleNext(5000);
          return;
        }
        const next = pickNextNotice();
        if (!next) return;
        shownIdsRef.current.add(next.id);
        shownCountRef.current += 1;
        setActiveNotice(next);
        scheduleHide(displayMs);
      }, delayMs);
    };

    scheduleNext(shownCountRef.current === 0 ? startMs : intervalMs);

    return () => {
      if (showTimer !== null) window.clearTimeout(showTimer);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
    };
  }, [feed, optedOut, isExcludedRoute, currentPath]);

  if (!activeNotice || optedOut || isExcludedRoute) {
    return null;
  }

  const targetHref = `${activeNotice.productUrl}?utm_source=site&utm_medium=social_proof&utm_campaign=${activeNotice.type}`;

  const handleNavigate = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setActiveNotice(null);
    navigate(activeNotice.productUrl);
  };

  const handleTurnOff = () => {
    setSessionOptedOut();
    setOptedOut(true);
    setActiveNotice(null);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onFocus={() => {
        pausedRef.current = true;
      }}
      onBlur={() => {
        pausedRef.current = false;
      }}
      className="sb-modal-in fixed right-3 bottom-[238px] left-3 z-40 mx-auto max-w-[330px] sm:right-auto sm:bottom-20 sm:left-[76px] sm:mx-0 md:bottom-5 md:left-[80px]"
    >
      <div className="relative flex items-center gap-3 rounded-2xl border border-[#eaeaec] bg-white/97 p-3 pr-9 shadow-[0_12px_32px_rgba(25,25,25,0.14)] backdrop-blur-md">
        <a
          href={targetHref}
          onClick={handleNavigate}
          aria-label={`${activeNotice.headline}. ${activeNotice.subline}. View details`}
          className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-forest"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#eaeaec] bg-[#f8f7fa] p-1">
            <img
              src={activeNotice.productImage || '/logo.png'}
              alt=""
              width={48}
              height={48}
              className="max-h-full max-w-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-xs leading-snug font-bold text-[#191919]">
              {activeNotice.headline}
            </p>
            <p className="mt-1 flex items-center gap-1 truncate text-[11px] text-charcoal-muted">
              {activeNotice.type === 'purchase' ? (
                <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3 w-3 shrink-0 text-forest" aria-hidden="true" />
              )}
              <span className="truncate">{activeNotice.subline}</span>
            </p>
          </div>
        </a>

        <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={() => setActiveNotice(null)}
            aria-label="Dismiss notification"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-charcoal-muted transition-colors hover:bg-[#f8f7fa] hover:text-[#191919]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleTurnOff}
            className="px-1 text-[10px] font-medium text-charcoal-muted underline hover:text-forest"
          >
            Hide
          </button>
        </div>
      </div>
    </div>
  );
}
