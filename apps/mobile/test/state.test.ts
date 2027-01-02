import { describe, expect, it, vi } from 'vitest';
import { formatDay } from '../src/lib/dates';
import { directionsUrl, shareMessage } from '../src/lib/links';
import { createPersistedStore } from '../src/state/persisted';
import { parsePlan } from '../src/state/plan';

const strings = (raw: unknown) => {
  if (!Array.isArray(raw)) throw new Error('inválido');
  return raw as string[];
};

function setup(saved: string | null) {
  const storage = { getItem: vi.fn(async () => saved), setItem: vi.fn(async () => undefined) };
  return { storage, store: createPersistedStore<string[]>(storage, 'k', [], strings) };
}

describe('dados salvos no aparelho', () => {
  it('lê, atualiza e grava', async () => {
    const { storage, store } = setup('["a"]');
    await store.load();
    expect(store.get()).toEqual(['a']);
    store.set((v) => [...v, 'b']);
    expect(storage.setItem).toHaveBeenLastCalledWith('k', '["a","b"]');
  });

  it('preserva um toque feito antes de terminar a leitura', async () => {
    const { storage, store } = setup('["a"]');
    const loading = store.load();
    store.set((v) => ['novo', ...v]);
    expect(storage.setItem).not.toHaveBeenCalled();
    await loading;
    expect(store.get()).toEqual(['novo', 'a']);
  });

  it('recomeça quando o dado está corrompido', async () => {
    for (const bad of ['{', '{"x":1}']) {
      const { store } = setup(bad);
      await store.load();
      expect(store.get()).toEqual([]);
      expect(store.isReady()).toBe(true);
    }
  });
});

describe('links', () => {
  const place = { name: 'Praça & Cia', address: 'Rua A, 1', type: 'paid' as const, priceLabel: 'R$ 10', lat: null, lng: null };

  it('usa coordenadas quando existem e endereço quando não', () => {
    expect(directionsUrl({ ...place, lat: -30.1, lng: -51.2 })).toContain('destination=-30.1%2C-51.2');
    expect(directionsUrl(place)).toContain('Pra%C3%A7a%20%26%20Cia');
  });

  it('monta a mensagem de convite', () => {
    expect(shareMessage(place)).toContain('Pago · R$ 10.');
    expect(shareMessage({ ...place, type: 'free', priceLabel: null })).toContain('É gratuito!');
  });
});

describe('roteiro salvo', () => {
  it('guarda só horários conhecidos e recusa formato inválido', () => {
    expect(parsePlan({ saturday: '2027-01-02', places: { saturdayMorning: 'a', outro: 'b', sundayMorning: 3 } })).toEqual({
      saturday: '2027-01-02',
      places: { saturdayMorning: 'a' },
    });
    for (const raw of [null, [], 'x', { saturday: 1, places: {} }, { saturday: '2027-01-02' }]) expect(parsePlan(raw)).toBeNull();
  });
});

it('data escrita em português, sem mudar de dia pelo fuso', () => {
  expect(formatDay('2027-01-02')).toEqual({ short: 'Sáb', long: 'Sábado, 02/01' });
});
