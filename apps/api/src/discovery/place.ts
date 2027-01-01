import { type Coordinates, distanceKm, normalize, type Place } from '@brinca/shared';

/** Lugar achado numa fonte externa, pronto para ser publicado. */
export interface FoundPlace extends Coordinates, Pick<Place, 'name' | 'type' | 'hours' | 'outdoor' | 'features'> {
  /** Nome curto da fonte e página do lugar nela: identificam o lugar nas próximas coletas. */
  url: string;
  evidence: string;
  /** `null` quando a fonte não traz: a rua é procurada pelas coordenadas. */
  address: string | null;
  neighborhood: string | null;
  closed: boolean;
}

export const UNKNOWN_FEATURES: Place['features'] = {
  bathroom: null,
  fenced: null,
  shade: null,
  accessible: null,
  parking: null,
  covered: null,
};

export function slugify(textValue: string): string {
  return normalize(textValue).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
}

const words = (value: string) => slugify(value).split('-').filter((w) => !['de', 'da', 'do', 'das', 'dos', 'e'].includes(w)).join(' ');
const withoutNickname = (name: string) => words(name.replace(/\(.*?\)/g, ''));

interface Located {
  name: string;
  lat: number | null;
  lng: number | null;
}

const SAME_NAME_KM = 1.5;

/** Mesmo nome e perto: a cidade tem mais de uma "Praça 1". Sem coordenadas, vale só o nome. */
export function isSamePlace(a: Located, b: Located): boolean {
  if (withoutNickname(a.name) !== withoutNickname(b.name)) return false;
  if (a.lat === null || a.lng === null || b.lat === null || b.lng === null) return true;
  return distanceKm({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }) <= SAME_NAME_KM;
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
  const looks = outdoor ? OUTDOOR_LOOKS : INDOOR_LOOKS;
  const hash = [...slugify(name)].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
  const [emoji, ...gradient] = looks[hash % looks.length]!;
  return { emoji, gradient };
}
