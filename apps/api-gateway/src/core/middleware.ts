import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/** Request log with an id and duration, like the Week 6 LoggerMiddleware, plus timing. */
@Injectable()
export class RequestLogger implements NestMiddleware {
  private readonly logger = new Logger('Gateway');
  use(req: Request, res: Response, next: NextFunction) {
    const id = (req.headers['x-request-id'] as string) || randomUUID().slice(0, 8);
    res.setHeader('x-request-id', id);
    const start = performance.now();
    res.on('finish', () => {
      if (req.originalUrl.startsWith('/health')) return;
      this.logger.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Math.round(performance.now() - start)}ms [${id}]`);
    });
    next();
  }
}

/** Small fixed-window rate limiter for expensive or sensitive routes (login, AI). */
export function rateLimit(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; reset: number }>();
  @Injectable()
  class RateLimitMiddleware implements NestMiddleware {
    use(req: Request, res: Response, next: NextFunction) {
      const key = `${req.ip}:${req.baseUrl}${req.path}`;
      const now = Date.now();
      const entry = hits.get(key);
      if (!entry || entry.reset < now) { hits.set(key, { count: 1, reset: now + windowMs }); return next(); }
      entry.count++;
      if (entry.count > limit) {
        res.setHeader('Retry-After', Math.ceil((entry.reset - now) / 1000));
        return res.status(429).json({ statusCode: 429, message: 'Too many requests, please wait a moment and try again' });
      }
      if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
      next();
    }
  }
  return RateLimitMiddleware;
}
