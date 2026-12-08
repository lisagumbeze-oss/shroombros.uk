import type { NextFunction, Request, Response } from 'express';

interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimiterOptions {
  bucketName: string;
  windowMs: number;
  maxRequests: number;
}

const rateLimitStores = new Map<string, Map<string, RateLimitBucket>>();

function extractClientIp(req: Request): string {
  const forwarded = req.header('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function resetRateLimitersForTest(): void {
  rateLimitStores.clear();
}

export function createRateLimitMiddleware(options: RateLimiterOptions) {
  let store = rateLimitStores.get(options.bucketName);
  if (!store) {
    store = new Map<string, RateLimitBucket>();
    rateLimitStores.set(options.bucketName, store);
  }

  return (req: Request, res: Response, next: NextFunction): void => {
    const clientIp = extractClientIp(req);
    const now = Date.now();
    const cutoff = now - options.windowMs;

    const bucket = store.get(clientIp) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));

    if (bucket.timestamps.length >= options.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please wait before trying again.',
        code: 'RATE_LIMITED',
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    bucket.timestamps.push(now);
    store.set(clientIp, bucket);

    res.setHeader(
      'X-RateLimit-Remaining',
      String(Math.max(0, options.maxRequests - bucket.timestamps.length))
    );
    next();
  };
}
