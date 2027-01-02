import { isoDate, type WeatherDay } from '@brinca/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { api } from '../api';

const HALF_HOUR = 30 * 60_000;

/** Previsão a partir de hoje: a guardada no aparelho pode ter dias que já passaram. */
export function useWeather() {
  const query = useQuery({ queryKey: ['weather'], queryFn: api.weather, staleTime: HALF_HOUR });
  const { refetch, dataUpdatedAt } = query;
  const [today, setToday] = useState(() => isoDate(new Date()));

  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      setToday(isoDate(new Date()));
      if (Date.now() - dataUpdatedAt > HALF_HOUR) void refetch();
    });
    return () => listener.remove();
  }, [dataUpdatedAt, refetch]);

  const days = useMemo(() => (query.data ?? []).filter((d: WeatherDay) => d.date >= today), [query.data, today]);
  return { ...query, days, today: days.find((d) => d.date === today) };
}
