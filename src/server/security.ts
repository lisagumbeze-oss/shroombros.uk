import type { NextFunction, Request, Response } from 'express';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function securityHeadersMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  // Note: Omit X-Frame-Options because AI Studio preview renders inside an iframe.
  next();
}

export function apiNoStoreMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  res.setHeader('Cache-Control', 'no-store');
  next();
}

function getAllowedHostSet(req: Request, extraOrigins: readonly (string | null)[]): Set<string> {
  const allowedOrigins = new Set<string>([
    'https://www.shroombros.uk',
    'https://shroombros.uk',
  ]);
  const host = req.header('x-forwarded-host') ?? req.header('host');
  const proto = req.header('x-forwarded-proto') ?? req.protocol ?? 'http';

  const isVercelOrProd =
    process.env.VERCEL === '1' ||
    process.env.VERCEL_ENV === 'preview' ||
    process.env.VERCEL_ENV === 'production' ||
    process.env.NODE_ENV === 'production';

  if (host) {
    const primaryProto = proto.split(',')[0]?.trim() || 'http';
    const primaryHost = host.split(',')[0]?.trim();
    if (primaryHost) {
      if (isVercelOrProd) {
        allowedOrigins.add(`https://${primaryHost}`);
      } else {
        allowedOrigins.add(`${primaryProto}://${primaryHost}`);
        allowedOrigins.add(`http://${primaryHost}`);
        allowedOrigins.add(`https://${primaryHost}`);
      }
    }
  }

  for (const vercelHost of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) {
    const cleaned = vercelHost?.trim().replace(/^https?:\/\//i, '');
    if (cleaned) {
      allowedOrigins.add(`https://${cleaned}`);
    }
  }

  for (const origin of extraOrigins) {
    if (origin) {
      allowedOrigins.add(origin);
    }
  }
  return allowedOrigins;
}

/**
 * Enforces strict same-origin / allowlisted Origin & CORS verification on API requests.
 * Rejects cross-origin state-changing requests (CSRF defense for cookie-authenticated endpoints)
 * and never sets Access-Control-Allow-Origin: *.
 */
export function createOriginAndCorsMiddleware(
  appOrigin: string | null,
  betterAuthOrigin: string | null = null
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const originHeader = req.header('origin');
    const allowedOrigins = getAllowedHostSet(req, [appOrigin, betterAuthOrigin]);

    if (originHeader) {
      let parsedOrigin: string | null = null;
      try {
        parsedOrigin = new URL(originHeader).origin;
      } catch {
        parsedOrigin = null;
      }

      if (!parsedOrigin || !allowedOrigins.has(parsedOrigin)) {
        res.status(403).json({
          error: 'Origin not permitted by CORS policy.',
          code: 'ORIGIN_FORBIDDEN',
        });
        return;
      }

      res.setHeader('Access-Control-Allow-Origin', parsedOrigin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    if (MUTATING_METHODS.has(req.method) && !originHeader) {
      const referer = req.header('referer');
      if (referer) {
        try {
          const refererOrigin = new URL(referer).origin;
          if (!allowedOrigins.has(refererOrigin)) {
            res.status(403).json({
              error: 'Cross-origin mutation rejected.',
              code: 'ORIGIN_FORBIDDEN',
            });
            return;
          }
        } catch {
          res.status(403).json({
            error: 'Malformed Referer header rejected.',
            code: 'ORIGIN_FORBIDDEN',
          });
          return;
        }
      }
    }

    next();
  };
}
