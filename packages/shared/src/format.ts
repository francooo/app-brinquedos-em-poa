import { estimateTrip } from './geo';
import type { Place } from './place';

const NEW_FOR_DAYS = 14;

export function formatAge({ ageMin, ageMax }: Pick<Place, 'ageMin' | 'ageMax'>): string | null {
  if (ageMin === null && ageMax === null) return null;
  const min = ageMin ?? 0;
  if (ageMax === null || ageMax >= 18) return min === 0 ? 'Todas as idades' : `A partir de ${min} ${min === 1 ? 'ano' : 'anos'}`;
  if (min === ageMax) return `${min} ${min === 1 ? 'ano' : 'anos'}`;
  return `${min}–${ageMax} anos`;
}

export function formatPrice({ type, priceLabel }: Pick<Place, 'type' | 'priceLabel'>): string {
  if (type === 'free') return 'Gratuito';
  return priceLabel ? `Pago · ${priceLabel}` : 'Pago';
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function formatRating(rating: number): string {
  return rating.toFixed(1).replace('.', ',');
}

export function isNewPlace({ publishedAt }: Pick<Place, 'publishedAt'>, now: number): boolean {
  if (publishedAt === null) return false;
  return now - Date.parse(publishedAt) < NEW_FOR_DAYS * 86_400_000;
}

/** "🚗 cerca de 14 min de carro" */
export function formatTrip(distanceKm: number | null | undefined): string | null {
  const trip = distanceKm == null ? null : estimateTrip(distanceKm);
  return trip && (trip.mode === 'walk' ? `🚶 cerca de ${trip.minutes} min a pé` : `🚗 cerca de ${trip.minutes} min de carro`);
}
