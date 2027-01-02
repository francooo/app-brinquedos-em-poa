import { describe, expect, it } from 'vitest';
import {
  buildWeekendPlan, describeWeather, filterPlaces, inCollection, isRainy, nextForSlot, placeSchema, type PlaceWithDistance, rankForPlan, spokenQuery,
  weekendOf,
} from '../src';
import kit from './fixtures/kit-places.json';

const places = kit as PlaceWithDistance[];
const ids = (list: PlaceWithDistance[]) => list.map((p) => Number(p.id));
const first = places[0]!;

describe('massa do kit', () => {
  it('segue o contrato da API', () => {
    expect(places).toHaveLength(14);
    for (const place of places) expect(placeSchema.safeParse(place).success).toBe(true);
  });
});

describe('filterPlaces', () => {
  it('separa gratuitos e pagos', () => {
    expect(ids(filterPlaces(places, { category: 'paid' }))).toEqual([7, 8, 9, 14]);
    expect(filterPlaces(places, { category: 'free' })).toHaveLength(10);
  });

  it('filtra por estrutura e ar livre', () => {
    expect(ids(filterPlaces(places, { category: 'parking' }))).not.toContain(1);
    expect(ids(filterPlaces(places, { category: 'accessible' }))).not.toContain(6);
    expect(ids(filterPlaces(places, { category: 'outdoor' }))).not.toContain(7);
  });

  it('filtra por zona e por bairro', () => {
    expect(ids(filterPlaces(places, { area: { zone: 'sul' } }))).toEqual([5, 11, 13]);
    expect(ids(filterPlaces(places, { area: { neighborhood: 'moinhos de vento' } }))).toEqual([2, 9]);
  });

  it('cruza a faixa de idade nas bordas', () => {
    expect(ids(filterPlaces(places, { age: '0-2' }))).not.toContain(7);
    expect(ids(filterPlaces(places, { age: '3-5' }))).toContain(7);
    expect(ids(filterPlaces(places, { age: '10+' }))).toEqual([1, 3, 4, 5, 7, 10, 12, 14]);
  });

  it('não promete idade quando a faixa não foi informada', () => {
    const unknown = { ...first, ageMin: null, ageMax: null };
    expect(filterPlaces([unknown], { age: '3-5' })).toHaveLength(0);
    expect(filterPlaces([unknown], {})).toHaveLength(1);
  });

  it('não trata "não informado" como disponível', () => {
    const unknown = { ...first, features: { ...first.features, parking: null, covered: null } };
    expect(filterPlaces([unknown], { category: 'parking' })).toHaveLength(0);
    expect(filterPlaces([unknown], { coveredOnly: true })).toHaveLength(0);
  });

  it('busca ignorando acentos e maiúsculas', () => {
    expect(ids(filterPlaces(places, { query: 'GERMANIA' }))).toEqual([3]);
  });

  it('modo chuva combina com os demais filtros', () => {
    expect(ids(filterPlaces(places, { coveredOnly: true, area: { zone: 'leste' } }))).toEqual([14]);
  });

  it('ordena e deixa valores ausentes no fim, sem alterar a lista original', () => {
    const unrated = { ...first, id: '99', rating: null, distanceKm: null };
    const input = [unrated, ...places];
    expect(ids(filterPlaces(input, { sort: 'rating' })).slice(0, 1)).toEqual([3]);
    expect(ids(filterPlaces(input, { sort: 'rating' })).at(-1)).toBe(99);
    expect(ids(filterPlaces(input, { sort: 'distance' })).slice(0, 2)).toEqual([1, 6]);
    expect(ids(filterPlaces(input, { sort: 'distance' })).at(-1)).toBe(99);
    expect(ids(filterPlaces(input, { sort: 'reviews' }))[0]).toBe(4);
    expect(input[0]).toBe(unrated);
  });
});

describe('inCollection', () => {
  const collect = (c: Parameters<typeof inCollection>[1]) => ids(places.filter((p) => inCollection(p, c)));

  it('segue as regras do protótipo', () => {
    expect(collect('near')).toEqual([1, 2, 4, 5, 6, 9, 10]);
    expect(collect('rain')).toEqual([7, 8, 9, 14]);
    expect(collect('birthday')).toEqual([1, 3, 4, 7, 8, 9, 14]);
    expect(collect('nature')).toHaveLength(10);
  });
});

