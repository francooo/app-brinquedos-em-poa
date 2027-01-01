import { describe, expect, it, vi } from 'vitest';
import { createMapsSearch, formatHours, parseMapsResponse } from '../src/discovery/maps';
import { createStreetFinder, fetchCityMap, parseCityMap } from '../src/discovery/osm';
import { isSamePlace, lookFor, slugify } from '../src/discovery/place';

const square = (south: number, west: number, size: number) =>
  [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]].map(([y, x]) => ({ lat: south + y! * size, lon: west + x! * size }));
const way = (id: number, tags: object, geometry?: object[]) => ({ type: 'way', id, tags, geometry });
const node = (id: number, lat: number, lon: number, tags: object = {}) => ({ type: 'node', id, lat, lon, tags: { leisure: 'playground', ...tags } });
const cityMap = {
  elements: [
    { type: 'relation', id: 1, tags: { boundary: 'administrative', name: 'Bairro Teste' }, members: [{ role: 'outer', geometry: square(-30.06, -51.24, 0.05) }] },
    way(10, { leisure: 'park', name: 'Parque Grande', loc_name: 'Redondão' }, square(-30.05, -51.23, 0.02)),
    way(11, { leisure: 'park', name: 'Praça Dentro', loc_name: 'Praça de Dentro' }, square(-30.05, -51.23, 0.002)),
    way(12, { leisure: 'park', name: 'Praça Sem Brinquedo' }, square(-30.02, -51.2, 0.001)),
    way(13, { leisure: 'park', name: 'Condomínio', access: 'private' }, square(-30.1, -51.2, 0.01)),
    node(20, -30.04, -51.22, { wheelchair: 'yes' }),
    node(21, -30.041, -51.221),
    node(22, -30.049, -51.229),
    node(23, -30.0495, -51.2295, { access: 'private' }),
    node(24, -30.095, -51.195),
    node(25, -30.0201, -51.19, { name: 'Pracinha' }),
  ],
};

describe('lugares gratuitos do OpenStreetMap', () => {
  it('só traz áreas públicas com parquinho, no contorno mais específico', () => {
    const { places } = parseCityMap(cityMap);
    expect(places.map((p) => p.name)).toEqual(['Parque Grande (Redondão)', 'Praça Dentro']);
    expect(places[0]).toMatchObject({ type: 'free', neighborhood: 'Bairro Teste', lat: -30.04, url: 'https://www.openstreetmap.org/way/10' });
    expect(places[0]!.features).toMatchObject({ accessible: true, bathroom: null });
    expect(places[1]!.features.accessible).toBeNull();
  });

  it('recusa resposta interrompida e tenta o segundo servidor', async () => {
    expect(() => parseCityMap({ ...cityMap, remark: 'runtime error: timed out' })).toThrow();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('', { status: 504 })).mockResolvedValueOnce(Response.json(cityMap));
    expect((await fetchCityMap(fetcher)).places).toHaveLength(2);
  });

  it('segue sem a rua quando o serviço de endereços cai', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const point = { lat: -30.03, lng: -51.2 };
    expect(await createStreetFinder(async () => Response.json({ address: { road: 'Rua A' } }), 0)(point)).toBe('Rua A');
    expect(await createStreetFinder(() => Promise.reject(new Error('fora do ar')), 0)(point)).toBeNull();
  });
});

const business = {
  name: 'Salto Park | Parque de Trampolins', address: 'Av. X, 100 - Loja 2 - Cristal, Porto Alegre - RS, 90810-080', latitude: -30.08, longitude: -51.24,
  categories: ['Playground interno', 'Serviços para festas infantis'], business_status: 'operational', review_count: 180,
  maps_url: 'https://maps.test/1', opening_hours: null,
};
const reply = (...results: unknown[]) => ({ success: true, data: { alexandria: [{ data: { results } }] } });

