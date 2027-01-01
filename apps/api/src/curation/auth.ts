import { createHash, timingSafeEqual } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Sem segredo configurado a rota fica fechada, nunca aberta. */
export function requireBearer(secret: string | undefined): MiddlewareHandler {
  return async (c, next) => {
    c.header('Cache-Control', 'no-store');
    if (!secret) return c.json({ error: 'not_configured' }, 503);
    const token = c.req.header('Authorization')?.replace(/^Bearer /, '') ?? '';
    if (!timingSafeEqual(digest(token), digest(secret))) return c.json({ error: 'unauthorized' }, 401);
    await next();
  };
}
