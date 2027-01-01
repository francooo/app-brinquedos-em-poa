import { formatPrice, type Place } from '@brinca/shared';

export function directionsUrl(place: Pick<Place, 'name' | 'address' | 'lat' | 'lng'>): string {
  const destination =
    place.lat !== null && place.lng !== null ? `${place.lat},${place.lng}` : `${place.name}, ${place.address}, Porto Alegre, RS`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export function shareMessage(place: Pick<Place, 'name' | 'address' | 'type' | 'priceLabel' | 'lat' | 'lng'>): string {
  const price = place.type === 'free' ? 'É gratuito!' : `${formatPrice(place)}.`;
  return `🎡 Vamos brincar em ${place.name}? ${price}\n📍 ${place.address}\n${directionsUrl(place)}\nVi no Brinca POA!`;
}
