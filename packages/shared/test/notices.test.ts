import { describe, expect, it } from 'vitest';
import { buildNotices, type Place } from '../src';
import kit from './fixtures/kit-places.json';

const [base] = kit as Place[];
const place = (id: string, publishedAt: string | null, neighborhood = 'Centro Histórico'): Place => ({ ...base!, id, publishedAt, neighborhood });
const day = (date: string, rainChance: number) => ({ date, code: 61, min: 18, max: 25, rainChance });
// Quarta-feira, 6 de janeiro de 2027.
const wednesday = new Date(2027, 0, 6, 10);
const empty = { places: [], days: [], homeNeighborhood: null, planSaturday: null, since: 0, now: wednesday };
const ids = (over: Partial<Parameters<typeof buildNotices>[0]>) => buildNotices({ ...empty, ...over }).map((n) => n.id);

describe('avisos', () => {
  it('avisa de chuva hoje, amanhã e no fim de semana, e só quando ela é provável', () => {
    const days = [day('2027-01-05', 90), day('2027-01-06', 80), day('2027-01-07', 20), day('2027-01-08', 90), day('2027-01-09', 60), day('2027-01-10', 50)];
    expect(buildNotices({ ...empty, days }).map((n) => n.kind === 'rain' && n.when)).toEqual(['Hoje', 'Sábado', 'Domingo']);
    // No sábado, "Hoje" vale mais que o nome do dia.
    expect(buildNotices({ ...empty, days, now: new Date(2027, 0, 9) }).map((n) => n.kind === 'rain' && n.when)).toEqual(['Hoje', 'Amanhã']);
  });

  it('lembra do roteiro só perto do fim de semana em que ele vale', () => {
    const friday = new Date(2027, 0, 8);
    expect(ids({ planSaturday: '2027-01-09' })).toEqual([]);
    expect(ids({ planSaturday: '2027-01-09', now: friday })).toEqual(['roteiro-2027-01-09']);
    expect(ids({ planSaturday: '2027-01-02', now: friday })).toEqual([]);
  });

  it('mostra lugares que chegaram depois da primeira visita, do mais novo para o mais antigo', () => {
    const places = [place('velho', '2026-11-01T12:00:00Z'), place('antes', '2027-01-01T12:00:00Z'), place('a', '2027-01-04T12:00:00Z'), place('b', '2027-01-05T12:00:00Z'), place('sem', null)];
    expect(ids({ places, since: Date.parse('2027-01-02T00:00:00Z') })).toEqual(['lugar-b', 'lugar-a']);
    expect(ids({ places })).toEqual(['lugar-b', 'lugar-a', 'lugar-antes']);
  });

  it('com bairro no perfil, mostra só os de lá, sem depender de acento', () => {
    const places = [place('a', '2027-01-04T12:00:00Z', 'Petrópolis'), place('b', '2027-01-04T12:00:00Z')];
    expect(ids({ places, homeNeighborhood: 'petropolis' })).toEqual(['lugar-a']);
  });
});
