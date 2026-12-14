import { and, asc, desc, eq, ilike, lte, or, sql } from 'drizzle-orm';
import { getDb } from '../../db/client.ts';
import { blogPosts, shroomdexEntries } from '../../db/schema.ts';

export interface PublicBlogPostSummary {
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

export interface PublicBlogPostDetail extends PublicBlogPostSummary {
  contentHtml: string;
  contentText: string;
  sourceUrl: string;
}

export interface ShroomdexEntryDto {
  id: string;
  slug: string;
  name: string;
  species: string;
  potencyLabel: string;
  potencyLevel: number;
  origin: string;
  visualNotes: string;
  effectsSummary: string;
  dosageGuide: string;
  imageUrl: string;
  featured: boolean;
}

export async function listPublishedBlogPosts(params: {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  includeScheduled?: boolean;
}): Promise<{
  posts: PublicBlogPostSummary[];
  total: number;
  page: number;
  limit: number;
  categories: string[];
}> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(48, Math.max(1, params.limit ?? 18));
  const offset = (page - 1) * limit;
  const now = new Date();

  const conditions = [];
  if (!params.includeScheduled) {
    conditions.push(lte(blogPosts.publishedAt, now));
  }
  if (params.category && params.category !== 'All') {
    conditions.push(eq(blogPosts.category, params.category));
  }
  if (params.search && params.search.trim()) {
    const pattern = `%${params.search.trim()}%`;
    conditions.push(or(ilike(blogPosts.title, pattern), ilike(blogPosts.excerpt, pattern)));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(blogPosts)
    .where(whereClause);

  const rows = await db
    .select({
      id: blogPosts.id,
      slug: blogPosts.slug,
      title: blogPosts.title,
      excerpt: blogPosts.excerpt,
      featuredImageUrl: blogPosts.featuredImageUrl,
      authorName: blogPosts.authorName,
      category: blogPosts.category,
      tags: blogPosts.tags,
      publishedAt: blogPosts.publishedAt,
    })
    .from(blogPosts)
    .where(whereClause)
    .orderBy(desc(blogPosts.publishedAt))
    .limit(limit)
    .offset(offset);

  const catRows = await db
    .selectDistinct({ category: blogPosts.category })
    .from(blogPosts)
    .where(params.includeScheduled ? undefined : lte(blogPosts.publishedAt, now));

  return {
    posts: rows.map((r) => ({
      ...r,
      tags: Array.isArray(r.tags) ? r.tags : [],
      publishedAt: r.publishedAt.toISOString(),
    })),
    total: countRow?.count ?? 0,
    page,
    limit,
    categories: catRows.map((c) => c.category).sort(),
  };
}

export async function getPublishedBlogPostBySlug(
  slug: string,
  includeScheduled = false
): Promise<PublicBlogPostDetail | null> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }

  const now = new Date();
  const conditions = [eq(blogPosts.slug, slug)];
  if (!includeScheduled) {
    conditions.push(lte(blogPosts.publishedAt, now));
  }

  const [row] = await db
    .select()
    .from(blogPosts)
    .where(and(...conditions))
    .limit(1);

  if (!row) return null;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    contentHtml: row.contentHtml,
    contentText: row.contentText,
    featuredImageUrl: row.featuredImageUrl,
    authorName: row.authorName,
    category: row.category,
    tags: Array.isArray(row.tags) ? row.tags : [],
    sourceUrl: row.sourceUrl,
    publishedAt: row.publishedAt.toISOString(),
  };
}

export async function listShroomdexEntries(params: {
  search?: string;
  potencyLevel?: number;
}): Promise<ShroomdexEntryDto[]> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_NOT_CONFIGURED');
  }

  const conditions = [];
  if (params.potencyLevel && params.potencyLevel >= 1 && params.potencyLevel <= 5) {
    conditions.push(eq(shroomdexEntries.potencyLevel, params.potencyLevel));
  }
  if (params.search && params.search.trim()) {
    const pattern = `%${params.search.trim()}%`;
    conditions.push(
      or(
        ilike(shroomdexEntries.name, pattern),
        ilike(shroomdexEntries.species, pattern),
        ilike(shroomdexEntries.effectsSummary, pattern)
      )
    );
  }

  const rows = await db
    .select()
    .from(shroomdexEntries)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(shroomdexEntries.sortOrder));

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    species: r.species,
    potencyLabel: r.potencyLabel,
    potencyLevel: r.potencyLevel,
    origin: r.origin,
    visualNotes: r.visualNotes,
    effectsSummary: r.effectsSummary,
    dosageGuide: r.dosageGuide,
    imageUrl: r.imageUrl,
    featured: r.featured,
  }));
}
