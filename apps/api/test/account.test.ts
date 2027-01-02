import { type Report, reviewsResponseSchema, type Suggestion } from '@brinca/shared';
import { eq, sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { exportJWK, generateKeyPair, createLocalJWKSet, SignJWT } from 'jose';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGoogleVerifier } from '../src/account/google';
import { createApp } from '../src/app';
import { createDb } from '../src/db/client';
import { familyProfiles, favorites, places, reviews, sessions, users } from '../src/db/schema';
import type { FoundAddress } from '../src/discovery/osm';
import { TEST_DATABASE_URL } from './database';

const { db, close } = createDb(TEST_DATABASE_URL);
const address: FoundAddress = { lat: -30.04, lng: -51.2, neighborhood: 'Petrópolis' };
const findAddress = vi.fn(async (): Promise<FoundAddress | null | 'unavailable'> => address);
const app = createApp(db, { verifyGoogle: async (token) => (token.startsWith('ok-') ? { sub: token, name: `${token.slice(3)} Silva` } : null), findAddress });

const call = (method: string, path: string, token?: string, body?: unknown) =>
  app.request(path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const login = async (name: string) => ((await (await call('POST', '/auth/google', undefined, { idToken: `ok-${name}` })).json()) as { token: string }).token;
const addPlace = async (name: string, status: 'published' | 'pending' = 'published') => {
  const [row] = await db
    .insert(places)
    .values({
      slug: name, name, emoji: '🌳', gradient: ['#000', '#fff'], type: 'free', zone: 'centro', neighborhood: 'Centro', address: 'Rua A',
      features: { bathroom: null, fenced: null, shade: null, accessible: null, parking: null, covered: null }, origin: 'discovery', status, publishedAt: new Date(),
    })
    .returning();
  return row!.id;
};
const listed = async () => ((await (await call('GET', '/places')).json()) as { places: { id: string; name: string; rating: number | null; community: boolean }[] }).places;
const reviewsOf = async (id: string, token?: string) => reviewsResponseSchema.parse(await (await call('GET', `/places/${id}/reviews`, token)).json()).reviews;

beforeAll(() => migrate(db, { migrationsFolder: 'drizzle' }), 40_000);
beforeEach(async () => {
  await db.execute(sql`truncate places, users, reports, audit_log cascade`);
  findAddress.mockResolvedValue(address);
});
afterAll(close);

describe('token do Google', () => {
  it('só aceita token válido, do Google e emitido para este app', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { privateKey, publicKey } = await generateKeyPair('RS256');
    const verify = createGoogleVerifier('meu-app', createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: 'RS256' }] }));
    const sign = (over: { aud?: string; iss?: string; exp?: string } = {}, key = privateKey) =>
      new SignJWT({ name: 'Ana Souza' })
        .setProtectedHeader({ alg: 'RS256' })
        .setSubject('123')
        .setAudience(over.aud ?? 'meu-app')
        .setIssuer(over.iss ?? 'https://accounts.google.com')
        .setExpirationTime(over.exp ?? '5m')
        .sign(key);
    expect(await verify(await sign())).toEqual({ sub: '123', name: 'Ana Souza' });
    expect(await verify(await sign({ aud: 'outro-app' }))).toBeNull();
    expect(await verify(await sign({ iss: 'https://falso.test' }))).toBeNull();
    expect(await verify(await sign({ exp: '-1m' }))).toBeNull();
    expect(await verify(await sign({}, (await generateKeyPair('RS256')).privateKey))).toBeNull();
    expect(await verify('lixo')).toBeNull();
  });
});

