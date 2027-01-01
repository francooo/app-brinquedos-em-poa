import type { Place } from './place';

export interface WeekendPlan<T extends Place = Place> {
  saturdayMorning: T | null;
  saturdayRain: T | null;
  sundayMorning: T | null;
  sundayAfternoon: T | null;
}

/** Monta o roteiro priorizando favoritos e sem repetir lugar. */
export function buildWeekendPlan<T extends Place>(places: readonly T[], favoriteIds: ReadonlySet<string>): WeekendPlan<T> {
  const used = new Set<string>();
  const favoritesFirst = [...places].sort((a, b) => Number(favoriteIds.has(b.id)) - Number(favoriteIds.has(a.id)));
  const take = (accepts: (p: T) => boolean): T | null => {
    const found = favoritesFirst.find((p) => !used.has(p.id) && accepts(p)) ?? null;
    if (found) used.add(found.id);
    return found;
  };
  // O plano B é reservado antes, para não ser consumido pelos outros horários.
  const saturdayRain = take((p) => p.features.covered === true);
  const saturdayMorning = take((p) => favoriteIds.has(p.id)) ?? take((p) => p.type === 'free');
  return {
    saturdayMorning,
    saturdayRain,
    sundayMorning: take((p) => p.type === 'free'),
    sundayAfternoon: take((p) => p.type === 'free'),
  };
}
