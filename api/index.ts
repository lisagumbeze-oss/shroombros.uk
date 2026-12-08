import { createApp } from '../src/server/app.ts';

/**
 * Vercel Node.js Function Entrypoint (`/api/*` -> `/api/index.ts`).
 *
 * Exports the configured Express application directly without calling `.listen()`,
 * adhering to Vercel Serverless Function lifecycle requirements.
 */
const app = createApp();

export default app;
