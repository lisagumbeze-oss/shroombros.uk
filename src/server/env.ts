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

function stripSurroundingQuotes(raw: string | undefined): string {
  const trimmed = raw?.trim() ?? '';
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseOptionalHttpOrigin(
  rawValue: string | undefined,
  varName: string,
  isVercel: boolean
): string | null {
  const cleaned = stripSurroundingQuotes(rawValue);
  if (
    !cleaned ||
    cleaned === 'MY_APP_URL' ||
    cleaned.startsWith('MY_') ||
    cleaned.includes('REPLACE_WITH')
  ) {
    return null;
  }
  const withScheme = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const parsedUrl = new URL(withScheme);
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      if (isVercel) {
        console.warn(`[env] Ignoring invalid ${varName} protocol "${parsedUrl.protocol}".`);
        return null;
      }
      throw new Error(`Invalid ${varName} protocol "${parsedUrl.protocol}". Use http: or https:.`);
    }
    return parsedUrl.origin;
  } catch (err) {
    if (isVercel) {
      console.warn(`[env] Ignoring malformed ${varName} "${cleaned}".`);
      return null;
    }
    if (err instanceof Error && err.message.startsWith('Invalid ')) throw err;
    throw new Error(`Invalid ${varName} "${cleaned}". Expected a valid http(s) URL.`);
  }
}

export function validateServerEnv(options?: {
  projectRootDir?: string;
  requireStandaloneDist?: boolean;
}): ValidatedServerEnv {
  const isVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);

  const rawNodeEnv = stripSurroundingQuotes(process.env.NODE_ENV) || 'development';
  const nodeEnv: 'development' | 'production' | 'test' =
    rawNodeEnv === 'production' || rawNodeEnv === 'test' || rawNodeEnv === 'development'
      ? rawNodeEnv
      : isVercel
        ? 'production'
        : (() => {
            throw new Error(
              `Invalid NODE_ENV "${rawNodeEnv}". Expected "development", "production", or "test".`
            );
          })();

  const rawPort = stripSurroundingQuotes(process.env.PORT) || '3000';
  const parsedPort = Number(rawPort);
  const port =
    Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535
      ? parsedPort
      : isVercel
        ? 3000
        : (() => {
            throw new Error(`Invalid PORT "${rawPort}". Expected an integer between 1 and 65535.`);
          })();

  const appOrigin = parseOptionalHttpOrigin(process.env.APP_URL, 'APP_URL', isVercel);
  const betterAuthOrigin = parseOptionalHttpOrigin(
    process.env.BETTER_AUTH_URL,
    'BETTER_AUTH_URL',
    isVercel
  );

  const isProduction = nodeEnv === 'production';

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
    port,
    nodeEnv,
    isProduction,
    isVercel,
    appOrigin,
    betterAuthOrigin,
  };
}
