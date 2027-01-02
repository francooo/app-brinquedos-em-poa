import { mapPosition, reportSchema, type Review, reviewInputSchema, suggestionSchema, zoneFromCoordinates } from '@brinca/shared';
import { and, count, desc, eq, gt } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import { auditLog, photos, places, reports, reviews, users } from '../db/schema';
import type { FindAddress } from '../discovery/osm';
import { isSamePlace, lookFor, slugify } from '../discovery/place';
import { readBody } from '../http';
import { type AccountEnv, findUser, requireUser } from './session';

const SUGGESTIONS_PER_DAY = 3;
const REPORTS_TO_HIDE = 3;
const REVIEWS_SHOWN = 50;
const idSchema = z.uuid();

/** Avaliações, sugestões e denúncias: entram na hora e saem sozinhas quando denunciadas. */
export function createCommunityRoutes(db: Db, findAddress: FindAddress) {
  const app = new Hono<AccountEnv>();
  const auth = requireUser(db);

  const isPublished = async (id: string) => {
    if (!idSchema.safeParse(id).success) return false;
    const rows = await db.select({ id: places.id }).from(places).where(and(eq(places.id, id), eq(places.status, 'published')));
    return rows.length > 0;
  };

  app.get('/places/:id/reviews', async (c) => {
    c.header('Cache-Control', 'no-store');
    const id = c.req.param('id');
    if (!(await isPublished(id))) return c.json({ error: 'not_found' }, 404);
    const user = await findUser(db, c);
    const rows = await db
      .select({ review: reviews, name: users.name })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .where(and(eq(reviews.placeId, id), eq(reviews.hidden, false)))
      .orderBy(desc(reviews.createdAt))
      .limit(REVIEWS_SHOWN);
    return c.json({
      reviews: rows.map(
        ({ review, name }): Review => ({
          id: review.id,
          // Só o primeiro nome é público.
          author: name.split(/\s+/)[0]!,
          stars: review.stars,
          comment: review.comment,
          createdAt: review.createdAt.toISOString(),
          mine: review.userId === user?.id,
        }),
      ),
    });
  });

  app.put('/places/:id/review', auth, async (c) => {
    const placeId = c.req.param('id');
    if (!(await isPublished(placeId))) return c.json({ error: 'not_found', message: 'Esse lugar não está mais no app.' }, 404);
    const input = await readBody(c, reviewInputSchema);
    if (!input.ok) return input.response;
    // `hidden` não muda: editar não traz de volta uma avaliação denunciada.
    await db
      .insert(reviews)
      .values({ placeId, userId: c.get('user').id, ...input.data })
      .onConflictDoUpdate({ target: [reviews.placeId, reviews.userId], set: { ...input.data, createdAt: new Date() } });
    return c.body(null, 204);
  });

  app.delete('/places/:id/review', auth, async (c) => {
    const placeId = c.req.param('id');
    if (!idSchema.safeParse(placeId).success) return c.json({ error: 'not_found' }, 404);
    await db.delete(reviews).where(and(eq(reviews.placeId, placeId), eq(reviews.userId, c.get('user').id)));
    return c.body(null, 204);
  });

  app.post('/suggestions', auth, async (c) => {
    const input = await readBody(c, suggestionSchema);
    if (!input.ok) return input.response;
    const user = c.get('user');
    const since = new Date(Date.now() - 86_400_000);
    const [today] = await db
      .select({ total: count() })
      .from(auditLog)
      .where(and(eq(auditLog.actorId, user.id), eq(auditLog.action, 'suggest'), gt(auditLog.createdAt, since)));
    if (today!.total >= SUGGESTIONS_PER_DAY) {
      return c.json({ error: 'limit', message: 'Você já sugeriu 3 lugares hoje. Volte amanhã com mais!' }, 429);
    }

    const { address, ...data } = input.data;
    const found = await findAddress(address);
    if (found === 'unavailable') return c.json({ error: 'unavailable', message: 'Não deu para conferir o endereço agora. Tente daqui a pouco.' }, 503);
    if (!found) return c.json({ error: 'address', message: 'Não achamos esse endereço em Porto Alegre. Confira a rua e o número.' }, 422);

    const point = { lat: found.lat, lng: found.lng };
    const duplicate = { error: 'duplicate', message: 'Esse lugar já foi cadastrado no Brinca POA.' };
    const known = await db.select({ name: places.name, lat: places.lat, lng: places.lng }).from(places);
    if (known.some((k) => isSamePlace(k, { name: data.name, ...point }))) return c.json(duplicate, 409);

    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(places)
        .values({
          ...data,
          ...point,
          ...mapPosition(point),
          ...lookFor(data.name, data.outdoor),
          slug: slugify(`${data.name} ${found.neighborhood}`),
          zone: zoneFromCoordinates(point),
          neighborhood: found.neighborhood,
          address,
          description: data.description || `Lugar sugerido por uma família${found.neighborhood ? ` no bairro ${found.neighborhood}` : ''}.`,
          status: 'published',
          publishedAt: new Date(),
          origin: 'community',
          suggestedBy: user.id,
        })
        .onConflictDoNothing({ target: places.slug })
        .returning({ id: places.id });
      if (row) await tx.insert(auditLog).values({ actorId: user.id, action: 'suggest', entity: 'place', entityId: row.id });
      return row;
    });
    return created ? c.json(created, 201) : c.json(duplicate, 409);
  });

  app.post('/reports', auth, async (c) => {
    const input = await readBody(c, reportSchema);
    if (!input.ok) return input.response;
    const { kind, id } = input.data;
    // Lugares coletados não saem por denúncia: só o que foi escrito por pessoas.
    const [target] =
      kind === 'review'
        ? await db.select({ id: reviews.id }).from(reviews).where(eq(reviews.id, id))
        : kind === 'photo'
          ? await db.select({ id: photos.id }).from(photos).where(eq(photos.id, id))
          : await db.select({ id: places.id }).from(places).where(and(eq(places.id, id), eq(places.origin, 'community')));
    if (!target) return c.json({ error: 'not_found' }, 404);

    await db.insert(reports).values({ userId: c.get('user').id, targetId: id }).onConflictDoNothing();
    const [received] = await db.select({ total: count() }).from(reports).where(eq(reports.targetId, id));
    if (received!.total >= REPORTS_TO_HIDE) {
      if (kind === 'review') await db.update(reviews).set({ hidden: true }).where(eq(reviews.id, id));
      else if (kind === 'photo') await db.delete(photos).where(eq(photos.id, id));
      else await db.update(places).set({ status: 'rejected', updatedAt: new Date() }).where(eq(places.id, id));
      await db.insert(auditLog).values({ action: 'hide_reported', entity: kind, entityId: id });
    }
    return c.body(null, 204);
  });

  return app;
}
