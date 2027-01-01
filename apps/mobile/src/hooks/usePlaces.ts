import { distanceKm, type Coordinates, type PlaceWithDistance } from '@brinca/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from '../api';
import { useLocation } from './useLocation';

export function usePlaces() {
  const query = useQuery({ queryKey: ['places'], queryFn: api.places });
  const { location } = useLocation();
  const places = useMemo(() => withDistance(query.data ?? [], location), [query.data, location]);
  return { ...query, places };
}

function withDistance(places: PlaceWithDistance[], from: Coordinates | null): PlaceWithDistance[] {
  if (!from) return places;
  return places.map((p) => ({
    ...p,
    distanceKm: p.lat !== null && p.lng !== null ? distanceKm(from, { lat: p.lat, lng: p.lng }) : null,
  }));
}
