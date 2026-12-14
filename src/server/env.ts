import fs from 'fs';
import path from 'path';

export interface ValidatedServerEnv {
  port: number;
  nodeEnv: 'development' | 'production' | 'test';
  isProduction: boolean;
  isVercel: boolean;
  appOrigin: string | null;
  betterAuthOrigin: string | null;
}

function parseOptionalHttpOrigin(rawValue: string | undefined, varName: string): string | null {
  const trimmed = rawValue?.trim();
  if (
    !trimmed ||
    trimmed === 'MY_APP_URL' ||
    trimmed.startsWith('MY_') ||
    trimmed.includes('REPLACE_WITH')
  ) {
    return null;
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new Error(`Invalid ${varName} "${trimmed}". Expected a valid http(s) URL.`);
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new Error(`Invalid ${varName} protocol "${parsedUrl.protocol}". Use http: or https:.`);
  }
  return parsedUrl.origin;
}

export function validateServerEnv(options?: {
  projectRootDir?: string;
  requireStandaloneDist?: boolean;
}): ValidatedServerEnv {
  const rawNodeEnv = process.env.NODE_ENV ?? 'development';
  if (rawNodeEnv !== 'development' && rawNodeEnv !== 'production' && rawNodeEnv !== 'test') {
    throw new Error(
      `Invalid NODE_ENV "${rawNodeEnv}". Expected "development", "production", or "test".`
    );
  }

  const rawPort = process.env.PORT ?? '3000';
  const parsedPort = Number(rawPort);
  if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65535) {
    throw new Error(`Invalid PORT "${rawPort}". Expected an integer between 1 and 65535.`);
  }

  const appOrigin = parseOptionalHttpOrigin(process.env.APP_URL, 'APP_URL');
  const betterAuthOrigin = parseOptionalHttpOrigin(process.env.BETTER_AUTH_URL, 'BETTER_AUTH_URL');

  const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  const isProduction = rawNodeEnv === 'production';

  if (options?.requireStandaloneDist && isProduction && !isVercel && options.projectRootDir) {
    const distDir = path.resolve(options.projectRootDir, 'dist');
    const distIndex = path.join(distDir, 'index.html');
    if (!fs.existsSync(distIndex)) {
      throw new Error(
        `Missing production frontend build at "${distIndex}". Run "npm run build" before starting standalone server.`
      );
    }
  }

  return {
    port: parsedPort,
    nodeEnv: rawNodeEnv,
    isProduction,
    isVercel,
    appOrigin,
    betterAuthOrigin,
  };
}
