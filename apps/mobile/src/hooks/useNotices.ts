import { buildNotices } from '@brinca/shared';
import { useMemo } from 'react';
import { noticesSince, readNotices, savedPlan, useStore } from '../state/app';
import { useAccount } from './useAccount';
import { usePlaces } from './usePlaces';
import { useWeather } from './useWeather';

/** Avisos montados no aparelho com o que o app já carregou; nada é enviado para isso. */
export function useNotices() {
  const { places } = usePlaces();
  const { days } = useWeather();
  const { data: account } = useAccount();
  const plan = useStore(savedPlan);
  const since = useStore(noticesSince);
  const read = useStore(readNotices);
  const homeNeighborhood = account?.profile.homeNeighborhood ?? null;

  const notices = useMemo(
    () => (since === null ? [] : buildNotices({ places, days, homeNeighborhood, planSaturday: plan?.saturday ?? null, since, now: new Date() })),
    [days, homeNeighborhood, places, plan, since],
  );
  const unread = notices.filter((n) => !read.includes(n.id));
  // Só os avisos que ainda existem: a lista guardada não cresce para sempre.
  const markRead = (ids: string[]) => readNotices.set((current) => [...new Set([...current.filter((id) => notices.some((n) => n.id === id)), ...ids])]);
  return { notices, unread, markRead, homeNeighborhood };
}
