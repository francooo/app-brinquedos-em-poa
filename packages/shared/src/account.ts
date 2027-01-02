import { z } from 'zod';
import { featuresSchema, PLACE_TYPES } from './place';

export const AGE_RANGES = ['0-2', '3-5', '6-9', '10+'] as const;
export const MAX_FAVORITES = 500;

/** Só faixas etárias: nome e nascimento das crianças nunca são pedidos (LGPD). */
export const profileSchema = z.object({
  ageRanges: z.array(z.enum(AGE_RANGES)).max(AGE_RANGES.length).transform((v) => AGE_RANGES.filter((r) => v.includes(r))),
  homeNeighborhood: z.string().trim().min(1).max(80).nullable(),
});

export const loginRequestSchema = z.object({ idToken: z.string().min(1).max(5_000) });
export const loginResponseSchema = z.object({ token: z.string().min(1), name: z.string() });
export const accountSchema = z.object({ name: z.string(), profile: profileSchema });

const placeIds = z.array(z.uuid()).max(MAX_FAVORITES);
/** Mudanças feitas no aparelho; a resposta traz a lista completa da conta. */
export const favoritesSyncSchema = z.object({ add: placeIds, remove: placeIds });
export const favoritesResponseSchema = z.object({ favorites: z.array(z.string()) });

export const reviewInputSchema = z.object({
  stars: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .transform((v) => v || null),
});
export const reviewSchema = z.object({
  id: z.string(),
  author: z.string(),
  stars: z.number().int().min(1).max(5),
  comment: z.string().nullable(),
  createdAt: z.string(),
  mine: z.boolean(),
});
export const reviewsResponseSchema = z.object({ reviews: z.array(reviewSchema) });

const age = z.number().int().min(0).max(99).nullable();
export const suggestionSchema = z
  .object({
    name: z.string().trim().min(3, 'Escreva o nome do lugar.').max(80),
    address: z.string().trim().min(5, 'Escreva a rua e o número, ou o nome da praça.').max(160),
    type: z.enum(PLACE_TYPES),
    outdoor: z.boolean().nullable(),
    ageMin: age,
    ageMax: age,
    description: z.string().trim().max(400),
    features: featuresSchema,
  })
  .refine((p) => p.ageMin === null || p.ageMax === null || p.ageMin <= p.ageMax, 'A idade mínima é maior que a máxima.');
export const suggestionResponseSchema = z.object({ id: z.string() });

export const reportSchema = z.object({ kind: z.enum(['review', 'place', 'photo']), id: z.uuid() });

export type AgeRange = (typeof AGE_RANGES)[number];
export type Profile = z.output<typeof profileSchema>;
export type Account = z.output<typeof accountSchema>;
export type Review = z.output<typeof reviewSchema>;
export type ReviewInput = z.output<typeof reviewInputSchema>;
export type Suggestion = z.output<typeof suggestionSchema>;
export type Report = z.output<typeof reportSchema>;
