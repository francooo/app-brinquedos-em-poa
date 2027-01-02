import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { type PendingFavorites, parsePending } from './favorites-sync';
import { createMemoryStore, createPersistedStore, type PersistedStore } from './persisted';
import { parsePlan, type SavedPlan } from './plan';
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

/** Roteiro que a família salvou. Vale só para o fim de semana em que foi feito. */
export const savedPlan = createPersistedStore<SavedPlan | null>(AsyncStorage, 'brinca_roteiro', null, parsePlan);
/** Primeira abertura: o que já estava no app antes dela não é novidade. */
export const noticesSince = createPersistedStore<number | null>(AsyncStorage, 'brinca_avisos_desde', null, timestamp);
export const readNotices = createPersistedStore<string[]>(AsyncStorage, 'brinca_avisos_lidos', [], strings);
/** A família quer ser lembrada do roteiro salvo. */
export const reminderOn = createPersistedStore<boolean>(AsyncStorage, 'brinca_lembrete', false, (raw) => raw === true);
/** Filtra lista e mapa. Não é gravado: amanhã pode fazer sol. */
export const rainMode = createMemoryStore(false);

export async function loadState(): Promise<void> {
  await Promise.all([favorites, onboarded, lastChecked, pendingFavorites, savedPlan, reminderOn, noticesSince, readNotices, session].map((store) => store.load()));
  if (noticesSince.get() === null) noticesSince.set(() => Date.now());
}

export function useStore<T>(store: Pick<PersistedStore<T>, 'get' | 'subscribe'>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

export function toggleFavorite(id: string): boolean {
  const adding = !favorites.get().includes(id);
  favorites.set((current) => (adding ? [id, ...current.filter((v) => v !== id)] : current.filter((v) => v !== id)));
  // Sem conta não há o que enviar: no login, a lista do aparelho entra inteira.
  if (session.get()) pendingFavorites.set((current) => ({ ...current, [id]: adding }));
  return adding;
}
