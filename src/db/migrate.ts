import dotenv from 'dotenv';
import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Explicit CLI Migration Runner (Never executed automatically on serverless cold start).
 * Uses DIRECT_DATABASE_URL where available, falling back to DATABASE_URL.
 */
async function runMigrations(): Promise<void> {
  const connectionString =
    process.env.DIRECT_DATABASE_URL?.trim() || process.env.DATABASE_URL?.trim();

  if (!connectionString || !connectionString.startsWith('postgres')) {
    console.error(
      'Migration aborted: DIRECT_DATABASE_URL (or DATABASE_URL) is not configured with a valid Neon PostgreSQL URL.'
    );
    process.exit(1);
  }

  const pool = new Pool({ connectionString, max: 1 });
  const db = drizzle(pool);
  const migrationsFolder = path.resolve(__dirname, '../../drizzle');

  try {
    console.log(`Applying Drizzle migrations from ${migrationsFolder}...`);
    await migrate(db, { migrationsFolder });
    console.log('Migrations completed successfully.');
  } finally {
    await pool.end();
  }
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
