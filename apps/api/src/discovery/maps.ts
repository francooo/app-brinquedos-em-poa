import { isInPortoAlegre } from '@brinca/shared';
import { z } from 'zod';
import { type FoundPlace, UNKNOWN_FEATURES } from './place';

export type SearchMaps = () => Promise<FoundPlace[]>;

/** Cada busca custa 10 créditos do Firecrawl: 60 por semana. */
const QUERIES = [
  'parque infantil indoor em Porto Alegre',
  'parque de diversões em Porto Alegre',
  'centro de diversões infantil em Porto Alegre',
  'espaço de brincar para bebês e crianças em Porto Alegre',
  'jogos eletrônicos e brinquedos shopping Porto Alegre',
  'praça com playground infantil em Porto Alegre',
];

const INDOOR = ['playground interno', 'área de recreação', 'centro de diversões infantil', 'clube de crianças', 'brinquedoteca'];
const PAID = [...INDOOR, 'parque de diversão'];
/** Lugares onde não dá para simplesmente chegar e brincar: festas fechadas, lojas, escolas e serviços. */
const UNSUITABLE = /buffet|loja|livraria|aluguel|locação|escola|educacional|jardim de infância|médico|restaurante|hotel|acampamento/i;
/** Poucas avaliações costumam indicar cadastro errado, de teste ou abandonado. */
const MIN_REVIEWS = 5;

const placeSchema = z.object({
  name: z.string().trim().min(3),
  address: z.string().nullable(),
  latitude: z.number(),
  longitude: z.number(),
  categories: z.array(z.string()),
  business_status: z.string().nullable(),
  review_count: z.number().nullable(),
  maps_url: z.url({ protocol: /^https$/ }),
  opening_hours: z.array(z.object({ date: z.string(), hours: z.array(z.string()) })).nullable(),
});
const responseSchema = z.object({
  data: z.object({ alexandria: z.array(z.object({ data: z.object({ results: z.array(z.unknown()) }).nullish() })).min(1) }),
});

const DAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const HOLIDAYS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-24', '12-25', '12-31'];

/** Resume a semana em "Seg–qui 10h–22h · Dom 11h–21h". Feriados aparecem como dia a confirmar: o horário deles não é o habitual. */
export function formatHours(week: readonly { date: string; hours: string[] }[]): string | null {
  const byDay = new Map(
    week
      .filter(({ date, hours }) => !HOLIDAYS.includes(date.slice(5)) && hours.length > 0)
      .map(({ date, hours }) => [
        new Date(`${date}T12:00:00Z`).getUTCDay(),
        hours.map((h) => h.toLowerCase().replace('atendimento ', '').replace(/\b0?(\d{1,2}):(\d{2})/g, (_, hour, min) => `${hour}h${min === '00' ? '' : min}`)).join(' e '),
      ]),
  );
  if (byDay.size === 0) return null;
  const groups: { from: number; to: number; text: string }[] = [];
  for (const day of [1, 2, 3, 4, 5, 6, 0]) {
    const text = byDay.get(day) ?? 'a confirmar';
    const last = groups.at(-1);
    if (last && last.text === text && (last.to + 1) % 7 === day) last.to = day;
    else groups.push({ from: day, to: day, text });
  }
  const label = ({ from, to }: { from: number; to: number }) => (from === to ? DAYS[from]! : `${DAYS[from]}–${DAYS[to]}`);
  return groups.map((g) => `${label(g).replace(/^./, (c) => c.toUpperCase())} ${g.text}`).join(' · ');
}

/** O nome do cadastro às vezes traz propaganda depois de uma barra. */
const cleanName = (name: string) => name.split(' | ')[0]!.replace(/[\s,;-]+$/, '').slice(0, 120);

function toFoundPlace(raw: unknown): FoundPlace[] {
  const parsed = placeSchema.safeParse(raw);
  if (!parsed.success) return [];
  const p = parsed.data;
  const categories = p.categories.map((c) => c.toLowerCase());
  const has = (list: readonly string[]) => categories.some((c) => list.includes(c));
  const paid = has(PAID);
  const publicSquare = has(['playground']) && /^praça /i.test(p.name);
  const point = { lat: p.latitude, lng: p.longitude };
  if (!(paid || publicSquare) || !p.address || !isInPortoAlegre(point)) return [];
  if (categories.some((c) => UNSUITABLE.test(c)) || (p.review_count ?? 0) < MIN_REVIEWS) return [];

  const indoor = paid && has(INDOOR);
  const address = p.address.replace(/,? Porto Alegre - RS.*$/, '');
  return [
    {
      name: cleanName(p.name),
      type: paid ? 'paid' : 'free',
      ...point,
      address: address.slice(0, 200),
      neighborhood: address.includes(' - ') ? address.split(' - ').at(-1)!.trim() : null,
      hours: p.opening_hours && formatHours(p.opening_hours),
      outdoor: paid ? (indoor ? false : null) : true,
      features: { ...UNKNOWN_FEATURES, covered: indoor || null },
      closed: p.business_status === 'permanently_closed',
      url: p.maps_url,
      evidence: `Categorias: ${p.categories.join(', ')}`.slice(0, 300),
    },
  ];
}

export function parseMapsResponse(body: unknown): FoundPlace[] {
  return responseSchema.parse(body).data.alexandria.flatMap((r) => (r.data?.results ?? []).flatMap(toFoundPlace));
}

export function createMapsSearch(apiKey: string, fetcher: typeof fetch = fetch): SearchMaps {
  const search = async (query: string) => {
    const response = await fetcher('https://api.firecrawl.dev/v2/scrape', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({
        alexandria: {
          provider: 'firecrawl-maps',
          capability: 'businesses/search',
          options: { query, country: 'br', language: 'pt-BR', locality: 'Porto Alegre' },
        },
      }),
    });
    if (!response.ok) throw new Error(`Firecrawl respondeu ${response.status}`);
    return parseMapsResponse(await response.json());
  };
  return async () => {
    const settled = await Promise.allSettled(QUERIES.map(search));
    const failures = settled.filter((r) => r.status === 'rejected');
    for (const { reason } of failures) console.error('busca no mapa falhou:', reason);
    if (failures.length === settled.length) throw new Error('Todas as buscas no mapa falharam');
    const unique = new Map(settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])).map((p) => [p.url, p]));
    return [...unique.values()];
  };
}
