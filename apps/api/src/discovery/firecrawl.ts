import { z } from 'zod';
import { type Candidate, candidateSchema, extractionPrompt, extractionSchema } from './candidate';

export interface DiscoveredPage {
  url: string;
  candidates: Candidate[];
}
export type SearchPages = (query: string) => Promise<DiscoveredPage[]>;

/** Teto de páginas por busca: cada página lida consome créditos. */
const PAGES_PER_QUERY = 3;
// Redes sociais exigem login e misturam dados pessoais: ficam de fora.
const EXCLUDED = ['instagram.com', 'facebook.com', 'tiktok.com', 'youtube.com', 'x.com', 'tripadvisor.com.br', 'tripadvisor.com'];

const responseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    web: z
      .array(z.object({ url: z.url({ protocol: /^https?$/ }), json: z.object({ places: z.array(z.unknown()) }).nullish().catch(null) }))
      .default([]),
  }),
});

export function parseSearchResponse(body: unknown): DiscoveredPage[] {
  return responseSchema.parse(body).data.web.map(({ url, json }) => ({
    url,
    // Um item inválido não derruba os demais da mesma página.
    candidates: (json?.places ?? []).flatMap((item) => {
      const parsed = candidateSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    }),
  }));
}

export function createFirecrawlSearch(apiKey: string, fetcher: typeof fetch = fetch): SearchPages {
  return async (query) => {
    const response = await fetcher('https://api.firecrawl.dev/v2/search', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(100_000),
      body: JSON.stringify({
        query,
        limit: PAGES_PER_QUERY,
        lane: 'instant',
        sources: [{ type: 'web' }],
        domainTools: false,
        country: 'BR',
        location: 'Porto Alegre, Rio Grande do Sul, Brazil',
        excludeDomains: EXCLUDED,
        scrapeOptions: {
          onlyMainContent: true,
          formats: [{ type: 'json', prompt: extractionPrompt, schema: extractionSchema }],
        },
      }),
    });
    if (!response.ok) throw new Error(`Busca respondeu ${response.status}`);
    return parseSearchResponse(await response.json());
  };
}
