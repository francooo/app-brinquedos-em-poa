import { placesResponseSchema } from '@brinca/shared';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db/client';
import { places, reviews, users } from '../src/db/schema';

const url = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:55432/brinca_test';
// Os testes apagam dados: só aceitam um banco local.
if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname)) throw new Error('TEST_DATABASE_URL precisa ser local');

const { db, close } = createDb(url);
const app = createApp(db);

const base = {
  emoji: '🌳',
  gradient: ['#06D6A0', '#22C55E'],
  type: 'free' as const,
  zone: 'centro' as const,
  neighborhood: 'Farroupilha',
  address: 'Endereço de teste',
  features: { bathroom: true, fenced: null, shade: null, accessible: null, parking: null, covered: false },
  origin: 'team' as const,
};

beforeAll(() => migrate(db, { migrationsFolder: 'drizzle' }), 40_000);
beforeEach(() => db.execute(sql`truncate places, users cascade`));
afterAll(close);

describe('GET /health', () => {
  it('confirma o acesso ao banco', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok', database: true });
  });

  it('responde 503 quando o banco está fora', async () => {
    const broken = createDb('postgresql://x:x@127.0.0.1:1/x');
    const res = await createApp(broken.db).request('/health');
    expect(res.status).toBe(503);
    await broken.close();
  });
});

describe('GET /places', () => {
  it('só expõe publicados, sem dados internos', async () => {
    await db.insert(places).values([
      { ...base, slug: 'publicado', name: 'Publicado', status: 'published', publishedAt: new Date() },
      { ...base, slug: 'pendente', name: 'Pendente' },
      { ...base, slug: 'rejeitado', name: 'Rejeitado', status: 'rejected' },
    ]);
    const body = (await (await app.request('/places')).json()) as { places: object[] };
    const parsed = placesResponseSchema.parse(body);
    expect(parsed.places.map((p) => p.slug)).toEqual(['publicado']);
    expect(parsed.places[0]).toMatchObject({ rating: null, reviewCount: 0 });
    expect(body.places[0]).not.toHaveProperty('status');
    expect(body.places[0]).not.toHaveProperty('suggestedBy');
  });

  it('calcula a nota pelas avaliações do app', async () => {
    const [place] = await db
      .insert(places)
      .values({ ...base, slug: 'a', name: 'A', status: 'published', publishedAt: new Date() })
      .returning();
    const people = await db
      .insert(users)
      .values([1, 2, 3].map((n) => ({ googleSub: `s${n}`, name: `P${n}`, email: `p${n}@example.com` })))
      .returning();
    await db.insert(reviews).values(people.map((u, i) => ({ placeId: place!.id, userId: u.id, stars: [5, 4, 4][i]! })));
    const { places: list } = placesResponseSchema.parse(await (await app.request('/places')).json());
    expect(list[0]).toMatchObject({ rating: 4.3, reviewCount: 3 });
  });
});

it('o banco recusa publicar sem data', async () => {
  await expect(db.insert(places).values({ ...base, slug: 'x', name: 'X', status: 'published' })).rejects.toThrow();
});
