import { placesResponseSchema } from '@brinca/shared';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db/client';
import { auditLog, places, placeSources, reviews, users } from '../src/db/schema';
import { runDiscovery } from '../src/discovery/run';
import { type FoundPlace, UNKNOWN_FEATURES } from '../src/discovery/place';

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
  const free: FoundPlace = {
    name: 'Parque Novo', type: 'free', lat: -30.03, lng: -51.23, address: null, neighborhood: null, hours: null, outdoor: true,
    features: UNKNOWN_FEATURES, closed: false, url: 'https://osm.test/1', evidence: 'x',
  };
  const paid: FoundPlace = { ...free, name: 'Salto Park', type: 'paid', lat: -30.08, address: 'Av. X, 100', hours: 'Seg 10h–22h', url: 'https://maps.test/1' };
  const deps = (over: Partial<FoundPlace> = {}) => ({
    cityMap: async () => ({ places: [free], neighborhoodAt: () => 'Cristal' }),
    maps: async () => [{ ...paid, ...over }],
    findStreet: async () => 'Rua Nova',
  });
  const published = async () => placesResponseSchema.parse(await (await app.request('/places')).json()).places;

  it('publica direto no app, sem aprovação, e não duplica', async () => {
    expect(await runDiscovery(db, deps())).toEqual({ created: 2, matched: 0, closed: 0, failedSources: [] });
    expect(await runDiscovery(db, deps())).toMatchObject({ created: 0, matched: 2 });
    const list = await published();
    expect(list.map((p) => [p.name, p.type, p.address])).toEqual([
      ['Parque Novo', 'free', 'Rua Nova - Cristal'],
      ['Salto Park', 'paid', 'Av. X, 100'],
    ]);
    expect(list.every((p) => p.neighborhood === 'Cristal' && p.mapX !== null && p.description !== '')).toBe(true);
    expect(await db.select().from(placeSources)).toHaveLength(2);
  });

  it('só trata como novidade o que chega depois da primeira carga', async () => {
    const now = new Date();
    await runDiscovery(db, { ...deps(), maps: undefined, now });
    await runDiscovery(db, { ...deps(), now });
    const dates = Object.fromEntries((await published()).map((p) => [p.name, p.publishedAt]));
    expect(dates['Salto Park']).toBe(now.toISOString());
    expect(dates['Parque Novo']! < now.toISOString()).toBe(true);
  });

  it('atualiza o horário, mas respeita o que a equipe corrigiu', async () => {
    await runDiscovery(db, deps());
    await runDiscovery(db, deps({ hours: 'Seg 9h–20h' }));
    const salto = (await published()).find((p) => p.type === 'paid')!;
    expect(salto.hours).toBe('Seg 9h–20h');
    await db.insert(auditLog).values({ action: 'update', entity: 'place', entityId: salto.id });
    await runDiscovery(db, deps({ hours: 'Seg 1h–2h' }));
    expect((await published()).find((p) => p.type === 'paid')!.hours).toBe('Seg 9h–20h');
  });

  it('tira do app o que fechou e não traz de volta o que foi retirado', async () => {
    await runDiscovery(db, deps());
    expect(await runDiscovery(db, deps({ closed: true }))).toMatchObject({ closed: 1 });
    await runDiscovery(db, deps());
    expect((await published()).map((p) => p.name)).toEqual(['Parque Novo']);
  });

  it('segue com a fonte que funcionou, e avisa se nenhuma trouxer nada', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const broken = () => Promise.reject(new Error('x'));
    expect(await runDiscovery(db, { ...deps(), maps: broken })).toMatchObject({ created: 1, failedSources: ['firecrawl'] });
    await expect(runDiscovery(db, { ...deps(), maps: broken, cityMap: broken })).rejects.toThrow('Nenhuma');
  });
});
