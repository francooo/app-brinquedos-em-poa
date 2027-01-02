import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, lt } from 'drizzle-orm';
import type { Context, MiddlewareHandler } from 'hono';
import type { Db } from '../db/client';
import { sessions, users } from '../db/schema';

export interface CurrentUser {
  id: string;
  name: string;
}
export type AccountEnv = { Variables: { user: CurrentUser } };

const SESSION_DAYS = 180;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const bearer = (c: Context) => /^Bearer (.+)$/.exec(c.req.header('Authorization') ?? '')?.[1];

export async function createSession(db: Db, userId: string): Promise<string> {
  const now = new Date();
  await db.delete(sessions).where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, now)));
  const token = randomBytes(32).toString('base64url');
  await db.insert(sessions).values({ tokenHash: hash(token), userId, expiresAt: new Date(now.getTime() + SESSION_DAYS * 86_400_000) });
  return token;
}

export async function endSession(db: Db, c: Context): Promise<void> {
  const token = bearer(c);
  if (token) await db.delete(sessions).where(eq(sessions.tokenHash, hash(token)));
}

export async function findUser(db: Db, c: Context): Promise<CurrentUser | null> {
  const token = bearer(c);
  if (!token) return null;
  const [user] = await db
    .select({ id: users.id, name: users.name })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hash(token)), gt(sessions.expiresAt, new Date())));
  return user ?? null;
}

export function requireUser(db: Db): MiddlewareHandler<AccountEnv> {
  return async (c, next) => {
    c.header('Cache-Control', 'no-store');
    const user = await findUser(db, c);
    if (!user) return c.json({ error: 'unauthorized', message: 'Entre na sua conta para continuar.' }, 401);
    c.set('user', user);
    await next();
  };
}
