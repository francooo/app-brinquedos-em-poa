import type { WeatherDay } from '@brinca/shared';
import { z } from 'zod';

// Sempre o centro da cidade: a localização de quem usa o app não participa da consulta.
const URL =
  'https://api.open-meteo.com/v1/forecast?latitude=-30.0331&longitude=-51.23&forecast_days=7&timezone=America%2FSao_Paulo' +
  '&daily=weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max';

const responseSchema = z.object({
  daily: z.object({
    time: z.array(z.string()),
    weather_code: z.array(z.number().nullable()),
    temperature_2m_min: z.array(z.number().nullable()),
    temperature_2m_max: z.array(z.number().nullable()),
    precipitation_probability_max: z.array(z.number().nullable()),
  }),
});

export async function fetchForecast(fetcher: typeof fetch = fetch): Promise<WeatherDay[]> {
  const response = await fetcher(URL, { signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error(`Open-Meteo respondeu ${response.status}`);
  const { daily } = responseSchema.parse(await response.json());
  const days = daily.time.flatMap((date, i): WeatherDay[] => {
    const code = daily.weather_code[i] ?? null;
    const min = daily.temperature_2m_min[i] ?? null;
    const max = daily.temperature_2m_max[i] ?? null;
    if (code === null || min === null || max === null) return [];
    return [{ date, code, min: Math.round(min), max: Math.round(max), rainChance: daily.precipitation_probability_max[i] ?? null }];
  });
  if (days.length === 0) throw new Error('Open-Meteo respondeu sem previsão');
  return days;
}
