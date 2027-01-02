import { z } from 'zod';

/** Lado maior da foto enviada: nítida no celular e leve, porque ela fica no banco de dados. */
export const PHOTO_MAX_SIDE = 1280;
/** Base64 de cerca de 1 MB. */
const MAX_BASE64 = 1_400_000;

export const photoUploadSchema = z.object({ image: z.string().min(1).max(MAX_BASE64, 'A foto é grande demais.') });
export const photoSchema = z.object({ id: z.string(), createdAt: z.string(), mine: z.boolean() });
export const photosResponseSchema = z.object({ photos: z.array(photoSchema) });
export type Photo = z.output<typeof photoSchema>;
