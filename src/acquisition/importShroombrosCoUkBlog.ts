import 'dotenv/config';
import { getDb } from '../db/client.ts';
import { blogPosts } from '../db/schema.ts';

interface WpPost {
  id: number;
  slug: string;
  date_gmt?: string;
  date: string;
  link: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  _embedded?: {
    'wp:featuredmedia'?: Array<{ source_url?: string }>;
    'wp:term'?: Array<Array<{ taxonomy?: string; name?: string }>>;
    author?: Array<{ name?: string }>;
  };
}

function decodeHtmlEntities(input: string | null | undefined): string {
  if (!input) return '';
  return input
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&#038;/g, '&')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&hellip;/g, '…')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .trim();
}

function stripHtml(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

function localizeHtml(html: string): string {
  return html
    .replace(/https?:\/\/(?:www\.)?shroombros\.co\.uk\/(?!wp-content\/)/gi, 'https://shroombros.uk/')
    .replace(/support@shroombros\.co\.uk/gi, 'support@shroombros.uk')
    .replace(/shroombros\.co\.uk(?!\/wp-content\/)/gi, 'shroombros.uk');
}

async function main() {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL is not configured.');
  }

  console.log('Fetching blog posts from https://shroombros.co.uk/wp-json/wp/v2/posts ...');
  const res = await fetch(
    'https://shroombros.co.uk/wp-json/wp/v2/posts?per_page=100&_embed=1',
    {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch posts: HTTP ${res.status}`);
  }

  const wpPosts = (await res.json()) as WpPost[];
  console.log(`Fetched ${wpPosts.length} posts from shroombros.co.uk.`);

  // Clear existing blog posts and replace with shroombros.co.uk posts
  await db.delete(blogPosts);
  console.log('Cleared existing blog_posts table.');

  let inserted = 0;
  for (const post of wpPosts) {
    const title = decodeHtmlEntities(post.title?.rendered ?? post.slug);
    const rawHtml = post.content?.rendered ?? '';
    const contentHtml = localizeHtml(rawHtml);
    const contentText = stripHtml(contentHtml);
    const rawExcerpt = stripHtml(post.excerpt?.rendered ?? '');
    const excerpt =
      rawExcerpt.length > 0
        ? rawExcerpt.slice(0, 320)
        : contentText.slice(0, 260) + (contentText.length > 260 ? '…' : '');

    const featuredImageUrl =
      post._embedded?.['wp:featuredmedia']?.[0]?.source_url ?? '';

    const terms = (post._embedded?.['wp:term'] ?? []).flat();
    const categoryTerm = terms.find((t) => t.taxonomy === 'category')?.name;
    const category = decodeHtmlEntities(categoryTerm || 'Mushroom Guides');
    const tags = terms
      .filter((t) => t.taxonomy === 'post_tag' && t.name)
      .map((t) => decodeHtmlEntities(t.name));

    const authorName =
      decodeHtmlEntities(post._embedded?.author?.[0]?.name) || 'Shroom Bros Editorial';

    const publishedAt = new Date(post.date_gmt ? `${post.date_gmt}Z` : post.date);

    await db.insert(blogPosts).values({
      slug: post.slug,
      title,
      excerpt,
      contentHtml,
      contentText,
      featuredImageUrl,
      authorName,
      category,
      tags,
      sourceUrl: post.link,
      publishedAt: Number.isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
    });
    inserted++;
  }

  console.log(`Successfully imported ${inserted} blog posts into Neon PostgreSQL.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