describe('sessão', () => {
  it('entra, reconhece a mesma pessoa e sai', async () => {
    const token = await login('Ana');
    await login('Ana');
    expect(await db.select().from(users)).toHaveLength(1);
    expect(await (await call('GET', '/me', token)).json()).toEqual({ name: 'Ana Silva', profile: { ageRanges: [], homeNeighborhood: null } });
    // O banco guarda só o hash.
    expect((await db.select().from(sessions)).some((s) => s.tokenHash === token)).toBe(false);
    expect((await call('POST', '/auth/logout', token)).status).toBe(204);
    expect((await call('GET', '/me', token)).status).toBe(401);
  });

  it('recusa login inválido, sessão vencida e servidor sem configuração', async () => {
    expect((await call('POST', '/auth/google', undefined, { idToken: 'ruim' })).status).toBe(401);
    expect((await call('POST', '/auth/google', undefined, {})).status).toBe(400);
    expect((await createApp(db).request('/auth/google', { method: 'POST' })).status).toBe(503);
    const token = await login('Ana');
    await db.update(sessions).set({ expiresAt: new Date(0) });
    expect((await call('GET', '/me', token)).status).toBe(401);
  });

  it('exige conta em tudo que grava', async () => {
    const id = await addPlace('a');
    for (const [method, path] of [['GET', '/me'], ['DELETE', '/me'], ['PUT', '/me/profile'], ['POST', '/me/favorites'], ['PUT', `/places/${id}/review`], ['DELETE', `/places/${id}/review`], ['POST', '/suggestions'], ['POST', '/reports']] as const) {
      expect((await call(method, path, 'token-falso')).status, path).toBe(401);
    }
  });
});

describe('perfil e favoritos', () => {
  it('salva o perfil e recusa dado fora do previsto', async () => {
    const token = await login('Ana');
    expect((await call('PUT', '/me/profile', token, { ageRanges: ['6-9', '0-2'], homeNeighborhood: 'Centro' })).status).toBe(200);
    expect(await (await call('GET', '/me', token)).json()).toMatchObject({ profile: { ageRanges: ['0-2', '6-9'], homeNeighborhood: 'Centro' } });
    expect((await call('PUT', '/me/profile', token, { ageRanges: ['João, 4 anos'], homeNeighborhood: null })).status).toBe(400);
  });

  it('une os favoritos de dois aparelhos e ignora lugar inexistente', async () => {
    const [a, b] = [await addPlace('a'), await addPlace('b')];
    const token = await login('Ana');
    const sync = async (add: string[], remove: string[] = []) =>
      ((await (await call('POST', '/me/favorites', token, { add, remove })).json()) as { favorites: string[] }).favorites;
    expect(await sync([a, crypto.randomUUID()])).toEqual([a]);
    expect((await sync([b])).sort()).toEqual([a, b].sort());
    expect(await sync([], [a])).toEqual([b]);
    expect(await sync([b])).toEqual([b]);
    const other = await login('Beto');
    expect(await (await call('POST', '/me/favorites', other, { add: [], remove: [b] })).json()).toEqual({ favorites: [] });
    expect(await sync([])).toEqual([b]);
  });
});

describe('avaliações', () => {
  it('mostra só o primeiro nome, uma por pessoa, e recalcula a nota', async () => {
    const id = await addPlace('a');
    const [ana, beto] = [await login('Ana'), await login('Beto')];
    await call('PUT', `/places/${id}/review`, ana, { stars: 5, comment: '  ' });
    await call('PUT', `/places/${id}/review`, ana, { stars: 3, comment: 'Boa sombra' });
    await call('PUT', `/places/${id}/review`, beto, { stars: 4, comment: null });
    const list = await reviewsOf(id, ana);
    expect(list.map((r) => [r.author, r.stars, r.comment, r.mine])).toEqual([['Beto', 4, null, false], ['Ana', 3, 'Boa sombra', true]]);
    expect((await reviewsOf(id)).some((r) => r.mine)).toBe(false);
    expect((await listed())[0]!.rating).toBe(3.5);
    await call('DELETE', `/places/${id}/review`, ana);
    expect(await reviewsOf(id)).toHaveLength(1);
  });

  it('recusa nota fora da faixa e lugar não publicado', async () => {
    const token = await login('Ana');
    expect((await call('PUT', `/places/${await addPlace('a')}/review`, token, { stars: 6, comment: null })).status).toBe(400);
    expect((await call('PUT', `/places/${await addPlace('b', 'pending')}/review`, token, { stars: 5, comment: null })).status).toBe(404);
    expect((await call('GET', '/places/nao-e-id/reviews')).status).toBe(404);
  });
});

const suggestion: Suggestion = {
  name: 'Pracinha Nova', address: 'Rua Nova, 10', type: 'free', outdoor: true, ageMin: 1, ageMax: 6, description: '',
  features: { bathroom: null, fenced: null, shade: true, accessible: null, parking: null, covered: null },
};

