import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { neon } from '@neondatabase/serverless';
import type { TopicQueueItem } from './blog-plan.ts';

const ROOT = process.cwd();
const QUEUE_PATH = path.join(ROOT, 'seo', 'topic-queue.json');
const CALENDAR_JSON_PATH = path.join(ROOT, 'seo', 'content-calendar.json');

async function main() {
  const slug = process.argv[2]?.trim();
  if (!slug) {
    console.error('Usage: npm run blog:unpublish -- <slug>');
    process.exit(1);
  }

  if (process.env.DATABASE_URL) {
    const sql = neon(process.env.DATABASE_URL);
    const deleted = await sql`DELETE FROM blog_posts WHERE slug = ${slug} RETURNING slug`;
    console.log(`[blog:unpublish] Removed ${deleted.length} row(s) from Neon blog_posts for slug "${slug}".`);
  }

  if (fs.existsSync(QUEUE_PATH)) {
    const queue = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8')) as {
      updatedAt: string;
      topics: TopicQueueItem[];
    };
    for (const t of queue.topics) {
      if (t.slug === slug) {
        t.status = 'unpublished';
      }
    }
    queue.updatedAt = new Date().toISOString();
    fs.writeFileSync(QUEUE_PATH, `${JSON.stringify(queue, null, 2)}\n`, 'utf8');
    if (fs.existsSync(CALENDAR_JSON_PATH)) {
      const cal = JSON.parse(fs.readFileSync(CALENDAR_JSON_PATH, 'utf8')) as {
        updatedAt: string;
        entries: TopicQueueItem[];
      };
      for (const e of cal.entries) {
        if (e.slug === slug) e.status = 'unpublished';
      }
      cal.updatedAt = queue.updatedAt;
      fs.writeFileSync(CALENDAR_JSON_PATH, `${JSON.stringify(cal, null, 2)}\n`, 'utf8');
    }
    console.log(`[blog:unpublish] Marked "${slug}" as unpublished in seo/topic-queue.json & seo/content-calendar.json.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
