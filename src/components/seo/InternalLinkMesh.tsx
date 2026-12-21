import React from 'react';
import { ArrowUpRight, BookOpen, Compass, ExternalLink } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import { getPageLinkPlan } from '../../generated/linkPlan';

interface SmartLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
  children: React.ReactNode;
}

export function SmartLink({ to, onClick, children, ...rest }: SmartLinkProps) {
  const { navigate } = useRouter();
  return (
    <a
      href={to}
      data-autolink="1"
      onClick={(e) => {
        if (onClick) onClick(e);
        if (
          e.defaultPrevented ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          e.button !== 0
        ) {
          return;
        }
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

function titleCaseAnchor(anchor: string): string {
  return anchor
    .split(' ')
    .map((word) => {
      const upper = word.toUpperCase();
      if (upper === 'UK' || upper === 'DMT' || upper === 'MVP' || upper === 'FAQ' || upper === 'GDPR') {
        return upper;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function InternalLinkMesh({ currentPath }: { currentPath: string }) {
  const plan = getPageLinkPlan(currentPath);
  if (!plan) return null;

  // Deduplicate against current path for dynamic /shop/:slug or /blog/:slug pages
  const normalizedCurrent = currentPath === '/' ? '/' : currentPath.replace(/\/+$/, '');
  const contextualLinks = plan.contextualLinks.filter((l) => l.target !== normalizedCurrent);
  const relatedLinks = plan.relatedLinks.filter((l) => l.target !== normalizedCurrent);
  const outboundLinks = plan.outboundLinks;

  const homeLink = contextualLinks.find((l) => l.target === '/');
  const otherContextual = contextualLinks.filter((l) => l.target !== '/');

  return (
    <section
      aria-label="Explore Shroom Bros UK and Official References"
      className="border-t border-[#eaeaec] bg-[#faf9fb]"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Contextual Internal Links (Keyword Registry Anchors) */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-forest uppercase">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Explore Our Storefront</span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-charcoal-muted">
              {homeLink ? (
                <>
                  Explore more at{' '}
                  <SmartLink
                    to={homeLink.target}
                    className="font-semibold text-[#191919] underline decoration-forest/40 underline-offset-2 transition-colors hover:text-forest"
                  >
                    {homeLink.anchor}
                  </SmartLink>
                  , or jump directly to our core collections and guides:
                </>
              ) : (
                <>
                  Browse our curated UK and international collections, wholesale tiers, and editorial
                  guides across Shroom Bros UK:
                </>
              )}
            </p>
            <nav aria-label="Popular categories and guides" className="mt-3.5 flex flex-wrap gap-2">
              {otherContextual.map((link) => (
                <SmartLink
                  key={link.target}
                  to={link.target}
                  className="inline-flex items-center gap-1 rounded-full border border-[#eaeaec] bg-white px-3 py-1.5 text-xs font-medium text-[#191919] transition-colors hover:border-forest hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <span>{titleCaseAnchor(link.anchor)}</span>
                </SmartLink>
              ))}
            </nav>
          </div>

          {/* Related Pages Block (3 to 6 items) */}
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-forest uppercase">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Related Pages &amp; Guides</span>
            </div>
            <ul className="mt-3 space-y-2">
              {relatedLinks.map((link) => (
                <li key={link.target}>
                  <SmartLink
                    to={link.target}
                    className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#191919] transition-colors hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                  >
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-charcoal-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-forest"
                      aria-hidden="true"
                    />
                    <span>{titleCaseAnchor(link.anchor)}</span>
                  </SmartLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Vetted Outbound References (Strictly 2 to 3 per page) */}
          <div className="lg:col-span-3">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-charcoal-muted uppercase">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Official References</span>
            </div>
            <ul className="mt-3 space-y-2.5">
              {outboundLinks.map((out) => (
                <li key={out.id} className="text-xs leading-relaxed">
                  <a
                    href={out.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-autolink="1"
                    className="font-semibold text-[#191919] underline decoration-charcoal/25 underline-offset-2 transition-colors hover:text-forest hover:decoration-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                  >
                    {out.anchor}
                  </a>
                  <span className="mt-0.5 block text-[11px] text-charcoal-muted">
                    {out.description}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
