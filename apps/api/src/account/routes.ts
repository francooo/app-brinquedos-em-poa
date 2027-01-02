import { type Account, favoritesSyncSchema, loginRequestSchema, MAX_FAVORITES, profileSchema } from '@brinca/shared';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { Hono } from 'hono';
import type { Db } from '../db/client';
import { familyProfiles, favorites, places, users } from '../db/schema';
import { readBody } from '../http';
import type { VerifyGoogle } from './google';
import { type AccountEnv, createSession, endSession, requireUser } from './session';

export function createAuthRoutes(db: Db, verifyGoogle: VerifyGoogle | undefined) {
  const app = new Hono();

  app.post('/google', async (c) => {
    c.header('Cache-Control', 'no-store');
    if (!verifyGoogle) return c.json({ error: 'not_configured', message: 'O login ainda não foi configurado.' }, 503);
    const input = await readBody(c, loginRequestSchema);
    if (!input.ok) return input.response;
    const identity = await verifyGoogle(input.data.idToken);
    if (!identity) return c.json({ error: 'unauthorized', message: 'O Google não confirmou seu login. Tente de novo.' }, 401);
    const [user] = await db
      .insert(users)
      .values({ googleSub: identity.sub, name: identity.name })
      .onConflictDoUpdate({ target: users.googleSub, set: { name: identity.name } })
      .returning();
    return c.json({ token: await createSession(db, user!.id), name: user!.name });
  });

  app.post('/logout', async (c) => {
    await endSession(db, c);
    return c.body(null, 204);
  });

  return app;
}

export function createAccountRoutes(db: Db) {
  const app = new Hono<AccountEnv>();
  app.use(requireUser(db));

  app.get('/', async (c) => {
    const user = c.get('user');
    const [profile] = await db.select().from(familyProfiles).where(eq(familyProfiles.userId, user.id));
    return c.json({
      name: user.name,
      profile: profileSchema.parse({ ageRanges: profile?.ageRanges ?? [], homeNeighborhood: profile?.homeNeighborhood ?? null }),
    } satisfies Account);
  });

  app.put('/profile', async (c) => {
    const input = await readBody(c, profileSchema);
    if (!input.ok) return input.response;
    const values = { ...input.data, updatedAt: new Date() };
    await db
      .insert(familyProfiles)
      .values({ userId: c.get('user').id, ...values })
      .onConflictDoUpdate({ target: familyProfiles.userId, set: values });
    return c.json(input.data);
  });

  app.post('/favorites', async (c) => {
    const input = await readBody(c, favoritesSyncSchema);
    if (!input.ok) return input.response;
    const userId = c.get('user').id;
    const { add, remove } = input.data;
    const list = await db.transaction(async (tx) => {
      if (remove.length) await tx.delete(favorites).where(and(eq(favorites.userId, userId), inArray(favorites.placeId, remove)));
      // Um favorito antigo pode apontar para um lugar que não existe mais: é ignorado.
      const existing = add.length ? await tx.select({ id: places.id }).from(places).where(inArray(places.id, add)) : [];
      if (existing.length) {
        await tx.insert(favorites).values(existing.map(({ id }) => ({ userId, placeId: id }))).onConflictDoNothing();
      }
      return tx
        .select({ id: favorites.placeId })
        .from(favorites)
        .where(eq(favorites.userId, userId))
        .orderBy(desc(favorites.createdAt), favorites.placeId)
        .limit(MAX_FAVORITES);
    });
    return c.json({ favorites: list.map((f) => f.id) });
  });

  // Perfil, favoritos, fotos, avaliações, denúncias e sessões saem junto. Lugares sugeridos ficam, sem autoria.
  app.delete('/', async (c) => {
    await db.delete(users).where(eq(users.id, c.get('user').id));
    return c.body(null, 204);
  });

  return app;
}
