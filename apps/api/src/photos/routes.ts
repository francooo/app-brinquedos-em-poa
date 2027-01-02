import { type Photo, photoUploadSchema } from '@brinca/shared';
import { and, count, desc, eq, gt, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { type AccountEnv, findUser, requireUser } from '../account/session';
import type { Db } from '../db/client';
import { auditLog, photos, places } from '../db/schema';
import { readBody } from '../http';
import { cleanJpeg } from './jpeg';

const PHOTOS_PER_DAY = 10;
const PHOTOS_SHOWN = 30;
/** Um banco cheio para o app inteiro, não só as fotos. Reveja ao mudar o plano do Neon. */
const MAX_TOTAL_BYTES = 300_000_000;
const idSchema = z.uuid();

/** O app recusa fotos com rostos antes do envio; aqui saem os metadados, e três denúncias apagam a foto. */
export function createPhotoRoutes(db: Db, maxTotalBytes = MAX_TOTAL_BYTES) {
  const app = new Hono<AccountEnv>();
  const auth = requireUser(db);

  const isPublished = async (id: string) => {
    if (!idSchema.safeParse(id).success) return false;
    return (await db.select({ id: places.id }).from(places).where(and(eq(places.id, id), eq(places.status, 'published')))).length > 0;
  };

  app.get('/places/:id/photos', async (c) => {
    c.header('Cache-Control', 'no-store');
    const placeId = c.req.param('id');
    if (!(await isPublished(placeId))) return c.json({ error: 'not_found' }, 404);
    const user = await findUser(db, c);
    const rows = await db
      .select({ id: photos.id, userId: photos.userId, createdAt: photos.createdAt })
      .from(photos)
      .where(eq(photos.placeId, placeId))
      .orderBy(desc(photos.createdAt))
      .limit(PHOTOS_SHOWN);
    return c.json({ photos: rows.map((p): Photo => ({ id: p.id, createdAt: p.createdAt.toISOString(), mine: p.userId === user?.id })) });
  });

  app.get('/photos/:id', async (c) => {
    const id = c.req.param('id');
    const [photo] = idSchema.safeParse(id).success
      ? await db.select({ jpeg: photos.jpeg }).from(photos).innerJoin(places, eq(places.id, photos.placeId)).where(and(eq(photos.id, id), eq(places.status, 'published')))
      : [];
    if (!photo) return c.json({ error: 'not_found' }, 404);
    // `private`: fica no aparelho, mas não na rede da Vercel, de onde não daria para apagar.
    return c.body(new Uint8Array(photo.jpeg), 200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
  });

  app.post('/places/:id/photos', auth, async (c) => {
    const placeId = c.req.param('id');
    if (!(await isPublished(placeId))) return c.json({ error: 'not_found', message: 'Esse lugar não está mais no app.' }, 404);
    const user = c.get('user');
    // Conta os envios, e não as fotos: apagar uma não libera outra.
    const since = new Date(Date.now() - 86_400_000);
    const [today] = await db
      .select({ total: count() })
      .from(auditLog)
      .where(and(eq(auditLog.actorId, user.id), eq(auditLog.action, 'photo'), gt(auditLog.createdAt, since)));
    if (today!.total >= PHOTOS_PER_DAY) return c.json({ error: 'limit', message: 'Você já enviou 10 fotos hoje. Volte amanhã com mais!' }, 429);

    const input = await readBody(c, photoUploadSchema);
    if (!input.ok) return input.response;
    const jpeg = cleanJpeg(new Uint8Array(Buffer.from(input.data.image, 'base64')));
    if (!jpeg) return c.json({ error: 'invalid', message: 'Não conseguimos ler essa foto. Tente outra.' }, 400);

    const [used] = await db.select({ bytes: sql<number>`coalesce(sum(octet_length(${photos.jpeg})), 0)::float8` }).from(photos);
    if (used!.bytes + jpeg.length > maxTotalBytes) {
      console.error('espaço reservado para fotos esgotado');
      return c.json({ error: 'full', message: 'O espaço para fotos acabou por enquanto. Tente outro dia.' }, 503);
    }

    const id = await db.transaction(async (tx) => {
      const [row] = await tx.insert(photos).values({ placeId, userId: user.id, jpeg: Buffer.from(jpeg) }).returning({ id: photos.id });
      await tx.insert(auditLog).values({ actorId: user.id, action: 'photo', entity: 'photo', entityId: row!.id });
      return row!.id;
    });
    return c.json({ id }, 201);
  });

  app.delete('/photos/:id', auth, async (c) => {
    const id = c.req.param('id');
    if (!idSchema.safeParse(id).success) return c.json({ error: 'not_found' }, 404);
    await db.delete(photos).where(and(eq(photos.id, id), eq(photos.userId, c.get('user').id)));
    return c.body(null, 204);
  });

  return app;
}
