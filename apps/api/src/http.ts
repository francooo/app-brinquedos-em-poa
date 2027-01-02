import type { Context } from 'hono';
import type { z } from 'zod';

/** Lê e valida o corpo; a mensagem de erro já serve para mostrar na tela. */
export async function readBody<T extends z.ZodType>(c: Context, schema: T) {
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (parsed.success) return { ok: true as const, data: parsed.data as z.output<T> };
  const issue = parsed.error.issues[0];
  const message = issue && issue.code !== 'invalid_type' ? issue.message : 'Dados inválidos.';
  return { ok: false as const, response: c.json({ error: 'invalid', message }, 400) };
}
