import { healthResponseSchema, placesResponseSchema } from '@brinca/shared';

const TIMEOUT_MS = 12_000;

interface Parser<T> {
  parse(data: unknown): T;
}

export function createApi(baseUrl: string, fetcher: typeof fetch = fetch) {
  async function get<T>(path: string, schema: Parser<T>): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetcher(`${baseUrl.replace(/\/+$/, '')}${path}`, { signal: controller.signal });
      if (!response.ok) throw new Error(`Resposta ${response.status} em ${path}`);
      return schema.parse(await response.json());
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    health: () => get('/health', healthResponseSchema),
    places: async () => (await get('/places', placesResponseSchema)).places,
  };
}
