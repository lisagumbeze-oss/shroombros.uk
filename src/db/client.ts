import { Pool } from '@neondatabase/serverless';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from './schema.ts';

/**
 * Serverless-Compatible Neon PostgreSQL Connection Manager.
 *
 * Designed for Vercel Node.js Functions (lhr1 -> aws-eu-west-2):
 * - Reuses pool instance across warm serverless invocations.
 * - Conservative pool limits (`max: 3`) appropriate for serverless concurrency.
 * - Never exposes DATABASE_URL to client code.
 */

export type AppDatabase = NeonDatabase<typeof schema>;

interface GlobalDbCache {
  __sbNeonPool?: Pool;
  __sbNeonDb?: AppDatabase;
}

const globalCache = globalThis as unknown as GlobalDbCache;

function cleanEnvValue(raw: string | undefined): string {
  const trimmed = raw?.trim() ?? '';
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function isDatabaseConfigured(): boolean {
  const url = cleanEnvValue(process.env.DATABASE_URL);
  return Boolean(url && !url.includes('MY_DATABASE_URL') && url.startsWith('postgres'));
}

export function getDb(): AppDatabase | null {
  if (!isDatabaseConfigured()) {
    return null;
  }

  if (!globalCache.__sbNeonPool) {
    globalCache.__sbNeonPool = new Pool({
      connectionString: cleanEnvValue(process.env.DATABASE_URL),
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  if (!globalCache.__sbNeonDb) {
    globalCache.__sbNeonDb = drizzle(globalCache.__sbNeonPool, { schema });
  }

  return globalCache.__sbNeonDb;
}

export async function checkDatabaseConnectivity(): Promise<{
  configured: boolean;
  connected: boolean;
  error?: string;
}> {
  if (!isDatabaseConfigured()) {
    return { configured: false, connected: false };
  }
  try {
    const db = getDb();
    if (!db) return { configured: false, connected: false };
    await globalCache.__sbNeonPool!.query('SELECT 1');
    return { configured: true, connected: true };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      error: error instanceof Error ? error.message : 'Database connection check failed',
    };
  }
}
