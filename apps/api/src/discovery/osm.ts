import { type Coordinates, isInPortoAlegre } from '@brinca/shared';
import { z } from 'zod';
import { type FoundPlace, slugify, UNKNOWN_FEATURES } from './place';

/** Parques e praças públicas com parquinho, e os bairros, segundo o OpenStreetMap (ODbL). */
export interface CityMapData {
  places: FoundPlace[];
  neighborhoodAt: (point: Coordinates) => string | null;
}

const USER_AGENT = 'BrincaPOA/1.0 (guia infantil de Porto Alegre)';
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const QUERY = `[out:json][timeout:60];
area["name"="Porto Alegre"]["admin_level"="8"]["boundary"="administrative"]->.a;
(nwr["leisure"="playground"](area.a);nwr["playground"](area.a););out center;
(wr["leisure"~"^(park|garden)$"]["name"](area.a);way["place"="square"]["name"](area.a););out geom;
rel["boundary"="administrative"]["admin_level"="10"](area.a);out geom;`;

const vertex = z.object({ lat: z.number(), lon: z.number() });
// O contorno pode vir com pontos nulos, quando saem da área consultada.
const line = z.array(vertex.nullable());
const elementSchema = z.object({
  type: z.enum(['node', 'way', 'relation']),
  id: z.number(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  center: vertex.optional(),
  geometry: line.optional(),
  members: z.array(z.object({ role: z.string(), geometry: line.optional() })).optional(),
  tags: z.record(z.string(), z.string()).default({}),
});
type Element = z.infer<typeof elementSchema>;
// `remark` aparece quando a consulta foi interrompida: a resposta viria pela metade.
const responseSchema = z.object({ elements: z.array(elementSchema).min(1), remark: z.undefined().optional() });

const isPlayground = ({ tags }: Element) => tags.leisure === 'playground' || tags.playground !== undefined;
const isRestricted = ({ tags }: Element) => ['private', 'no', 'customers'].includes(tags.access ?? '');

function outline(element: Element): z.infer<typeof line>[] {
  if (element.geometry) return [element.geometry];
  return (element.members ?? []).flatMap((m) => (m.geometry ? [m.geometry] : []));
}

/** Conta cruzamentos com o contorno; vazios internos se anulam sozinhos. */
function contains(element: Element, { lat, lng }: Coordinates): boolean {
  let inside = false;
  for (const points of outline(element)) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]];
      if (!a || !b || a.lat > lat === b.lat > lat) continue;
      if (lng < ((b.lon - a.lon) * (lat - a.lat)) / (b.lat - a.lat) + a.lon) inside = !inside;
    }
  }
  return inside;
}

function extent(element: Element): number {
  const points = outline(element).flat().filter((p) => p !== null);
  const range = (values: number[]) => values.reduce((m, v) => Math.max(m, v), -Infinity) - values.reduce((m, v) => Math.min(m, v), Infinity);
  return range(points.map((p) => p.lat)) * range(points.map((p) => p.lon));
}

function position(element: Element): Coordinates | null {
  const point = element.center ?? element;
  return point.lat === undefined || point.lon === undefined ? null : { lat: point.lat, lng: point.lon };
}

/** "Parque Marinha" não acrescenta nada a "Parque Marinha do Brasil". */
function sharesWord(name: string, nickname: string): boolean {
  const words = (text: string) => slugify(text).split('-').filter((w) => w.length > 3 && !['praca', 'parque', 'largo'].includes(w));
  return words(nickname).some((w) => words(name).includes(w));
}

