import { weatherResponseSchema } from '@brinca/shared';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import type { Db } from '../src/db/client';
import { fetchForecast } from '../src/weather';

const daily = {
  time: ['2027-01-02', '2027-01-03', '2027-01-04'],
  weather_code: [61, 0, null],
  temperature_2m_min: [19.7, 20.2, 21],
  temperature_2m_max: [26.3, 30.9, 30],
  precipitation_probability_max: [82, null, 10],
};
const source = (body: unknown, status = 200) => vi.fn(async () => Response.json(body, { status }));

describe('previsão do tempo', () => {
  it('converte a resposta e descarta dias incompletos', async () => {
    expect(await fetchForecast(source({ daily }))).toEqual([
      { date: '2027-01-02', code: 61, min: 20, max: 26, rainChance: 82 },
      { date: '2027-01-03', code: 0, min: 20, max: 31, rainChance: null },
    ]);
  });

  it('falha quando a fonte falha ou muda de formato', async () => {
    await expect(fetchForecast(source({}, 500))).rejects.toThrow('500');
    await expect(fetchForecast(source({ daily: {} }))).rejects.toThrow();
  });

  it('a rota responde no contrato, com cache, e não guarda falhas', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const db = {} as Db;
    const ok = await createApp(db, { forecast: () => fetchForecast(source({ daily })) }).request('/weather');
    expect(weatherResponseSchema.parse(await ok.json()).days).toHaveLength(2);
    expect(ok.headers.get('Cache-Control')).toContain('s-maxage=1800');
    const failed = await createApp(db, { forecast: () => Promise.reject(new Error('fora do ar')) }).request('/weather');
    expect([failed.status, failed.headers.get('Cache-Control')]).toEqual([503, 'no-store']);
  });
});
