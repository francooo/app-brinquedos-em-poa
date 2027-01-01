import { mapPosition, zoneFromCoordinates } from '@brinca/shared';
import type { Db } from '../db/client';
import { places, placeSources } from '../db/schema';
import { type Candidate, isSamePlace, lookFor, slugify } from './candidate';
import type { SearchPages } from './firecrawl';
import type { Geocode } from './geocode';

const TOPICS = [
  'parques e praças com playground infantil',
  'espaço kids, parque indoor e brinquedoteca',
  'pracinha revitalizada com brinquedos novos',
  'passeios com crianças pequenas',
];
const AREAS = ['Zona Norte', 'Zona Sul', 'Zona Leste', 'Centro Histórico e Cidade Baixa'];
const WEEK_MS = 7 * 86_400_000;

/** Uma busca por zona, trocando o tema a cada semana para variar as fontes. */
export function queriesFor(now: Date): string[] {
  const week = Math.floor(now.getTime() / WEEK_MS);
  return AREAS.map((area, i) => `${TOPICS[(week + i) % TOPICS.length]} ${area} Porto Alegre`);
}

export interface DiscoveryResult {
  created: number;
  matched: number;
  failedQueries: number;
}

interface Deps {
  search: SearchPages;
  geocode: Geocode;
  now?: Date;
  /** Para antes do limite de tempo da função, preservando o que já foi salvo. */
  budgetMs?: number;
}

export async function runDiscovery(db: Db, { search, geocode, now = new Date(), budgetMs = 240_000 }: Deps): Promise<DiscoveryResult> {
  const deadline = Date.now() + budgetMs;
  const settled = await Promise.allSettled(queriesFor(now).map(search));
  const failures = settled.filter((r) => r.status === 'rejected');
  for (const failure of failures) console.error('busca falhou:', failure.reason);
  if (failures.length === settled.length) throw new Error('Todas as buscas falharam');

  const pages = settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  // Inclui rejeitados: o que a equipe recusou não volta para a fila.
  const known = await db.select({ id: places.id, name: places.name, address: places.address }).from(places);
  const result: DiscoveryResult = { created: 0, matched: 0, failedQueries: failures.length };

  for (const { url, candidates } of pages) {
    for (const candidate of candidates) {
      if (Date.now() > deadline) return result;
      let existing = known.find((k) => isSamePlace(k, candidate));
      if (existing) {
        result.matched += 1;
      } else {
        const created = await insertCandidate(db, candidate, geocode);
        if (!created) continue;
        known.push(created);
        existing = created;
        result.created += 1;
      }
      await db.insert(placeSources).values({ placeId: existing.id, url, evidence: candidate.evidence }).onConflictDoNothing();
    }
  }
  return result;
}

async function insertCandidate(db: Db, c: Candidate, geocode: Geocode) {
  const point = await geocode(c);
  const swapped = c.ageMin !== null && c.ageMax !== null && c.ageMin > c.ageMax;
  const [created] = await db
    .insert(places)
    .values({
      slug: slugify(c.neighborhood ? `${c.name} ${c.neighborhood}` : c.name),
      name: c.name,
      ...lookFor(c.name, c.outdoor),
      type: c.type,
      priceLabel: c.type === 'paid' ? c.priceLabel : null,
      ageMin: swapped ? c.ageMax : c.ageMin,
      ageMax: swapped ? c.ageMin : c.ageMax,
      zone: point ? zoneFromCoordinates(point) : 'centro',
      neighborhood: c.neighborhood ?? '',
      address: c.address ?? '',
      ...(point && { ...point, ...mapPosition(point) }),
      hours: c.hours,
      description: c.summary ?? '',
      outdoor: c.outdoor,
      features: {
        bathroom: c.bathroom,
        fenced: c.fenced,
        shade: c.shade,
        accessible: c.accessible,
        parking: c.parking,
        covered: c.covered,
      },
      origin: 'discovery',
    })
    .onConflictDoNothing({ target: places.slug })
    .returning({ id: places.id, name: places.name, address: places.address });
  return created ?? null;
}
