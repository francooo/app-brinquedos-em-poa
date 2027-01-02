import { normalize } from './filters';
import type { PlaceWithDistance } from './place';

export const PLAN_SLOTS = ['saturdayMorning', 'saturdayRain', 'sundayMorning', 'sundayAfternoon'] as const;
export type PlanSlot = (typeof PLAN_SLOTS)[number];
export type WeekendPlan<T extends PlaceWithDistance = PlaceWithDistance> = Record<PlanSlot, T | null>;

export interface PlanPreferences {
  favoriteIds: ReadonlySet<string>;
  homeNeighborhood?: string | null;
  /** Muda a ordem entre lugares equivalentes, para o roteiro não ser igual toda semana. */
  seed?: string;
}

const NEAR_KM = 3;

/** FNV-1a: basta para embaralhar sempre do mesmo jeito. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193);
  return value >>> 0;
}

/** Favoritos, depois o bairro da família, depois os mais perto. */
export function rankForPlan<T extends PlaceWithDistance>(places: readonly T[], { favoriteIds, homeNeighborhood, seed }: PlanPreferences): T[] {
  const home = homeNeighborhood ? normalize(homeNeighborhood) : null;
  const key = (p: T) => [
    favoriteIds.has(p.id) ? 0 : 1,
    home && normalize(p.neighborhood) === home ? 0 : 1,
    p.distanceKm == null ? Number.MAX_SAFE_INTEGER : Math.floor(p.distanceKm / NEAR_KM),
    seed === undefined ? 0 : hash(seed + p.id),
  ];
  return places
    .map((place) => ({ place, key: key(place) }))
    .sort((a, b) => a.key.map((value, i) => value - b.key[i]!).find((diff) => diff !== 0) ?? 0)
    .map(({ place }) => place);
}

function suits(place: PlaceWithDistance, slot: PlanSlot, favoriteIds: ReadonlySet<string>): boolean {
  if (slot === 'saturdayRain') return place.features.covered === true;
  return place.type === 'free' || (slot === 'saturdayMorning' && favoriteIds.has(place.id));
}

/** Monta o roteiro priorizando favoritos e sem repetir lugar. */
export function buildWeekendPlan<T extends PlaceWithDistance>(places: readonly T[], preferences: PlanPreferences): WeekendPlan<T> {
  const ranked = rankForPlan(places, preferences);
  const plan: WeekendPlan<T> = { saturdayMorning: null, saturdayRain: null, sundayMorning: null, sundayAfternoon: null };
  // O plano B é reservado antes, para não ser consumido pelos outros horários.
  for (const slot of ['saturdayRain', 'saturdayMorning', 'sundayMorning', 'sundayAfternoon'] as const) {
    plan[slot] = ranked.find((p) => suits(p, slot, preferences.favoriteIds) && !Object.values(plan).includes(p)) ?? null;
  }
  return plan;
}

/** Próxima opção para um horário, em rodízio. Devolve a atual quando não há outra. */
export function nextForSlot<T extends PlaceWithDistance>(places: readonly T[], plan: WeekendPlan<T>, slot: PlanSlot, preferences: PlanPreferences): T | null {
  const current = plan[slot];
  const taken = new Set(PLAN_SLOTS.filter((s) => s !== slot).map((s) => plan[s]?.id));
  const options = rankForPlan(places, preferences).filter((p) => suits(p, slot, preferences.favoriteIds) && !taken.has(p.id));
  return options[(options.findIndex((p) => p.id === current?.id) + 1) % options.length] ?? current;
}
