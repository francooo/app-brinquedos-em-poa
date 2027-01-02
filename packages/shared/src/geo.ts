import type { Zone } from './place';

export interface Coordinates {
  lat: number;
  lng: number;
}

/** Limites aproximados do município: descarta endereços achados em outra cidade. */
const BOUNDS = { north: -29.93, south: -30.27, west: -51.3, east: -51.01 };

export function isInPortoAlegre({ lat, lng }: Coordinates): boolean {
  return lat <= BOUNDS.north && lat >= BOUNDS.south && lng >= BOUNDS.west && lng <= BOUNDS.east;
}

export function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}

export function zoneFromCoordinates({ lat, lng }: Coordinates): Zone {
  if (lat < -30.085) return 'sul';
  if (lat > -30.015) return 'norte';
  return lng > -51.185 ? 'leste' : 'centro';
}

type Stop = readonly [value: number, percent: number];
// O desenho não está em escala: o centro, com mais lugares, ganha mais espaço.
const X_STOPS: readonly Stop[] = [[-51.27, 20], [-51.235, 34], [-51.18, 66], [-51.08, 93]];
const Y_STOPS: readonly Stop[] = [[-29.95, 7], [-30.015, 27], [-30.065, 53], [-30.12, 67], [-30.25, 79]];

function interpolate(value: number, stops: readonly Stop[]): number {
  const ascending = stops[0]![0] < stops[1]![0];
  const before = (a: number, b: number) => (ascending ? a <= b : a >= b);
  if (before(value, stops[0]![0])) return stops[0]![1];
  for (let i = 1; i < stops.length; i++) {
    const [fromValue, fromPercent] = stops[i - 1]!;
    const [toValue, toPercent] = stops[i]!;
    if (before(value, toValue)) {
      return fromPercent + ((value - fromValue) / (toValue - fromValue)) * (toPercent - fromPercent);
    }
  }
  return stops.at(-1)![1];
}

/** Posição sugerida do pin no mapa ilustrado; o curador pode ajustar. */
export function mapPosition({ lat, lng }: Coordinates): { mapX: number; mapY: number } {
  const round = (n: number) => Math.round(n * 10) / 10;
  return { mapX: round(interpolate(lng, X_STOPS)), mapY: round(interpolate(lat, Y_STOPS)) };
}

/** As ruas alongam o caminho em relação à linha reta. */
const DETOUR = 1.3;
const WALK_UP_TO_KM = 1.5;
const WALK_KMH = 4.5;
const CAR_KMH = 25;
const PARKING_MIN = 3;
/** Mais longe que isso há estrada, e a conta da cidade não vale. */
const MAX_TRIP_KM = 40;

/** Tempo aproximado, sem trânsito nem rota real. `null` quando a conta não faria sentido. */
export function estimateTrip(straightKm: number): { mode: 'walk' | 'car'; minutes: number } | null {
  if (straightKm > MAX_TRIP_KM) return null;
  const km = straightKm * DETOUR;
  const walking = km <= WALK_UP_TO_KM;
  const minutes = walking ? (km / WALK_KMH) * 60 : PARKING_MIN + (km / CAR_KMH) * 60;
  return { mode: walking ? 'walk' : 'car', minutes: Math.max(1, Math.round(minutes)) };
}