describe('espaços pagos do mapa', () => {
  it('limpa nome e endereço e marca o que é coberto', () => {
    expect(parseMapsResponse(reply(business))).toMatchObject([
      { name: 'Salto Park', type: 'paid', address: 'Av. X, 100 - Loja 2 - Cristal', neighborhood: 'Cristal', outdoor: false, closed: false, features: { covered: true, parking: null } },
    ]);
  });

  it('descarta festas, lojas, escolas, cadastros duvidosos e outras cidades', () => {
    const bad = [
      { categories: ['Centro de recreação', 'Buffet infantil'] }, { categories: ['Brinquedoteca', 'Loja de Brinquedos'] }, { categories: ['Shopping center'] },
      { categories: ['Área de recreação', 'Escola de esportes'] }, { review_count: 1 }, { review_count: null }, { latitude: -29.1 }, { address: null },
    ];
    expect(parseMapsResponse(reply(...bad.map((b) => ({ ...business, ...b })), null, 'x'))).toEqual([]);
  });

  it('trata praça com playground como gratuita', () => {
    expect(parseMapsResponse(reply({ ...business, name: 'Praça Z', categories: ['Playground'] }))[0]).toMatchObject({ type: 'free', outdoor: true });
    expect(parseMapsResponse(reply({ ...business, name: 'Parque infantil', categories: ['Playground'] }))).toEqual([]);
  });

  it('une as buscas sem repetir e falha só quando todas falham', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let n = 0;
    const flaky = async () => (n++ === 0 ? new Response('', { status: 500 }) : Response.json(reply(business)));
    expect(await createMapsSearch('chave', flaky)()).toHaveLength(1);
    await expect(createMapsSearch('chave', async () => new Response('', { status: 402 }))()).rejects.toThrow('Todas');
  });
});

describe('horário', () => {
  const week = (...hours: string[][]) => hours.map((h, i) => ({ date: `2027-01-${String(4 + i).padStart(2, '0')}`, hours: h }));
  const all = ['10:00–22:00'];

  it('agrupa dias seguidos iguais', () => {
    expect(formatHours(week(['Fechado'], all, all, all, all, all, ['09:30–12:00', '14:00–21:00']))).toBe('Seg fechado · Ter–sáb 10h–22h · Dom 9h30–12h e 14h–21h');
  });

  it('não usa o horário de feriado como se fosse o habitual', () => {
    const holiday = { date: '2027-01-01', hours: ['Fechado'] };
    const others = week(all, all, all, all).concat({ date: '2027-01-02', hours: all }, { date: '2027-01-03', hours: all });
    expect(formatHours([holiday, ...others])).toBe('Seg–qui 10h–22h · Sex a confirmar · Sáb–dom 10h–22h');
    expect(formatHours([holiday])).toBeNull();
    expect(formatHours([])).toBeNull();
  });
});

describe('identidade do lugar', () => {
  const at = (name: string, lat: number | null = null, lng: number | null = null) => ({ name, lat, lng });

  it('reconhece variações do nome, com ou sem apelido', () => {
    expect(isSamePlace(at('Praça da Matriz'), at('praca MATRIZ'))).toBe(true);
    expect(isSamePlace(at('Parque Farroupilha (Redenção)'), at('Parque Farroupilha'))).toBe(true);
    expect(isSamePlace(at('Praça da Matriz'), at('Praça da Encol'))).toBe(false);
  });

  it('não junta praças homônimas de bairros distantes', () => {
    expect(isSamePlace(at('Praça 1', -30.03, -51.2), at('Praça 1', -30.1, -51.15))).toBe(false);
    expect(isSamePlace(at('Praça 1', -30.03, -51.2), at('Praça 1', -30.031, -51.201))).toBe(true);
  });

  it('gera slug e visual estáveis', () => {
    expect(slugify('Parque Farroupilha (Redenção)')).toBe('parque-farroupilha-redencao');
    expect(lookFor('Praça A', true)).toEqual(lookFor('Praça A', true));
    expect(lookFor('Praça A', true).gradient).toHaveLength(3);
  });
});
