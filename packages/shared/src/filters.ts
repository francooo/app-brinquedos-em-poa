import type { PlaceWithDistance, Zone } from './place';

export type CategoryFilter = 'all' | 'free' | 'paid' | 'outdoor' | 'accessible' | 'parking';
export type AgeFilter = 'all' | '0-2' | '3-5' | '6-9' | '10+';
export type SortMode = 'relevance' | 'rating' | 'distance' | 'reviews';
export type AreaFilter = { zone: Zone } | { neighborhood: string } | null;
export type Collection = 'all' | 'near' | 'rain' | 'birthday' | 'nature';

export interface PlaceFilters {
  query?: string;
  category?: CategoryFilter;
  area?: AreaFilter;
  age?: AgeFilter;
  coveredOnly?: boolean;
  sort?: SortMode;
}

const AGE_RANGES: Record<Exclude<AgeFilter, 'all'>, [number, number]> = {
  '0-2': [0, 2],
  '3-5': [3, 5],
  '6-9': [6, 9],
  '10+': [10, 99],
};

/** Minúsculas e sem acento: "germania" encontra "Germânia". */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function matchesAge(place: PlaceWithDistance, age: AgeFilter): boolean {
  if (age === 'all') return true;
  // Sem faixa informada, não dá para prometer que o lugar serve para a idade.
  if (place.ageMin === null && place.ageMax === null) return false;
  const [low, high] = AGE_RANGES[age];
  return (place.ageMin ?? 0) <= high && (place.ageMax ?? 99) >= low;
}

export function matchesCategory(place: PlaceWithDistance, category: CategoryFilter): boolean {
  switch (category) {
    case 'all':
      return true;
    case 'free':
    case 'paid':
      return place.type === category;
    case 'outdoor':
      return place.outdoor === true;
    case 'accessible':
      return place.features.accessible === true;
    case 'parking':
      return place.features.parking === true;
  }
}

export function matchesArea(place: PlaceWithDistance, area: AreaFilter): boolean {
  if (!area) return true;
  if ('zone' in area) return place.zone === area.zone;
  return normalize(place.neighborhood) === normalize(area.neighborhood);
}

const CONNECTORS = new Set(['a', 'o', 'e', 'da', 'de', 'do', 'das', 'dos', 'na', 'no', 'em']);

/** Todas as palavras precisam aparecer, em qualquer ordem: "parque da redenção" encontra "Parque Farroupilha (Redenção)". */
function matchesQuery(place: PlaceWithDistance, query: string): boolean {
  const words = normalize(query).split(/\s+/);
  const relevant = words.filter((w) => !CONNECTORS.has(w));
  const text = normalize(`${place.name} ${place.neighborhood} ${place.description}`);
  return (relevant.length ? relevant : words).every((w) => text.includes(w));
}

/** Tira do que foi falado o que não ajuda a busca: "Procurar Parque Germânia." vira "Parque Germânia". */
export function spokenQuery(transcript: string): string {
  return transcript.trim().replace(/[.,!?]+$/, '').replace(/^(buscar?|procurar?|encontrar|mostrar?)\s+(por\s+)?/i, '').trim();
}

/** Valores ausentes vão sempre para o fim. */
function compare(a: number | null | undefined, b: number | null | undefined, direction: 1 | -1): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return (a - b) * direction;
}

export function filterPlaces<T extends PlaceWithDistance>(places: readonly T[], filters: PlaceFilters): T[] {
  const { query = '', category = 'all', area = null, age = 'all', coveredOnly = false, sort = 'relevance' } = filters;
  const result = places.filter(
    (p) =>
      matchesCategory(p, category) &&
      matchesArea(p, area) &&
      matchesAge(p, age) &&
      (!coveredOnly || p.features.covered === true) &&
      matchesQuery(p, query),
  );
  if (sort === 'rating') result.sort((a, b) => compare(a.rating, b.rating, -1));
  if (sort === 'distance') result.sort((a, b) => compare(a.distanceKm, b.distanceKm, 1));
  if (sort === 'reviews') result.sort((a, b) => b.reviewCount - a.reviewCount);
  return result;
}

export function inCollection(place: PlaceWithDistance, collection: Collection): boolean {
  switch (collection) {
    case 'all':
      return true;
    case 'near':
      return place.distanceKm != null && place.distanceKm <= 3;
    case 'rain':
      return place.features.covered === true;
    case 'birthday':
      return place.type === 'paid' || (place.rating ?? 0) >= 4.8;
    case 'nature':
      return place.outdoor === true;
  }
}
