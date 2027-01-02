// Nomes próprios: o Hermes nem sempre traz os textos em português.
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const;

/** "2027-01-02" vira "Sáb" e "Sábado, 02/01", sem mudar de dia por causa do fuso. */
export function formatDay(date: string): { short: string; long: string } {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()]!;
  return { short: weekday.slice(0, 3), long: `${weekday}, ${date.slice(8)}/${date.slice(5, 7)}` };
}

/** Sexta às 18h; se já passou, sábado às 8h; depois disso não há o que lembrar. */
export function reminderTime(saturday: string, now: Date): Date | null {
  const [year, month, day] = saturday.split('-').map(Number) as [number, number, number];
  return [new Date(year, month - 1, day - 1, 18), new Date(year, month - 1, day, 8)].find((time) => time > now) ?? null;
}

/** "sexta, às 18h" */
export const formatMoment = (date: Date): string => `${WEEKDAYS[date.getDay()]!.toLowerCase()}, às ${date.getHours()}h`;
