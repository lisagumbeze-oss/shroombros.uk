import React, { useEffect, useState } from 'react';
import { Calendar, Search, Sparkles } from 'lucide-react';
import { useRouter } from '../context/RouterContext';

interface BlogSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  featuredImageUrl: string;
  authorName: string;
  category: string;
  tags: string[];
  publishedAt: string;
}

export function BlogPage() {
  const { navigate } = useRouter();
  const [posts, setPosts] = useState<BlogSummary[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  const limit = 18;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (search.trim()) params.set('search', search.trim());
    if (category !== 'All') params.set('category', category);

    setLoading(true);
    fetch(`/api/blog?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setPosts(Array.isArray(data.posts) ? data.posts : []);
        setTotal(typeof data.total === 'number' ? data.total : 0);
        setCategories(Array.isArray(data.categories) ? data.categories : []);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, category]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="cosmic-hero-bg rounded-2xl border border-ochre/25 p-6 sm:p-10">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-sage uppercase">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>Mycology &amp; Culture Journal</span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-charcoal sm:text-5xl">
          Shroom Bros Journal &amp; Guides
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
          In-depth guides, strain notes, integration essays, and mycology research imported from the Shroom Bros archive,
          published 3 times per week starting January 2024.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-charcoal-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search articles, guides, and topics..."
              className="w-full rounded-lg border border-ochre/25 bg-cream/90 py-2.5 pr-4 pl-10 text-sm text-charcoal placeholder:text-charcoal-muted focus:border-forest focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter blog by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-ochre/25 bg-cream/90 px-4 py-2.5 text-sm text-charcoal focus:border-forest focus:outline-none"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-charcoal-muted">
        <span>{loading ? 'Loading articles...' : `${total} published articles (Page ${page} of ${totalPages})`}</span>
        <span className="font-mono text-ochre">Schedule: 3 posts / week since Jan 2024</span>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-xl border border-ochre/15 bg-paper" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="mt-10 rounded-xl border border-ochre/20 bg-paper p-10 text-center">
          <p className="text-sm text-charcoal-muted">No published articles matched your search.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.id}
              onClick={() => navigate(`/blog/${post.slug}`)}
              className="gold-card group flex cursor-pointer flex-col overflow-hidden rounded-xl transition-all hover:border-forest/60 hover:shadow-[0_0_24px_rgba(3,240,232,0.12)]"
            >
              <div className="aspect-[16/9] overflow-hidden border-b border-ochre/15 bg-cream">
                {post.featuredImageUrl ? (
                  <img
                    src={post.featuredImageUrl}
                    alt={post.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="cosmic-hero-bg flex h-full w-full items-center justify-center font-display text-sm text-ochre">
                    SHROOM BROS JOURNAL
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-semibold text-forest uppercase">{post.category}</span>
                  <span className="inline-flex items-center gap-1 text-charcoal-muted">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    {new Date(post.publishedAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <h2 className="mt-2.5 line-clamp-2 font-display text-base font-semibold text-charcoal group-hover:text-forest">
                  {post.title}
                </h2>
                <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-charcoal-muted">
                  {post.excerpt}
                </p>

                <div className="mt-4 border-t border-ochre/15 pt-3 text-xs font-medium text-ochre group-hover:text-forest">
                  Read article →
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="rounded-lg border border-ochre/25 bg-paper px-4 py-2 text-xs font-medium text-charcoal disabled:opacity-40"
          >
            ← Previous
          </button>
          <span className="font-mono text-xs text-charcoal-muted">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="rounded-lg border border-ochre/25 bg-paper px-4 py-2 text-xs font-medium text-charcoal disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
