import { mapPosition, zoneFromCoordinates } from '@brinca/shared';
import { and, eq, ne } from 'drizzle-orm';
import type { Db } from '../db/client';
import { auditLog, places, placeSources } from '../db/schema';
import type { SearchMaps } from './maps';
import type { CityMapData, FindStreet } from './osm';
import { type FoundPlace, isSamePlace, lookFor, slugify } from './place';

export interface DiscoveryResult {
  created: number;
  matched: number;
  closed: number;
  failedSources: string[];
}

interface Deps {
  cityMap: () => Promise<CityMapData>;
  /** Ausente enquanto não houver chave do Firecrawl: os lugares gratuitos continuam sendo coletados. */
  maps?: SearchMaps;
  findStreet: FindStreet;
  now?: Date;
  /** Para antes do limite de tempo da função; o que faltar entra na próxima coleta. */
  budgetMs?: number;
}

const DAY_MS = 86_400_000;

/** Busca lugares nas fontes externas e publica direto no app, sem aprovação manual. */
export async function runDiscovery(db: Db, { cityMap, maps, findStreet, now = new Date(), budgetMs = 240_000 }: Deps): Promise<DiscoveryResult> {
  const deadline = Date.now() + budgetMs;
  const [city, paid] = await Promise.allSettled([cityMap(), maps?.() ?? Promise.resolve([])]);
  const result: DiscoveryResult = { created: 0, matched: 0, closed: 0, failedSources: [] };
  for (const [name, source] of [['openstreetmap', city], ['firecrawl', paid]] as const) {
    if (source.status === 'fulfilled') continue;
    console.error(`fonte ${name} falhou:`, source.reason);
    result.failedSources.push(name);
  }
  const map = city.status === 'fulfilled' ? city.value : null;
  const found = [...(paid.status === 'fulfilled' ? paid.value : []), ...(map?.places ?? [])];
  if (found.length === 0) throw new Error('Nenhuma fonte trouxe lugares');

  // Inclui rejeitados: o que a equipe tirou do app não volta sozinho.
  const known = await db
    .select({ id: places.id, name: places.name, lat: places.lat, lng: places.lng, status: places.status, origin: places.origin, hours: places.hours })
    .from(places);
  const sources = new Map((await db.select().from(placeSources)).map((s) => [s.url, s.placeId]));
  const edited = new Set(
    (await db.select({ id: auditLog.entityId }).from(auditLog).where(and(eq(auditLog.entity, 'place'), eq(auditLog.action, 'update')))).map((l) => l.id),
  );
  // A carga inicial não é novidade: sem isso, a lista inteira apareceria com o selo "novo".
  const publishedAt = known.length === 0 ? new Date(now.getTime() - 30 * DAY_MS) : now;

  for (const place of found) {
    if (Date.now() > deadline) break;
    const existing = known.find((k) => k.id === sources.get(place.url)) ?? known.find((k) => isSamePlace(k, place));
    if (!existing) {
      if (place.closed) continue;
      const created = await publish(place);
      if (!created) continue;
      known.push(created);
      await link(created.id, place);
      result.created += 1;
      continue;
    }
    result.matched += 1;
    await link(existing.id, place);
    // O que a equipe corrigiu à mão prevalece sobre a coleta.
    if (existing.origin !== 'discovery' || edited.has(existing.id)) continue;
    if (place.closed && existing.status === 'published') {
      await db.update(places).set({ status: 'rejected', updatedAt: now }).where(and(eq(places.id, existing.id), ne(places.status, 'rejected')));
      await db.insert(auditLog).values({ action: 'auto_close', entity: 'place', entityId: existing.id, details: { url: place.url } });
      result.closed += 1;
    } else if (place.hours && place.hours !== existing.hours) {
      await db.update(places).set({ hours: place.hours, updatedAt: now }).where(eq(places.id, existing.id));
    }
  }
  return result;

  async function link(placeId: string, { url, evidence }: FoundPlace) {
    await db.insert(placeSources).values({ placeId, url, evidence }).onConflictDoNothing();
    sources.set(url, placeId);
  }

  async function publish(p: FoundPlace) {
    const neighborhood = map?.neighborhoodAt(p) ?? p.neighborhood ?? '';
    const address = p.address ?? [await findStreet(p), neighborhood].filter(Boolean).join(' - ');
    const [created] = await db
      .insert(places)
      .values({
        slug: slugify(`${p.name} ${neighborhood}`),
        name: p.name,
        ...lookFor(p.name, p.outdoor),
        type: p.type,
        zone: zoneFromCoordinates(p),
        neighborhood,
        address: address || 'Porto Alegre',
        lat: p.lat,
        lng: p.lng,
        ...mapPosition(p),
        hours: p.hours,
        description: describe(p, neighborhood),
        outdoor: p.outdoor,
        features: p.features,
        status: 'published',
        publishedAt,
        origin: 'discovery',
      })
      .onConflictDoNothing({ target: places.slug })
      .returning({ id: places.id, name: places.name, lat: places.lat, lng: places.lng, status: places.status, origin: places.origin, hours: places.hours });
    return created ?? null;
  }
}

/** Só afirma o que a fonte comprova. */
function describe({ type, name }: FoundPlace, neighborhood: string): string {
  const where = neighborhood ? ` no bairro ${neighborhood}` : ' em Porto Alegre';
  if (type === 'paid') return `Espaço de diversão para crianças${where}. Consulte valores e idades com o local antes de ir.`;
  return `${/^parque /i.test(name) ? 'Parque' : /^praça /i.test(name) ? 'Praça' : 'Área pública'} com parquinho ao ar livre${where}. Entrada gratuita.`;
}
