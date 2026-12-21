import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Clock, User } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { QuestionFaqSection } from '../components/seo/QuestionFaqSection';
import { QuickAnswerBox } from '../components/seo/QuickAnswerBox';
import { useRouter } from '../context/RouterContext';
import { applyRouteSeo, setDynamicJsonLd } from '../lib/seo';
import { SITE_CONFIG } from '../services/config';

interface BlogDetail {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentHtml: string;
  contentText?: string;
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

  useEffect(() => {
    if (!post) return;
    applyRouteSeo({
      title: `${post.title} | Shroom Bros UK Blog`,
      description: post.excerpt || `${post.title} — Shroom Bros UK editorial guide.`,
      canonicalPath: `/blog/${post.slug}`,
      ogType: 'article',
      ogImage: post.featuredImageUrl || `${SITE_CONFIG.domain}/og-image.png`,
    });

    setDynamicJsonLd('article', {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.excerpt,
          image: post.featuredImageUrl || `${SITE_CONFIG.domain}/og-image.png`,
          datePublished: post.publishedAt,
          dateModified: post.publishedAt,
          author: { '@type': 'Person', name: post.authorName },
          publisher: { '@id': `${SITE_CONFIG.domain}/#organization` },
          mainEntityOfPage: `${SITE_CONFIG.domain}/blog/${post.slug}`,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_CONFIG.domain },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Blog & News',
              item: `${SITE_CONFIG.domain}/blog-news`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: post.title,
              item: `${SITE_CONFIG.domain}/blog/${post.slug}`,
            },
          ],
        },
      ],
    });

    return () => setDynamicJsonLd('article', null);
  }, [post]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="h-96 animate-pulse rounded-3xl border border-[#eaeaec] bg-[#f8f7fa]" />
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl text-[#191919]">Article Not Found</h1>
        <p className="mt-3 text-sm text-charcoal-muted">
          This article could not be found on Shroom Bros UK.
        </p>
        <button
          type="button"
          onClick={() => navigate('/blog-news')}
          className="mt-6 min-h-[44px] rounded-xl bg-forest px-6 text-sm font-bold text-white hover:bg-forest-deep"
        >
          Back to Blog &amp; News
        </button>
      </div>
    );
  }

  const wordCount = (post.contentText || post.contentHtml.replace(/<[^>]+>/g, ' '))
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readMinutes = Math.max(1, Math.round(wordCount / 220));

  return (
    <article className="bg-white">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
        <button
          type="button"
          onClick={() => navigate('/blog-news')}
          className="inline-flex items-center gap-2 text-xs font-bold text-forest hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Blog &amp; News
        </button>

        <header className="hero-light-banner mt-5 rounded-3xl border border-[#eaeaec] p-6 sm:p-9">
          <span className="inline-block rounded-full bg-white px-3 py-1 text-[11px] font-bold tracking-wider text-forest uppercase shadow-2xs ring-1 ring-forest/15">
            {post.category}
          </span>
          <h1 className="mt-3 font-display text-3xl leading-tight font-normal text-[#191919] sm:text-4xl">
            {post.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-charcoal-muted">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              {post.authorName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              {new Date(post.publishedAt).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              {readMinutes} min read
            </span>
          </div>
        </header>

        <QuickAnswerBox
          currentPath={`/blog/${post.slug}`}
          variables={{
            title: post.title,
            category: post.category,
          }}
          inline
        />

        {post.featuredImageUrl && (
          <div className="mt-8 aspect-[16/9] overflow-hidden rounded-3xl border border-[#eaeaec] bg-[#f8f7fa] shadow-xs">
            <img
              src={post.featuredImageUrl}
              alt={post.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div
          className="mt-8 max-w-none space-y-4 text-sm leading-relaxed text-charcoal-muted sm:text-[15px] [&_a]:font-bold [&_a]:text-forest [&_a]:underline [&_h1]:hidden [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-normal [&_h2]:text-[#191919] [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-normal [&_h3]:text-[#191919] [&_img]:my-5 [&_img]:rounded-2xl [&_li]:ml-5 [&_li]:list-disc [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:leading-relaxed [&_strong]:text-[#191919]"
          dangerouslySetInnerHTML={{ __html: post.contentHtml }}
        />

        {/* Bottom Storefront CTA */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#eaeaec] bg-[#fdf3f9] p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-xs font-bold tracking-wider text-forest uppercase">
              Shroom Bros UK
            </p>
            <h2 className="mt-1 font-display text-xl text-[#191919]">
              Explore Our Curated UK Shop
            </h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              Save 5% automatically on Crypto orders · Discreet tracked UK, EU &amp; International
              delivery.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="min-h-[42px] rounded-xl bg-forest px-5 text-xs font-bold text-white hover:bg-forest-deep"
            >
              Browse Shop
            </button>
            <a
              href={`${SITE_CONFIG.whatsappUrl}?text=${encodeURIComponent(
                `Hi Shroom Bros UK, I just read "${post.title}" (${SITE_CONFIG.domain}/blog/${post.slug}) and have a question.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#25D366] px-4 text-xs font-bold text-white hover:bg-[#1ebe5d]"
            >
              <WhatsAppIcon className="h-4 w-4 text-white" />
              <span>Ask on WhatsApp</span>
            </a>
          </div>
        </div>

        <QuestionFaqSection
          currentPath={`/blog/${post.slug}`}
          headingOverride="Reader Questions & Quick Answers"
          variables={{ topic: post.title }}
          compact
        />
      </div>
    </article>
  );
}
