import { normalize } from './filters';
import type { Place } from './place';
import { isoDate, isRainy, type WeatherDay, weekendOf } from './weather';

export type Notice =
  | { id: string; kind: 'rain'; when: string; rainChance: number | null }
  | { id: string; kind: 'plan' }
  | { id: string; kind: 'place'; place: Place };

interface Sources {
  places: readonly Place[];
  days: readonly WeatherDay[];
  homeNeighborhood: string | null;
  /** Sábado do roteiro salvo no aparelho. */
  planSaturday: string | null;
  /** Lugares publicados antes disso já estavam no app quando a família chegou. */
  since: number;
  now: Date;
}

const MAX_PLACES = 10;
const KEEP_MS = 30 * 86_400_000;
const WEEKEND = ['Sábado', 'Domingo'] as const;

/** Chuva e roteiro primeiro, porque vencem logo; depois os lugares, do mais novo para o mais antigo. */
export function buildNotices({ places, days, homeNeighborhood, planSaturday, since, now }: Sources): Notice[] {
  const weekend = weekendOf(now);
  const names = new Map([
    [weekend.saturday, WEEKEND[0] as string],
    [weekend.sunday, WEEKEND[1]],
    [isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)), 'Amanhã'],
    [isoDate(now), 'Hoje'],
  ]);
  const rain = days.flatMap((day): Notice[] => {
    const when = names.get(day.date);
    return when && day.date >= isoDate(now) && isRainy(day) ? [{ id: `chuva-${day.date}`, kind: 'rain', when, rainChance: day.rainChance }] : [];
  });

  const nearWeekend = [5, 6, 0].includes(now.getDay());
  const plan: Notice[] = nearWeekend && planSaturday === weekend.saturday ? [{ id: `roteiro-${planSaturday}`, kind: 'plan' }] : [];

  const home = homeNeighborhood && normalize(homeNeighborhood);
  const from = Math.max(since, now.getTime() - KEEP_MS);
  const fresh = places
    .map((place) => ({ place, at: place.publishedAt === null ? 0 : Date.parse(place.publishedAt) }))
    .filter(({ place, at }) => at > from && (!home || normalize(place.neighborhood) === home))
    .sort((a, b) => b.at - a.at)
    .slice(0, MAX_PLACES)
    .map(({ place }): Notice => ({ id: `lugar-${place.id}`, kind: 'place', place }));

  return [...rain, ...plan, ...fresh];
}
