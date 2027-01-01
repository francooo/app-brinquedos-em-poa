import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createApi } from '../src/api/client';
import { colors } from '../src/theme/tokens';

const reply = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe('createApi', () => {
  it('monta a URL sem barra dupla e valida a resposta', async () => {
    const fetcher = reply({ places: [] });
    expect(await createApi('https://api.test/', fetcher).places()).toEqual([]);
    expect(fetcher).toHaveBeenCalledWith('https://api.test/places', expect.anything());
  });

  it('recusa resposta fora do contrato', async () => {
    await expect(createApi('https://api.test', reply({ places: [{ id: 1 }] })).places()).rejects.toThrow();
  });

  it('falha quando a API responde erro', async () => {
    await expect(createApi('https://api.test', reply({}, 503)).health()).rejects.toThrow('503');
  });
});

it('a paleta do app é igual à do kit', () => {
  const url = new URL('../../../docs/kit/02-design-system/design-tokens.json', import.meta.url);
  const kit = JSON.parse(readFileSync(url, 'utf8')).color as Record<string, { value: string }>;
  for (const [name, { value }] of Object.entries(kit)) {
    const key = { 'parkgreen-light': 'lime', 'card-border': 'cardBorder' }[name] ?? name;
    expect(colors[key as keyof typeof colors], name).toBe(value);
  }
});
