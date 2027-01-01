import { placesResponseSchema } from '@brinca/shared';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db/client';
import { auditLog, places, placeSources, reviews, users } from '../src/db/schema';
import { runDiscovery } from '../src/discovery/run';
import { candidateSchema } from '../src/discovery/candidate';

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

const TOKEN = 'token-de-teste';
const curated = createApp(db, { curatorToken: TOKEN, cronSecret: 'cron' });
const call = (method: string, path: string, body?: unknown, token = TOKEN) =>
  curated.request(path, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const draft = {
  name: 'Praça de Teste', type: 'free', priceLabel: null, ageMin: 2, ageMax: 10, zone: 'centro', neighborhood: 'Centro Histórico',
  address: 'Rua de Teste, 1', lat: -30.03, lng: -51.23, mapX: null, mapY: null, hours: null, description: 'Um lugar de teste.',
  outdoor: true, features: base.features,
};

describe('curadoria', () => {
  it('fica fechada sem token, com token errado ou sem configuração', async () => {
    expect((await curated.request('/curation/places')).status).toBe(401);
    expect((await call('GET', '/curation/places', undefined, 'errado')).status).toBe(401);
    expect((await call('POST', '/curation/places', draft, '')).status).toBe(401);
    expect((await app.request('/curation/places')).status).toBe(503);
    expect((await curated.request('/cron/discovery')).status).toBe(401);
  });

  it('cria, publica, mostra no app e registra a auditoria', async () => {
    const created = await call('POST', '/curation/places', draft);
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: string };
    expect(placesResponseSchema.parse(await (await curated.request('/places')).json()).places).toHaveLength(0);

    expect((await call('POST', `/curation/places/${id}/publish`)).status).toBe(200);
    const { places: list } = placesResponseSchema.parse(await (await curated.request('/places')).json());
    expect(list[0]!.name).toBe('Praça de Teste');
    expect(list[0]!.mapX).not.toBeNull();

    const publishedAt = list[0]!.publishedAt;
    await call('POST', `/curation/places/${id}/reject`);
    await call('POST', `/curation/places/${id}/publish`);
    const again = placesResponseSchema.parse(await (await curated.request('/places')).json());
    expect(again.places[0]!.publishedAt).toBe(publishedAt);

    const log = (await db.select().from(auditLog)).filter((l) => l.entityId === id).map((l) => l.action);
    expect(log.sort()).toEqual(['create', 'publish', 'publish', 'reject']);
    expect((await call('POST', '/curation/places', draft)).status).toBe(409);
  });

  it('não publica nem deixa incompleto o que o app não consegue mostrar', async () => {
    const { id } = (await (await call('POST', '/curation/places', { ...draft, lat: null, lng: null })).json()) as { id: string };
    const res = await call('POST', `/curation/places/${id}/publish`);
    expect(res.status).toBe(422);
    expect(await res.text()).toContain('posição no mapa');
    await call('PUT', `/curation/places/${id}`, draft);
    expect((await call('POST', `/curation/places/${id}/publish`)).status).toBe(200);
    expect((await call('PUT', `/curation/places/${id}`, { ...draft, address: '' })).status).toBe(422);
  });

  it('recusa dados inválidos', async () => {
    for (const bad of [{ ageMin: 9, ageMax: 2 }, { lng: null }, { lat: -29.1 }, { name: '' }]) {
      expect((await call('POST', '/curation/places', { ...draft, ...bad })).status).toBe(400);
    }
    expect((await call('POST', '/curation/places/nao-e-uuid/publish')).status).toBe(404);
  });

  it('serve a página com política de conteúdo restrita', async () => {
    const res = await curated.request('/curadoria');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(await res.text()).not.toContain('NONCE');
  });
});

describe('coleta automática', () => {
  const candidate = candidateSchema.parse({ name: 'Parque Novo', type: 'free', address: 'Rua Nova, 10', summary: 'Resumo.' });
  const search = async (query: string) => [{ url: `https://fonte.test/${encodeURIComponent(query)}`, candidates: [candidate] }];
  const geocode = async () => ({ lat: -30.03, lng: -51.23 });

  it('coloca na fila sem publicar, não duplica e guarda as fontes', async () => {
    expect(await runDiscovery(db, { search, geocode })).toEqual({ created: 1, matched: 3, failedQueries: 0 });
    expect((await runDiscovery(db, { search, geocode })).created).toBe(0);
    const rows = await db.select().from(places);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: 'pending', zone: 'centro' });
    expect(await db.select().from(placeSources)).toHaveLength(4);
  });

  it('não traz de volta o que a equipe rejeitou', async () => {
    await runDiscovery(db, { search, geocode });
    await db.update(places).set({ status: 'rejected' });
    await runDiscovery(db, { search, geocode });
    expect((await db.select().from(places)).map((p) => p.status)).toEqual(['rejected']);
  });

  it('segue com as demais quando uma busca falha, e avisa se todas falharem', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let n = 0;
    const flaky = (q: string) => (n++ === 0 ? Promise.reject(new Error('x')) : search(q));
    expect(await runDiscovery(db, { search: flaky, geocode })).toMatchObject({ created: 1, failedQueries: 1 });
    await expect(runDiscovery(db, { search: () => Promise.reject(new Error('x')), geocode })).rejects.toThrow('Todas');
  });
});