describe('buildWeekendPlan', () => {
  const favoriteIds = new Set(['3', '9']);

  it('prioriza favoritos, reserva o plano B coberto e não repete lugar', () => {
    const plan = buildWeekendPlan(places, { favoriteIds });
    expect(plan.saturdayMorning?.id).toBe('3');
    expect(plan.saturdayRain?.id).toBe('9');
    const chosen = Object.values(plan).map((p) => p?.id);
    expect(new Set(chosen).size).toBe(4);
  });

  it('sem favoritos, começa pelo bairro da família e depois pelos mais perto', () => {
    const ranked = ids(rankForPlan(places, { favoriteIds: new Set(), homeNeighborhood: 'Moinhos de Vento', seed: 'x' }));
    expect(ranked.slice(0, 2).sort()).toEqual([2, 9]);
    const distances = rankForPlan(places, { favoriteIds: new Set(), seed: 'x' }).map((p) => Math.floor(p.distanceKm! / 3));
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  it('varia entre semanas, mas é estável na mesma semana', () => {
    const far = places.map((p) => ({ ...p, distanceKm: null }));
    const week = (seed: string) => ids(rankForPlan(far, { favoriteIds: new Set(), seed }));
    expect(week('2027-01-02')).toEqual(week('2027-01-02'));
    expect(week('2027-01-02')).not.toEqual(week('2027-01-09'));
  });

  it('a troca percorre todas as opções sem repetir os outros horários', () => {
    const plan = buildWeekendPlan(places, { favoriteIds });
    const seen = new Set<string>();
    for (let i = 0; i < 4; i++) {
      plan.saturdayRain = nextForSlot(places, plan, 'saturdayRain', { favoriteIds });
      seen.add(plan.saturdayRain!.id);
    }
    expect([...seen].sort()).toEqual(['14', '7', '8', '9']);
    plan.sundayMorning = nextForSlot(places, plan, 'sundayMorning', { favoriteIds });
    expect(new Set(Object.values(plan).map((p) => p?.id)).size).toBe(4);
  });

  it('funciona sem lugares', () => {
    const empty = buildWeekendPlan([], { favoriteIds: new Set() });
    expect(Object.values(empty)).toEqual([null, null, null, null]);
    expect(nextForSlot([], empty, 'saturdayRain', { favoriteIds: new Set() })).toBeNull();
  });
});

describe('busca por palavras e por voz', () => {
  it('aceita palavras fora de ordem e ignora ligações', () => {
    expect(ids(filterPlaces(places, { query: 'redenção parque da' }))).toContain(1);
    expect(filterPlaces(places, { query: 'parque inexistente' })).toHaveLength(0);
  });

  it('limpa o que foi falado', () => {
    expect(spokenQuery(' Procurar por Parque Germânia. ')).toBe('Parque Germânia');
    expect(spokenQuery('Moinhos de Vento')).toBe('Moinhos de Vento');
  });
});

describe('tempo', () => {
  const day = { date: '2027-01-02', code: 61, min: 18, max: 25, rainChance: 50 as number | null };

  it('decide se é dia de chuva', () => {
    expect(isRainy(day)).toBe(true);
    expect(isRainy({ ...day, rainChance: 49 })).toBe(false);
    expect(isRainy({ ...day, rainChance: null })).toBe(true);
    expect(isRainy({ ...day, rainChance: null, code: 3 })).toBe(false);
  });

  it('descreve os códigos', () => {
    expect([0, 2, 3, 45, 53, 61, 73, 81, 95].map((c) => describeWeather(c).emoji)).toEqual(['☀️', '🌤️', '☁️', '🌫️', '🌦️', '🌧️', '🌨️', '🌧️', '⛈️']);
  });

  it('acha o fim de semana pela data local', () => {
    const weekend = { saturday: '2027-01-02', sunday: '2027-01-03' };
    expect(weekendOf(new Date(2027, 0, 1, 23, 59))).toEqual(weekend);
    expect(weekendOf(new Date(2027, 0, 2, 0, 1))).toEqual(weekend);
    expect(weekendOf(new Date(2027, 0, 3, 23))).toEqual(weekend);
    expect(weekendOf(new Date(2027, 0, 4))).toEqual({ saturday: '2027-01-09', sunday: '2027-01-10' });
    expect(weekendOf(new Date(2026, 11, 28)).saturday).toBe('2027-01-02');
  });
});
