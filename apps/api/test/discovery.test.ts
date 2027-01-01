import { describe, expect, it, vi } from 'vitest';
import { candidateSchema, isSamePlace, lookFor, slugify } from '../src/discovery/candidate';
import { createFirecrawlSearch, parseSearchResponse } from '../src/discovery/firecrawl';
import { createGeocoder } from '../src/discovery/geocode';
import { queriesFor } from '../src/discovery/run';

describe('leitura da busca', () => {
  it('aproveita os itens válidos e descarta o resto', () => {
    const pages = parseSearchResponse({
      success: true,
      data: {
        web: [
          { url: 'https://a.test', json: { places: [{ name: 'Praça Teste', type: 'free', ageMin: -3 }, { name: 'x' }, null] } },
          { url: 'https://b.test' },
          { url: 'https://c.test', json: 'formato inesperado' },
        ],
      },
    });
    expect(pages.map((p) => p.candidates.length)).toEqual([1, 0, 0]);
    expect(pages[0]!.candidates[0]).toMatchObject({ name: 'Praça Teste', ageMin: null, bathroom: null, address: null });
  });

  it('recusa fonte que não seja http', () => {
    expect(() => parseSearchResponse({ success: true, data: { web: [{ url: 'javascript:alert(1)' }] } })).toThrow();
  });

  it('falha com clareza quando a busca responde erro', async () => {
    const search = createFirecrawlSearch('chave', vi.fn(async () => new Response('{}', { status: 402 })));
    await expect(search('q')).rejects.toThrow('402');
  });
});

describe('identidade do lugar', () => {
  const at = (name: string, address: string | null = null) => ({ name, address });

  it('reconhece variações do mesmo nome', () => {
    expect(isSamePlace(at('Praça da Matriz'), at('praca MATRIZ'))).toBe(true);
    expect(isSamePlace(at('Praça da Matriz'), at('Praça da Encol'))).toBe(false);
  });

  it('não junta lojas diferentes do mesmo endereço', () => {
    expect(isSamePlace(at('Jump Park', 'Av. X, 100'), at('Café Brincar', 'Av. X, 100'))).toBe(false);
    expect(isSamePlace(at('Jump Park', 'Av. X, 100'), at('Jump Park POA', 'Av. X, 100'))).toBe(true);
  });

  it('gera slug e visual estáveis', () => {
    expect(slugify('Parque Farroupilha (Redenção)')).toBe('parque-farroupilha-redencao');
    expect(lookFor('Praça A', true)).toEqual(lookFor('Praça A', true));
    expect(lookFor('Praça A', true).gradient).toHaveLength(3);
  });

  it('corta textos longos', () => {
    expect(candidateSchema.parse({ name: 'Praça', type: 'free', summary: 'a'.repeat(999) }).summary).toHaveLength(280);
  });
});

describe('localização', () => {
  const reply = (lat: string, lon: string) => vi.fn(async () => new Response(JSON.stringify([{ lat, lon }])));

  it('aceita só pontos em Porto Alegre', async () => {
    expect(await createGeocoder(reply('-30.03', '-51.2'), 0)({ name: 'A', address: 'Rua B' })).toEqual({ lat: -30.03, lng: -51.2 });
    expect(await createGeocoder(reply('-29.1', '-51.2'), 0)({ name: 'A', address: 'Rua B' })).toBeNull();
  });

  it('não interrompe a coleta quando o serviço cai', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const broken = vi.fn(async () => Promise.reject(new Error('fora do ar')));
    expect(await createGeocoder(broken, 0)({ name: 'A', address: null })).toBeNull();
  });
});

it('varia as buscas a cada semana, cobrindo as quatro regiões', () => {
  const a = queriesFor(new Date('2027-01-04'));
  expect(a).toHaveLength(4);
  expect(queriesFor(new Date('2027-01-11'))).not.toEqual(a);
});
