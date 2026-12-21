import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, Search, Sparkles } from 'lucide-react';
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

  const limit = 12;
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

  const showFeatured = page === 1 && !search.trim() && category === 'All' && posts.length > 0;
  const featuredPost = showFeatured ? posts[0] : null;
  const gridPosts = showFeatured ? posts.slice(1) : posts;

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        {/* Modern Magazine Hero */}
        <section className="hero-light-banner rounded-3xl border border-[#eaeaec] p-6 sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shroom Bros UK Journal</span>
              </div>
              <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-5xl">
                Blog &amp; News
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal-muted sm:text-base">
                Guides, strain profiles, dosing methods, and UK news from the Shroom Bros editorial
                team.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-charcoal-muted tabular-nums">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#eaeaec] bg-white px-3.5 py-2 font-semibold text-[#191919] shadow-2xs">
                <BookOpen className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                {loading ? 'Loading...' : `${total} articles`}
              </span>
            </div>
          </div>

          {/* Search & Category Controls */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-charcoal-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search articles, strains, guides..."
                className="min-h-[44px] w-full rounded-xl border border-[#d6d6dc] bg-white pr-4 pl-10 text-sm text-charcoal placeholder:text-charcoal-muted focus:border-forest focus:outline-none"
              />
            </div>

            {categories.length > 0 && (
              <select
                aria-label="Filter blog by category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="min-h-[44px] rounded-xl border border-[#d6d6dc] bg-white px-4 text-sm font-medium text-charcoal focus:border-forest focus:outline-none"
              >
                <option value="All">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>
        </section>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-[#eaeaec] bg-[#f8f7fa]"
              />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#eaeaec] bg-[#f8f7fa] p-12 text-center">
            <p className="font-display text-xl text-[#191919]">No articles found</p>
            <p className="mt-2 text-sm text-charcoal-muted">
              Try a different keyword or switch back to All Categories.
            </p>
          </div>
        ) : (
          <>
            {/* Featured Lead Story */}
            {featuredPost && (
              <article
                onClick={() => navigate(`/blog/${featuredPost.slug}`)}
                className="group mt-8 grid cursor-pointer grid-cols-1 overflow-hidden rounded-3xl border border-[#eaeaec] bg-white shadow-xs transition-all hover:border-forest/40 hover:shadow-[0_14px_34px_rgba(200,18,132,0.09)] lg:grid-cols-12"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#f8f7fa] lg:col-span-6 lg:aspect-auto">
                  {featuredPost.featuredImageUrl ? (
                    <img
                      src={featuredPost.featuredImageUrl}
                      alt={featuredPost.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="hero-light-banner flex h-full min-h-[240px] w-full items-center justify-center font-display text-lg text-forest">
                      SHROOM BROS JOURNAL
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6 lg:p-10">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="rounded-full bg-[#fdf3f9] px-3 py-1 text-[11px] font-bold tracking-wider text-forest uppercase">
                      Featured · {featuredPost.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-charcoal-muted">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {new Date(featuredPost.publishedAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <h2 className="mt-4 font-display text-2xl leading-snug text-[#191919] transition-colors group-hover:text-forest sm:text-3xl">
                    {featuredPost.title}
                  </h2>

                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-charcoal-muted">
                    {featuredPost.excerpt}
                  </p>

                  <div className="mt-6">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-forest">
                      <span>Read Full Article</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </article>
            )}

            {/* Article Grid */}
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {gridPosts.map((post) => (
                <article
                  key={post.id}
                  onClick={() => navigate(`/blog/${post.slug}`)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#eaeaec] bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-[0_12px_28px_rgba(200,18,132,0.09)]"
                >
                  <div className="aspect-[16/10] overflow-hidden border-b border-[#eaeaec] bg-[#f8f7fa]">
                    {post.featuredImageUrl ? (
                      <img
                        src={post.featuredImageUrl}
                        alt={post.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="hero-light-banner flex h-full w-full items-center justify-center font-display text-sm text-forest">
                        SHROOM BROS JOURNAL
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="rounded-full bg-[#fdf3f9] px-2.5 py-0.5 font-bold text-forest uppercase">
                        {post.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-charcoal-muted">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {new Date(post.publishedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <h2 className="mt-3 line-clamp-2 font-display text-lg leading-snug text-[#191919] transition-colors group-hover:text-forest">
                      {post.title}
                    </h2>
                    <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-charcoal-muted">
                      {post.excerpt}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-[#eaeaec] pt-3 text-xs font-bold text-forest">
                      <span>Read Article</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[40px] rounded-xl border border-[#eaeaec] bg-white px-4 text-xs font-bold text-charcoal hover:border-forest hover:text-forest disabled:opacity-40"
            >
              ← Previous
            </button>
            <span className="font-mono text-xs text-charcoal-muted">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-h-[40px] rounded-xl border border-[#eaeaec] bg-white px-4 text-xs font-bold text-charcoal hover:border-forest hover:text-forest disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