export function parseCityMap(body: unknown): CityMapData {
  const { elements } = responseSchema.parse(body);
  const hoods = elements.filter((e) => e.tags.boundary === 'administrative');
  const parks = elements.filter((e) => e.tags.name && e.tags.boundary !== 'administrative' && !isPlayground(e) && !isRestricted(e));
  const neighborhoodAt = (point: Coordinates) => hoods.find((h) => contains(h, point))?.tags.name ?? null;

  const found = new Map<Element, { point: Coordinates; playgrounds: Element[] }>();
  for (const playground of elements) {
    if (!isPlayground(playground) || isRestricted(playground) || playground.tags.indoor === 'yes') continue;
    const point = position(playground);
    if (!point || !isInPortoAlegre(point)) continue;
    // O menor contorno é o mais específico: uma praça dentro de um parque maior.
    const [park] = parks.filter((p) => contains(p, point)).sort((a, b) => extent(a) - extent(b));
    const host = park ?? (/^(praça|largo) /i.test(playground.tags.name ?? '') ? playground : null);
    if (!host) continue;
    const entry = found.get(host);
    if (entry) entry.playgrounds.push(playground);
    else found.set(host, { point, playgrounds: [playground] });
  }

  const places = [...found].map(([host, { point, playgrounds }]): FoundPlace => {
    const { name, loc_name: nickname } = host.tags;
    return {
      name: nickname && !sharesWord(name!, nickname) ? `${name} (${nickname})` : name!,
      type: 'free',
      // O ponto é o do parquinho, e não o meio do parque: é aonde a família quer chegar.
      ...point,
      address: null,
      neighborhood: neighborhoodAt(point),
      hours: null,
      outdoor: true,
      features: {
        ...UNKNOWN_FEATURES,
        fenced: playgrounds.some((p) => p.tags.barrier === 'fence') || null,
        accessible: playgrounds.some((p) => p.tags.wheelchair === 'yes') || null,
      },
      closed: false,
      url: `https://www.openstreetmap.org/${host.type}/${host.id}`,
      evidence: `Parquinho mapeado: ${playgrounds.map((p) => `${p.type}/${p.id}`).join(', ')}`.slice(0, 300),
    };
  });
  return { places, neighborhoodAt };
}

export async function fetchCityMap(fetcher: typeof fetch = fetch): Promise<CityMapData> {
  let failure: unknown;
  for (const server of SERVERS) {
    try {
      const response = await fetcher(server, {
        method: 'POST',
        headers: { 'User-Agent': USER_AGENT },
        body: new URLSearchParams({ data: QUERY }),
        signal: AbortSignal.timeout(50_000),
      });
      if (!response.ok) throw new Error(`OpenStreetMap respondeu ${response.status}`);
      return parseCityMap(await response.json());
    } catch (error) {
      failure = error;
    }
  }
  throw failure;
}

export type FindStreet = (point: Coordinates) => Promise<string | null>;

// O serviço público de endereços aceita no máximo uma consulta por segundo.
export function createStreetFinder(fetcher: typeof fetch = fetch, intervalMs = 1_100): FindStreet {
  const schema = z.object({ address: z.object({ road: z.string().optional() }).optional() });
  let last = 0;
  return async ({ lat, lng }) => {
    const wait = last + intervalMs - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    last = Date.now();
    try {
      const params = new URLSearchParams({ lat: String(lat), lon: String(lng), format: 'jsonv2', zoom: '17', 'accept-language': 'pt-BR' });
      const response = await fetcher(`https://nominatim.openstreetmap.org/reverse?${params}`, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(10_000),
      });
      return response.ok ? (schema.parse(await response.json()).address?.road ?? null) : null;
    } catch (error) {
      console.warn('rua não encontrada:', error instanceof Error ? error.message : error);
      return null;
    }
  };
}

export interface FoundAddress extends Coordinates {
  neighborhood: string;
}
/** `null`: não existe em Porto Alegre. `unavailable`: o serviço não respondeu. */
export type FindAddress = (address: string) => Promise<FoundAddress | null | 'unavailable'>;

// Um resultado que é só a cidade ou o bairro não confirma o endereço.
const TOO_BROAD = ['city', 'municipality', 'state', 'country', 'region', 'suburb', 'neighbourhood', 'city_district', 'postcode', 'cape', 'bay'];

export function createAddressFinder(fetcher: typeof fetch = fetch): FindAddress {
  const schema = z.array(
    z.object({
      lat: z.coerce.number(),
      lon: z.coerce.number(),
      addresstype: z.string().default(''),
      address: z.object({ suburb: z.string().optional(), city: z.string().optional() }).default({}),
    }),
  );
  return async (address) => {
    try {
      const params = new URLSearchParams({ q: `${address}, Porto Alegre, RS, Brasil`, format: 'jsonv2', limit: '3', addressdetails: '1', 'accept-language': 'pt-BR' });
      const response = await fetcher(`https://nominatim.openstreetmap.org/search?${params}`, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`OpenStreetMap respondeu ${response.status}`);
      const hit = schema
        .parse(await response.json())
        .find((h) => !TOO_BROAD.includes(h.addresstype) && (h.address.city ?? 'Porto Alegre') === 'Porto Alegre' && isInPortoAlegre({ lat: h.lat, lng: h.lon }));
      return hit ? { lat: hit.lat, lng: hit.lon, neighborhood: hit.address.suburb ?? '' } : null;
    } catch (error) {
      console.error('endereço não conferido:', error);
      return 'unavailable';
    }
  };
}
