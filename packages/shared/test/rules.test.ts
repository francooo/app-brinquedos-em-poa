import { describe, expect, it } from 'vitest';
import { buildWeekendPlan, filterPlaces, inCollection, placeSchema, type PlaceWithDistance } from '../src';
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
  it('prioriza favoritos, reserva o plano B coberto e não repete lugar', () => {
    const plan = buildWeekendPlan(places, new Set(['3', '9']));
    expect(plan.saturdayMorning?.id).toBe('3');
    expect(plan.saturdayRain?.id).toBe('9');
    const chosen = Object.values(plan).map((p) => p?.id);
    expect(new Set(chosen).size).toBe(4);
  });

  it('funciona sem lugares', () => {
    expect(Object.values(buildWeekendPlan([], new Set()))).toEqual([null, null, null, null]);
  });
});
