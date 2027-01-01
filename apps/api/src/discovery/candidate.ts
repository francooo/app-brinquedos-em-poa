import { normalize, PLACE_TYPES } from '@brinca/shared';
import { z } from 'zod';

const nullableText = (max: number) =>
  z
    .string()
    .nullish()
    .transform((v) => v?.trim().slice(0, max) || null);
const nullableFlag = z
  .boolean()
  .nullish()
  .transform((v) => v ?? null);
const nullableAge = z
  .number()
  .nullish()
  .transform((v) => (v == null || v < 0 || v > 99 ? null : Math.floor(v)));

/** O que a extração devolve é texto de terceiros: tudo é validado e cortado antes de ir ao banco. */
export const candidateSchema = z.object({
  name: z.string().trim().min(3).max(120),
  type: z.enum(PLACE_TYPES),
  priceLabel: nullableText(60),
  ageMin: nullableAge,
  ageMax: nullableAge,
  neighborhood: nullableText(80),
  address: nullableText(200),
  hours: nullableText(160),
  summary: nullableText(280),
  outdoor: nullableFlag,
  bathroom: nullableFlag,
  fenced: nullableFlag,
  shade: nullableFlag,
  accessible: nullableFlag,
  parking: nullableFlag,
  covered: nullableFlag,
  evidence: nullableText(300),
});

export type Candidate = z.infer<typeof candidateSchema>;

const flag = (description: string) => ({ type: ['boolean', 'null'], description });
const text = (description: string) => ({ type: ['string', 'null'], description });

export const extractionSchema = {
  type: 'object',
  required: ['places'],
  properties: {
    places: {
      type: 'array',
      maxItems: 12,
      items: {
        type: 'object',
        required: ['name', 'type'],
        properties: {
          name: { type: 'string', description: 'Nome oficial do lugar' },
          type: { type: 'string', enum: ['free', 'paid'], description: 'free se a entrada é gratuita' },
          priceLabel: text('Preço como informado, por exemplo "R$ 49"'),
          ageMin: { type: ['integer', 'null'] },
          ageMax: { type: ['integer', 'null'] },
          neighborhood: text('Bairro de Porto Alegre'),
          address: text('Rua e número'),
          hours: text('Horário de funcionamento'),
          summary: text('Resumo original de até 200 caracteres, com palavras próprias, sem copiar o texto da página'),
          outdoor: flag('Fica ao ar livre'),
          bathroom: flag('Tem banheiro ou fraldário'),
          fenced: flag('Área cercada'),
          shade: flag('Tem sombra'),
          accessible: flag('Brinquedos adaptados ou acessíveis'),
          parking: flag('Tem estacionamento'),
          covered: flag('Coberto, serve em dia de chuva'),
          evidence: text('Trecho curto da página que confirma o lugar'),
        },
      },
    },
  },
};

export const extractionPrompt =
  'Liste parques, praças com brinquedos e espaços infantis em funcionamento no município de Porto Alegre, RS, citados nesta página. ' +
  'Use null para tudo que a página não afirmar: nunca deduza. Ignore outras cidades, eventos temporários e lugares fechados.';

export function slugify(textValue: string): string {
  return normalize(textValue).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
}

const words = (value: string) => slugify(value).split('-').filter((w) => !['de', 'da', 'do', 'das', 'dos', 'e'].includes(w)).join(' ');

/** Mesmo nome, ou mesmo endereço com número, é o mesmo lugar. */
export function isSamePlace(a: { name: string; address: string | null }, b: { name: string; address: string | null }): boolean {
  if (words(a.name) === words(b.name)) return true;
  const sameAddress = a.address !== null && b.address !== null && words(a.address) === words(b.address);
  const [x, y] = [words(a.name), words(b.name)];
  // Dois espaços distintos podem dividir o endereço de um shopping: exige nome parecido.
  return sameAddress && /\d/.test(a.address ?? '') && (x.includes(y) || y.includes(x));
}

const OUTDOOR_LOOKS = [
  ['🌳', '#06D6A0', '#22C55E', '#00BBF9'],
  ['🛝', '#00BBF9', '#9B5DE5', '#F15BB5'],
  ['🌿', '#06D6A0', '#8AC926', '#00BBF9'],
  ['🌻', '#FFD166', '#FFB703', '#06D6A0'],
  ['🛴', '#4CC9F0', '#00BBF9', '#06D6A0'],
] as const;
const INDOOR_LOOKS = [
  ['🤸', '#FF8500', '#FF5A76', '#9B5DE5'],
  ['🎠', '#F15BB5', '#9B5DE5', '#00BBF9'],
  ['🎪', '#FF5A76', '#F15BB5', '#9B5DE5'],
] as const;

/** Visual estável: o mesmo nome recebe sempre o mesmo emoji e gradiente. */
export function lookFor(name: string, outdoor: boolean | null): { emoji: string; gradient: string[] } {
  const looks = outdoor === false ? INDOOR_LOOKS : OUTDOOR_LOOKS;
  const hash = [...slugify(name)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
  const [emoji, ...gradient] = looks[hash % looks.length]!;
  return { emoji, gradient };
}
