import { z } from 'zod';

export const ZONES = ['centro', 'norte', 'sul', 'leste'] as const;
export const PLACE_TYPES = ['free', 'paid'] as const;
export const FEATURE_KEYS = ['bathroom', 'fenced', 'shade', 'accessible', 'parking', 'covered'] as const;

/** `null` significa "não informado" e nunca deve ser exibido como "não tem". */
const feature = z.boolean().nullable();

export const featuresSchema = z.object({
  bathroom: feature,
  fenced: feature,
  shade: feature,
  accessible: feature,
  parking: feature,
  covered: feature,
});

export const placeSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string().min(1),
  emoji: z.string(),
  gradient: z.array(z.string()).min(2),
  type: z.enum(PLACE_TYPES),
  priceLabel: z.string().nullable(),
  ageMin: z.number().int().min(0).nullable(),
  ageMax: z.number().int().min(0).nullable(),
  zone: z.enum(ZONES),
  neighborhood: z.string(),
  address: z.string(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  /** Posição do pin no mapa ilustrado, em % da largura e da altura. */
  mapX: z.number().min(0).max(100).nullable(),
  mapY: z.number().min(0).max(100).nullable(),
  hours: z.string().nullable(),
  description: z.string(),
  outdoor: z.boolean().nullable(),
  features: featuresSchema,
  /** Calculada só com avaliações feitas no app; `null` quando ainda não há nenhuma. */
  rating: z.number().min(1).max(5).nullable(),
  reviewCount: z.number().int().min(0),
  publishedAt: z.string().nullable(),
  /** Sugerido por uma família, e não coletado: pode ser denunciado. */
  community: z.boolean().optional(),
});

export const placesResponseSchema = z.object({ places: z.array(placeSchema) });
export const healthResponseSchema = z.object({ status: z.enum(['ok', 'degraded']), database: z.boolean() });

export type Zone = (typeof ZONES)[number];
export type PlaceType = (typeof PLACE_TYPES)[number];
export type FeatureKey = (typeof FEATURE_KEYS)[number];
export type Place = z.infer<typeof placeSchema>;
/** Lugar com a distância calculada no aparelho, quando há localização. */
export type PlaceWithDistance = Place & { distanceKm?: number | null };
export type HealthResponse = z.infer<typeof healthResponseSchema>;
