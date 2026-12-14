import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import { useRouter } from '../context/RouterContext';

interface BlogDetail {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentHtml: string;
  featuredImageUrl: string;
  authorName: string;
  category: string;
  tags: string[];
  publishedAt: string;
}

export function BlogPostPage({ slug }: { slug: string }) {
  const { navigate } = useRouter();
  const [post, setPost] = useState<BlogDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    fetch(`/api/blog/${encodeURIComponent(slug)}`)
      .then((r) => {
        if (r.status === 404) {
          if (active) {
            setNotFound(true);
            setLoading(false);
          }
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (active && data?.post) {
          setPost(data.post);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="h-96 animate-pulse rounded-2xl border border-ochre/15 bg-paper" />
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-bold text-charcoal">Article Not Found</h1>
        <p className="mt-3 text-sm text-charcoal-muted">
          This article is either unavailable or scheduled for a future publication date.
        </p>
        <button
          type="button"
          onClick={() => navigate('/magic-mushroom-blog')}
          className="mt-6 rounded-lg bg-forest px-6 py-3 text-sm font-semibold text-cream"
        >
          Back to Journal
        </button>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <button
        type="button"
        onClick={() => navigate('/magic-mushroom-blog')}
        className="inline-flex items-center gap-2 text-xs font-medium text-forest hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Shroom Bros Journal
      </button>

      <header className="mt-6">
        <p className="font-mono text-xs font-semibold text-sage uppercase">{post.category}</p>
        <h1 className="mt-2 font-display text-3xl leading-tight font-bold text-charcoal sm:text-4xl">
          {post.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-charcoal-muted">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-ochre" aria-hidden="true" />
            {post.authorName}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-ochre" aria-hidden="true" />
            {new Date(post.publishedAt).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </span>
        </div>
      </header>

      {post.featuredImageUrl && (
        <div className="mt-8 aspect-[16/9] overflow-hidden rounded-2xl border border-ochre/20 bg-paper">
          <img src={post.featuredImageUrl} alt={post.title} className="h-full w-full object-cover" />
        </div>
      )}

      <div
        className="prose prose-invert mt-8 max-w-none space-y-4 text-sm leading-relaxed text-charcoal-muted [&_a]:text-forest [&_h1]:hidden [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-charcoal [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-ochre [&_li]:ml-5 [&_li]:list-disc [&_p]:leading-relaxed [&_strong]:text-charcoal"
        dangerouslySetInnerHTML={{ __html: post.contentHtml }}
      />
    </article>
  );
}