describe('sugestões', () => {
  it('publica na hora, com bairro e posição vindos do endereço', async () => {
    const token = await login('Ana');
    expect((await call('POST', '/suggestions', token, suggestion)).status).toBe(201);
    expect(await listed()).toMatchObject([{ name: 'Pracinha Nova', community: true, neighborhood: 'Petrópolis', ageMin: 1, features: { shade: true, bathroom: null } }]);
    expect((await call('POST', '/suggestions', await login('Beto'), { ...suggestion, name: 'pracinha nova' })).status).toBe(409);
  });

  it('barra endereço fora da cidade, serviço fora do ar e dados inválidos', async () => {
    const token = await login('Ana');
    findAddress.mockResolvedValue(null);
    expect((await call('POST', '/suggestions', token, suggestion)).status).toBe(422);
    findAddress.mockResolvedValue('unavailable');
    expect((await call('POST', '/suggestions', token, suggestion)).status).toBe(503);
    const bad = await call('POST', '/suggestions', token, { ...suggestion, name: 'x' });
    expect([bad.status, await bad.json()]).toEqual([400, { error: 'invalid', message: 'Escreva o nome do lugar.' }]);
    expect(await listed()).toEqual([]);
  });

  it('limita a três por dia', async () => {
    const token = await login('Ana');
    const send = (name: string) => call('POST', '/suggestions', token, { ...suggestion, name });
    for (const name of ['Praça Um', 'Praça Dois', 'Praça Três']) expect((await send(name)).status).toBe(201);
    expect((await send('Praça Quatro')).status).toBe(429);
  });
});

describe('denúncias', () => {
  const report = async (people: string[], body: Report) => {
    for (const name of people) expect((await call('POST', '/reports', await login(name), body)).status).toBe(204);
  };

  it('três pessoas diferentes tiram uma avaliação do ar e da nota', async () => {
    const id = await addPlace('a');
    const ana = await login('Ana');
    await call('PUT', `/places/${id}/review`, ana, { stars: 1, comment: 'ofensa' });
    const target = { kind: 'review' as const, id: (await reviewsOf(id))[0]!.id };
    await report(['Beto', 'Beto', 'Beto', 'Caio'], target);
    expect(await reviewsOf(id)).toHaveLength(1);
    await report(['Duda'], target);
    expect(await reviewsOf(id)).toEqual([]);
    expect((await listed())[0]!.rating).toBeNull();
    await call('PUT', `/places/${id}/review`, ana, { stars: 1, comment: 'de novo' });
    expect(await reviewsOf(id)).toEqual([]);
  });

  it('tira lugar sugerido, mas nunca lugar coletado', async () => {
    const collected = await addPlace('a');
    const { id } = (await (await call('POST', '/suggestions', await login('Ana'), suggestion)).json()) as { id: string };
    await report(['Beto', 'Caio', 'Duda'], { kind: 'place', id });
    expect((await listed()).map((p) => p.id)).toEqual([collected]);
    expect((await call('POST', '/reports', await login('Beto'), { kind: 'place', id: collected })).status).toBe(404);
  });
});

it('excluir a conta apaga tudo o que é da pessoa e mantém o lugar sem autoria', async () => {
  const token = await login('Ana');
  const { id } = (await (await call('POST', '/suggestions', token, suggestion)).json()) as { id: string };
  await call('PUT', '/me/profile', token, { ageRanges: ['0-2'], homeNeighborhood: null });
  await call('POST', '/me/favorites', token, { add: [id], remove: [] });
  await call('PUT', `/places/${id}/review`, token, { stars: 5, comment: 'x' });
  expect((await call('DELETE', '/me', token)).status).toBe(204);
  for (const table of [users, sessions, familyProfiles, favorites, reviews]) expect(await db.select().from(table)).toEqual([]);
  const [place] = await db.select().from(places).where(eq(places.id, id));
  expect(place).toMatchObject({ status: 'published', suggestedBy: null });
});

it('publica a página de privacidade', async () => {
  const res = await app.request('/privacidade');
  expect(res.status).toBe(200);
  expect(await res.text()).toContain('Excluir minha conta');
});
