import { featuresSchema, isInPortoAlegre, mapPosition, PLACE_TYPES, ZONES } from '@brinca/shared';
import { asc, eq, inArray } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import type { Db } from '../db/client';
import { auditLog, places, placeSources } from '../db/schema';
import { lookFor, slugify } from '../discovery/candidate';
import type { DiscoveryResult } from '../discovery/run';
import { requireBearer } from './auth';

const optionalText = (max: number) => z.string().trim().max(max).nullable().transform((v) => v || null);

const editSchema = z
  .object({
    name: z.string().trim().min(3).max(120),
    type: z.enum(PLACE_TYPES),
    priceLabel: optionalText(60),
    ageMin: z.number().int().min(0).max(99).nullable(),
    ageMax: z.number().int().min(0).max(99).nullable(),
    zone: z.enum(ZONES),
    neighborhood: z.string().trim().max(80),
    address: z.string().trim().max(200),
    lat: z.number().nullable(),
    lng: z.number().nullable(),
    mapX: z.number().min(0).max(100).nullable(),
    mapY: z.number().min(0).max(100).nullable(),
    hours: optionalText(160),
    description: z.string().trim().max(600),
    outdoor: z.boolean().nullable(),
    features: featuresSchema,
  })
  .refine((p) => p.ageMin === null || p.ageMax === null || p.ageMin <= p.ageMax, 'A idade mínima é maior que a máxima.')
  .refine((p) => (p.lat === null) === (p.lng === null), 'Informe latitude e longitude juntas.')
  .refine((p) => p.lat === null || p.lng === null || isInPortoAlegre({ lat: p.lat, lng: p.lng }), 'As coordenadas ficam fora de Porto Alegre.')
  .transform((p) => {
    // Só calcula o pin quando a equipe não escolheu uma posição.
    if (p.lat === null || p.lng === null || (p.mapX !== null && p.mapY !== null)) return p;
    return { ...p, ...mapPosition({ lat: p.lat, lng: p.lng }) };
  });

const statusSchema = z.enum(['pending', 'published', 'rejected']).catch('pending');
const idSchema = z.uuid();

export interface CurationOptions {
  token: string | undefined;
  discover?: () => Promise<DiscoveryResult>;
}

export function createCurationRoutes(db: Db, { token, discover }: CurationOptions) {
  const app = new Hono();
  app.use(requireBearer(token));

  app.get('/places', async (c) => {
    const status = statusSchema.parse(c.req.query('status'));
    const rows = await db.select().from(places).where(eq(places.status, status)).orderBy(asc(places.createdAt)).limit(200);
    const sources = rows.length
      ? await db.select().from(placeSources).where(inArray(placeSources.placeId, rows.map((r) => r.id)))
      : [];
    return c.json({
      places: rows.map((row) => ({
        ...row,
        sources: sources.filter((s) => s.placeId === row.id).map(({ url, evidence }) => ({ url, evidence })),
      })),
    });
  });

  app.post('/places', async (c) => {
    const input = editSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: 'invalid', message: firstMessage(input.error) }, 400);
    const data = input.data;
    const [created] = await db
      .insert(places)
      .values({ ...data, ...lookFor(data.name, data.outdoor), slug: slugify(`${data.name} ${data.neighborhood}`), origin: 'team' })
      .onConflictDoNothing({ target: places.slug })
      .returning({ id: places.id });
    if (!created) return c.json({ error: 'duplicate', message: 'Já existe um lugar com esse nome nesse bairro.' }, 409);
    await audit('create', created.id);
    return c.json(created, 201);
  });

  app.put('/places/:id', async (c) => {
    const id = idSchema.safeParse(c.req.param('id'));
    if (!id.success) return c.json({ error: 'not_found' }, 404);
    const input = editSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: 'invalid', message: firstMessage(input.error) }, 400);
    const [current] = await db.select().from(places).where(eq(places.id, id.data));
    if (!current) return c.json({ error: 'not_found' }, 404);
    if (current.status === 'published') {
      const missing = missingToPublish(input.data);
      if (missing.length) return c.json({ error: 'incomplete', message: `Falta preencher: ${missing.join(', ')}.` }, 422);
    }
    await db.update(places).set({ ...input.data, updatedAt: new Date() }).where(eq(places.id, id.data));
    await audit('update', id.data);
    return c.json({ id: id.data });
  });

  app.post('/places/:id/:action{publish|reject}', async (c) => {
    const id = idSchema.safeParse(c.req.param('id'));
    const [current] = id.success ? await db.select().from(places).where(eq(places.id, id.data)) : [];
    if (!current) return c.json({ error: 'not_found' }, 404);
    const action = c.req.param('action');
    if (action === 'publish') {
      const missing = missingToPublish(current);
      if (missing.length) return c.json({ error: 'incomplete', message: `Falta preencher: ${missing.join(', ')}.` }, 422);
    }
    await db
      .update(places)
      .set(
        action === 'publish'
          ? // Republicar não transforma um lugar antigo em novidade.
            { status: 'published', publishedAt: current.publishedAt ?? new Date(), updatedAt: new Date() }
          : { status: 'rejected', updatedAt: new Date() },
      )
      .where(eq(places.id, current.id));
    await audit(action, current.id, { from: current.status });
    return c.json({ id: current.id });
  });

  app.post('/discovery', async (c) => {
    if (!discover) return c.json({ error: 'not_configured', message: 'A busca automática ainda não foi configurada.' }, 503);
    return c.json(await discover());
  });

  async function audit(action: string, entityId: string, details?: unknown) {
    await db.insert(auditLog).values({ action, entity: 'place', entityId, details });
  }

  return app;
}

function firstMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  return issue ? [issue.path.join('.'), issue.message].filter(Boolean).join(': ') : 'Dados inválidos.';
}

type Publishable = Pick<typeof places.$inferSelect, 'neighborhood' | 'address' | 'description' | 'mapX' | 'mapY'>;

function missingToPublish(p: Publishable): string[] {
  return [
    !p.neighborhood && 'bairro',
    !p.address && 'endereço',
    !p.description && 'descrição',
    (p.mapX === null || p.mapY === null) && 'posição no mapa',
  ].filter((v): v is string => typeof v === 'string');
}
