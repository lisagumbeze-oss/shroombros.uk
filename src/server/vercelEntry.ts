import type { Express } from 'express';
import type { IncomingMessage, ServerResponse } from 'http';
import { createApp } from './app.ts';

let cachedApp: Express | null = null;
let cachedInitErrorMessage: string | null = null;

function restoreVercelRewrittenPath(req: IncomingMessage): void {
  const rawUrl = req.url || '/api';
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    if (parsed.searchParams.has('__vercel_path')) {
      const captured = parsed.searchParams.get('__vercel_path') ?? '';
      parsed.searchParams.delete('__vercel_path');
      const normalizedSegment = captured.replace(/^\/+/, '');
      const restoredPath = normalizedSegment ? `/api/${normalizedSegment}` : '/api';
      const remainingQuery = parsed.searchParams.toString();
      req.url = remainingQuery ? `${restoredPath}?${remainingQuery}` : restoredPath;
    }
  } catch {
    // Keep original req.url if URL parsing fails
  }
}

function getOrCreateApp(): Express | null {
  if (cachedApp) {
    return cachedApp;
  }
  if (cachedInitErrorMessage) {
    return null;
  }
  try {
    cachedApp = createApp();
    return cachedApp;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown server initialisation error';
    cachedInitErrorMessage = message;
    console.error('[Shroom Bros UK] Serverless Express initialization failed:', message);
    return null;
  }
}

/**
 * Pre-bundled Vercel Node.js ESM Serverless Function entrypoint.
 * Built to `/api/index.mjs` via `npm run build:api` so Vercel never executes
 * raw `.ts`/`.tsx` relative imports at runtime under `"type": "module"`.
 */
export default async function vercelApiHandler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  restoreVercelRewrittenPath(req);
  const app = getOrCreateApp();
  if (!app) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(
      JSON.stringify({
        error: 'Server configuration failed to initialise.',
        code: 'SERVER_INIT_ERROR',
        reason: cachedInitErrorMessage,
      })
    );
    return;
  }

  app(req, res);
}
