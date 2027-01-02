import { photosResponseSchema } from '@brinca/shared';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createDb } from '../src/db/client';
import { auditLog, photos, places, users } from '../src/db/schema';
import { createPhotoRoutes } from '../src/photos/routes';
import { cleanJpeg } from '../src/photos/jpeg';
import { TEST_DATABASE_URL } from './database';

const segment = (marker: number, data: number[]) => [0xff, marker, 0, data.length + 2, ...data];
const ascii = (value: string) => [...Buffer.from(value)];
const FRAME = segment(0xc0, [8, 0, 10, 0, 20, 1, 1, 0x11, 0]);
const TABLE = segment(0xdb, [0, 1, 2]);
// Dados com FF 00 e um reinício (FF D0), que não encerram a imagem.
const SCAN = [...segment(0xda, [1, 1, 0, 0, 63, 0]), 5, 0xff, 0x00, 6, 0xff, 0xd0, 7];
const jpeg = (...parts: number[][]) => new Uint8Array([0xff, 0xd8, ...parts.flat(), 0xff, 0xd9]);
const PHOTO = jpeg(segment(0xe1, ascii('Exif GPS -30.03')), TABLE, FRAME, SCAN);
const CLEAN = jpeg(TABLE, FRAME, SCAN);

describe('limpeza da foto', () => {
  it('tira localização, comentários e o que vier depois do fim', () => {
    const adobe = segment(0xee, ascii('Adobe'));
    const dirty = new Uint8Array([...jpeg(segment(0xe0, ascii('JFIF')), segment(0xe1, ascii('Exif GPS')), adobe, TABLE, segment(0xfe, ascii('casa da Ana')), FRAME, SCAN), ...ascii('video')]);
    expect(cleanJpeg(dirty)).toEqual(jpeg(adobe, TABLE, FRAME, SCAN));
    // Metadado escondido entre duas partes de uma imagem progressiva.
    expect(cleanJpeg(jpeg(FRAME, SCAN, segment(0xe1, ascii('GPS')), SCAN))).toEqual(jpeg(FRAME, SCAN, SCAN));
  });

  it('recusa o que não é uma foto JPEG inteira', () => {
    const huge = segment(0xc0, [8, 0xff, 0xff, 0xff, 0xff, 1, 1, 0x11, 0]);
    const broken = [new Uint8Array(), new Uint8Array(ascii('<svg onload=x>')), jpeg(), jpeg(FRAME), jpeg(SCAN), jpeg(huge, SCAN), CLEAN.slice(0, -2), CLEAN.slice(0, 9), new Uint8Array([0xff, 0xd8, 0xff])];
    for (const bytes of broken) expect(cleanJpeg(bytes)).toBeNull();
  });
});

const { db, close } = createDb(TEST_DATABASE_URL);
const verifyGoogle = async (token: string) => ({ sub: token, name: token });
const app = createApp(db, { verifyGoogle });
const call = (method: string, path: string, token?: string, body?: unknown) =>
  app.request(path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const login = async (name: string) => ((await (await call('POST', '/auth/google', undefined, { idToken: name })).json()) as { token: string }).token;
const image = Buffer.from(PHOTO).toString('base64');
const listed = async (token?: string) => photosResponseSchema.parse(await (await call('GET', `/places/${placeId}/photos`, token)).json()).photos;
const stored = () => db.$count(photos);
let placeId: string;
const send = (token?: string, body: unknown = { image }) => call('POST', `/places/${placeId}/photos`, token, body);

beforeAll(() => migrate(db, { migrationsFolder: 'drizzle' }), 40_000);
beforeEach(async () => {
  await db.execute(sql`truncate places, users, reports, audit_log cascade`);
  const [row] = await db
    .insert(places)
    .values({
      slug: 'a', name: 'a', emoji: '🌳', gradient: ['#000', '#fff'], type: 'free', zone: 'centro', neighborhood: 'Centro', address: 'Rua A',
      features: { bathroom: null, fenced: null, shade: null, accessible: null, parking: null, covered: null }, origin: 'discovery', status: 'published', publishedAt: new Date(),
    })
    .returning();
  placeId = row!.id;
});
afterAll(close);

describe('fotos', () => {
  it('publica na hora, já sem metadados e sem dizer quem enviou', async () => {
    const ana = await login('Ana');
    expect((await send(ana)).status).toBe(201);
    const [photo] = await listed(ana);
    expect(photo!.mine).toBe(true);
    const file = await call('GET', `/photos/${photo!.id}`);
    expect(file.headers.get('Content-Type')).toBe('image/jpeg');
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(CLEAN);
    expect((await listed())[0]!.mine).toBe(false);
    expect(Object.keys(photo!).sort()).toEqual(['createdAt', 'id', 'mine']);
  });

  it('exige conta, foto válida e lugar publicado', async () => {
    const ana = await login('Ana');
    expect((await send()).status).toBe(401);
    expect((await send(ana, { image: 'bm90IGEganBlZw==' })).status).toBe(400);
    expect((await send(ana, {})).status).toBe(400);
    expect(await stored()).toBe(0);
    await send(ana);
    const { id } = (await listed())[0]!;
    await db.update(places).set({ status: 'pending' });
    expect((await call('GET', `/photos/${id}`)).status).toBe(404);
    expect((await call('GET', '/photos/nao-e-id')).status).toBe(404);
    expect((await send(ana)).status).toBe(404);
    expect((await call('GET', `/places/${placeId}/photos`)).status).toBe(404);
  });

  it('recusa quando o espaço reservado acaba', async () => {
    const res = await createPhotoRoutes(db, CLEAN.length - 1).request(`/places/${placeId}/photos`, {
      method: 'POST', headers: { Authorization: `Bearer ${await login('Ana')}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ image }),
    });
    expect(res.status).toBe(503);
    expect(await stored()).toBe(0);
  });

  it('limita a dez envios por dia, mesmo apagando', async () => {
    const ana = await login('Ana');
    const [{ id: actorId } = { id: '' }] = await db.select().from(users);
    await db.insert(auditLog).values(Array.from({ length: 9 }, () => ({ actorId, action: 'photo', entity: 'photo', entityId: crypto.randomUUID() })));
    expect((await send(ana)).status).toBe(201);
    await call('DELETE', `/photos/${(await listed())[0]!.id}`, ana);
    expect((await send(ana)).status).toBe(429);
  });

  it('só quem enviou apaga, e a imagem sai do banco', async () => {
    const [ana, beto] = [await login('Ana'), await login('Beto')];
    await send(ana);
    const { id } = (await listed())[0]!;
    await call('DELETE', `/photos/${id}`, beto);
    expect(await stored()).toBe(1);
    expect((await call('DELETE', `/photos/${id}`, ana)).status).toBe(204);
    expect(await stored()).toBe(0);
  });

  it('três denúncias de pessoas diferentes apagam a foto', async () => {
    await send(await login('Ana'));
    const { id } = (await listed())[0]!;
    for (const name of ['Beto', 'Beto', 'Caio']) expect((await call('POST', '/reports', await login(name), { kind: 'photo', id })).status).toBe(204);
    expect(await stored()).toBe(1);
    await call('POST', '/reports', await login('Duda'), { kind: 'photo', id });
    expect(await stored()).toBe(0);
  });

  it('excluir a conta apaga as fotos', async () => {
    const ana = await login('Ana');
    await send(ana);
    expect((await call('DELETE', '/me', ana)).status).toBe(204);
    expect(await stored()).toBe(0);
  });
});
