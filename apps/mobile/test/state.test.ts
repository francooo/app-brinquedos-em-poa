import { describe, expect, it, vi } from 'vitest';
import { formatDay, formatMoment, reminderTime } from '../src/lib/dates';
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

it('lembra na sexta; se já passou, no sábado cedo; depois, não lembra', () => {
  const at = (day: number, hour: number) => new Date(2027, 0, day, hour);
  expect(reminderTime('2027-01-09', at(6, 10))).toEqual(at(8, 18));
  expect(reminderTime('2027-01-09', at(8, 20))).toEqual(at(9, 8));
  expect(reminderTime('2027-01-09', at(9, 9))).toBeNull();
  // A véspera pode cair no mês e no ano anteriores.
  expect(reminderTime('2028-01-01', new Date(2027, 11, 30))).toEqual(new Date(2027, 11, 31, 18));
  expect(formatMoment(at(8, 18))).toBe('sexta, às 18h');
});

it('data escrita em português, sem mudar de dia pelo fuso', () => {
  expect(formatDay('2027-01-02')).toEqual({ short: 'Sáb', long: 'Sábado, 02/01' });
});
