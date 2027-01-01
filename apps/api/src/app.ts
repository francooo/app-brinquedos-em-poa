import type { HealthResponse, Place } from '@brinca/shared';
import { avg, count, desc, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { requireBearer } from './curation/auth';
import { curationPage } from './curation/page';
import { createCurationRoutes } from './curation/routes';
import type { Db } from './db/client';
import { places, reviews } from './db/schema';
import type { DiscoveryResult } from './discovery/run';

export interface AppOptions {
  curatorToken?: string;
  cronSecret?: string;
  discover?: () => Promise<DiscoveryResult>;
}

export function createApp(db: Db, { curatorToken, cronSecret, discover }: AppOptions = {}) {
  const app = new Hono();

  app.get('/curadoria', curationPage);
  app.route('/curation', createCurationRoutes(db, { token: curatorToken, discover }));
  app.get('/cron/discovery', requireBearer(cronSecret), async (c) => {
    if (!discover) return c.json({ error: 'not_configured' }, 503);
    return c.json(await discover());
  });

  app.get('/health', async (c) => {
    c.header('Cache-Control', 'no-store');
    try {
      await db.execute(sql`select 1`);
      return c.json({ status: 'ok', database: true } satisfies HealthResponse);
    } catch (error) {
      console.error('health: banco indisponível', error);
      return c.json({ status: 'degraded', database: false } satisfies HealthResponse, 503);
    }
  });

  app.get('/places', async (c) => {
    const rows = await db
      .select({ place: places, rating: avg(reviews.stars), reviewCount: count(reviews.id) })
      .from(places)
      .leftJoin(reviews, eq(reviews.placeId, places.id))
      .where(eq(places.status, 'published'))
      .groupBy(places.id)
      .orderBy(desc(places.publishedAt), places.name);

    // Campos listados um a um: dados internos (status, origem, autor) não saem por engano.
    const result: Place[] = rows.map(({ place: p, rating, reviewCount }) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      emoji: p.emoji,
      gradient: p.gradient,
      type: p.type,
      priceLabel: p.priceLabel,
      ageMin: p.ageMin,
      ageMax: p.ageMax,
      zone: p.zone,
      neighborhood: p.neighborhood,
      address: p.address,
      lat: p.lat,
      lng: p.lng,
      mapX: p.mapX,
      mapY: p.mapY,
      hours: p.hours,
      description: p.description,
      outdoor: p.outdoor,
      features: p.features,
      rating: rating === null ? null : Math.round(Number(rating) * 10) / 10,
      reviewCount,
      publishedAt: p.publishedAt?.toISOString() ?? null,
    }));
    c.header('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return c.json({ places: result });
  });

  app.notFound((c) => c.json({ error: 'not_found' }, 404));
  app.onError((error, c) => {
    console.error(error);
    return c.json({ error: 'internal_error' }, 500);
  });

  return app;
}
