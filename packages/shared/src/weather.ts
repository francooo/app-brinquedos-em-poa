import { z } from 'zod';

export const weatherDaySchema = z.object({
  /** AAAA-MM-DD, no horário de Porto Alegre. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Código WMO do tempo predominante. */
  code: z.number().int(),
  min: z.number(),
  max: z.number(),
  rainChance: z.number().min(0).max(100).nullable(),
});
export const weatherResponseSchema = z.object({ days: z.array(weatherDaySchema) });
export type WeatherDay = z.infer<typeof weatherDaySchema>;

const RAIN_CHANCE = 50;
const DRIZZLE_CODE = 51;

/** Sem a chance informada, vale o tipo de tempo previsto. */
export function isRainy({ code, rainChance }: WeatherDay): boolean {
  return rainChance === null ? code >= DRIZZLE_CODE : rainChance >= RAIN_CHANCE;
}

export function describeWeather(code: number): { emoji: string; label: string } {
  if (code === 0) return { emoji: '☀️', label: 'Sol' };
  if (code <= 2) return { emoji: '🌤️', label: 'Sol com nuvens' };
  if (code === 3) return { emoji: '☁️', label: 'Nublado' };
  if (code < DRIZZLE_CODE) return { emoji: '🌫️', label: 'Neblina' };
  if (code < 60) return { emoji: '🌦️', label: 'Garoa' };
  if (code >= 95) return { emoji: '⛈️', label: 'Temporal' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { emoji: '🌨️', label: 'Neve' };
  return { emoji: '🌧️', label: 'Chuva' };
}

/** Data do calendário local, sem passar por UTC: à noite, `toISOString` já estaria no dia seguinte. */
export function isoDate(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Sábado e domingo do próximo fim de semana; no domingo, ainda é o atual. */
export function weekendOf(today: Date): { saturday: string; sunday: string } {
  const weekday = today.getDay();
  const untilSaturday = weekday === 0 ? -1 : 6 - weekday;
  const day = (offset: number) => isoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset));
  return { saturday: day(untilSaturday), sunday: day(untilSaturday + 1) };
}
