import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { type PendingFavorites, parsePending } from './favorites-sync';
import { createPersistedStore, type PersistedStore } from './persisted';
import { session } from './session';

const strings = (raw: unknown): string[] => {
  if (!Array.isArray(raw)) throw new Error('formato inválido');
  return raw.filter((v): v is string => typeof v === 'string');
};
const timestamp = (raw: unknown): number | null => (typeof raw === 'number' ? raw : null);

export const favorites = createPersistedStore<string[]>(AsyncStorage, 'brinca_favs', [], strings);
export const onboarded = createPersistedStore<boolean>(AsyncStorage, 'brinca_onboarded', false, (raw) => raw === true);
/** Última vez em que a família conferiu as novidades. */
export const lastChecked = createPersistedStore<number | null>(AsyncStorage, 'brinca_last_checked', null, timestamp);

export const pendingFavorites = createPersistedStore<PendingFavorites>(AsyncStorage, 'brinca_favs_pendentes', {}, parsePending);

export const loadState = () => Promise.all([favorites, onboarded, lastChecked, pendingFavorites, session].map((store) => store.load()));

export function useStore<T>(store: PersistedStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

export function toggleFavorite(id: string): boolean {
  const adding = !favorites.get().includes(id);
  favorites.set((current) => (adding ? [id, ...current.filter((v) => v !== id)] : current.filter((v) => v !== id)));
  // Sem conta não há o que enviar: no login, a lista do aparelho entra inteira.
  if (session.get()) pendingFavorites.set((current) => ({ ...current, [id]: adding }));
  return adding;
}
