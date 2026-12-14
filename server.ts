import dotenv from 'dotenv';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createApp } from './src/server/app.ts';
import { validateServerEnv } from './src/server/env.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT =
  path.basename(__dirname) === 'dist' ? path.resolve(__dirname, '..') : __dirname;

/**
 * Local Development & Standalone Preview Server Runner.
 *
 * In Vercel production, frontend static assets are delivered from Vercel CDN (`dist/`)
 * and API endpoints are invoked directly through `/api/index.mjs` without running this file.
 */
async function startLocalServer(): Promise<void> {
  const env = validateServerEnv({
    projectRootDir: PROJECT_ROOT,
    requireStandaloneDist: true,
  });

  const app = createApp();

  if (!env.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Local standalone preview fallback (production hosting uses Vercel CDN, not express.static)
    const distDir = path.resolve(PROJECT_ROOT, 'dist');
    const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api')) {
        res.status(404).json({ error: 'API endpoint not found.' });
        return;
      }
      const candidateAsset = path.join(distDir, req.path.replace(/^\/+/, ''));
      if (
        req.path !== '/' &&
        candidateAsset.startsWith(distDir) &&
        fs.existsSync(candidateAsset) &&
        fs.statSync(candidateAsset).isFile()
      ) {
        res.sendFile(candidateAsset);
        return;
      }
      res.status(200).type('html').send(indexHtml);
    });
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Shroom Bros UK server (${env.nodeEnv}) listening on http://0.0.0.0:${env.port}`);
  });
}

startLocalServer().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown startup failure';
  console.error(`Shroom Bros UK startup error: ${message}`);
  process.exit(1);
});
