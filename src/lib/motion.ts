/**
 * Shroom Bros UK — Lightweight Motion Engine
 *
 * - Single shared IntersectionObserver for all [data-reveal] elements.
 * - Unobserves each element immediately after reveal (zero ongoing overhead).
 * - Progressive enhancement: adds html.sb-motion-ready only when JS + motion are enabled.
 * - Respects prefers-reduced-motion and Save-Data mode automatically.
 */

export function prefersReducedMotionOrSaveData(): boolean {
  if (typeof window === 'undefined') return true;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return reduced || Boolean(conn?.saveData);
}

export function initRevealObserver(root: Document | HTMLElement = document): () => void {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return () => {};
  }

  const elements = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (prefersReducedMotionOrSaveData()) {
    document.documentElement.classList.remove('sb-motion-ready');
    for (const el of elements) {
      el.dataset.revealed = 'true';
    }
    return () => {};
  }

  document.documentElement.classList.add('sb-motion-ready');

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const target = entry.target as HTMLElement;
        target.dataset.revealed = 'true';
        observer.unobserve(target);
      }
    },
    {
      rootMargin: '0px 0px -2% 0px',
      threshold: 0.01,
    }
  );

  const observed = new WeakSet<HTMLElement>();
  const observeElement = (el: HTMLElement) => {
    if (el.dataset.revealed === 'true' || observed.has(el)) return;
    observed.add(el);
    observer.observe(el);
  };

  for (const el of elements) {
    observeElement(el);
  }

  let mutationObserver: MutationObserver | null = null;
  if (typeof MutationObserver !== 'undefined') {
    const observeTarget = root instanceof Document ? (root.body ?? root.documentElement) : root;
    mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          if (node.matches('[data-reveal]')) {
            observeElement(node);
          }
          for (const descendant of node.querySelectorAll<HTMLElement>('[data-reveal]')) {
            observeElement(descendant);
          }
        }
      }
    });
    mutationObserver.observe(observeTarget, { childList: true, subtree: true });
  }

  return () => {
    mutationObserver?.disconnect();
    observer.disconnect();
  };
}
