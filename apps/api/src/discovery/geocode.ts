import { type Coordinates, isInPortoAlegre } from '@brinca/shared';
import { z } from 'zod';

export type Geocode = (place: { name: string; address: string | null }) => Promise<Coordinates | null>;

const resultSchema = z.array(z.object({ lat: z.coerce.number(), lon: z.coerce.number() }));
// O serviço público do OpenStreetMap aceita no máximo uma consulta por segundo.
const INTERVAL_MS = 1_100;

export function createGeocoder(fetcher: typeof fetch = fetch, intervalMs = INTERVAL_MS): Geocode {
  let last = 0;

  async function lookup(query: string): Promise<Coordinates | null> {
    const wait = last + intervalMs - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    last = Date.now();
    const params = new URLSearchParams({ q: `${query}, Porto Alegre, RS, Brasil`, format: 'jsonv2', limit: '1' });
    const response = await fetcher(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: { 'User-Agent': 'BrincaPOA/1.0 (guia infantil de Porto Alegre)' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const [hit] = resultSchema.parse(await response.json());
    if (!hit) return null;
    const point = { lat: hit.lat, lng: hit.lon };
    return isInPortoAlegre(point) ? point : null;
  }

  return async ({ name, address }) => {
    try {
      return (address ? await lookup(address) : null) ?? (await lookup(name));
    } catch (error) {
      // Sem coordenada o lugar continua na fila, e o curador posiciona o pin.
      console.warn('localização não encontrada:', error instanceof Error ? error.message : error);
      return null;
    }
  };
}
