import type { QueryClient } from '@tanstack/react-query';
import { type Href, router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { api } from './api';
import { askGoogle, forgetGoogle } from './lib/google';
import { favorites, pendingFavorites, useStore } from './state/app';
import { merge, settle, toChanges } from './state/favorites-sync';
import { session } from './state/session';

let syncing: Promise<void> | null = null;

/** Envia as mudanças do aparelho e traz a lista da conta. Chamadas simultâneas esperam a mesma resposta. */
export function syncFavorites(): Promise<void> {
  syncing ??= run().finally(() => (syncing = null));
  return syncing;
}

async function run(): Promise<void> {
  const token = session.get()?.token;
  if (!token) return;
  const sent = pendingFavorites.get();
  const account = await api.syncFavorites(toChanges(sent));
  // A pessoa pode ter saído da conta enquanto a resposta vinha.
  if (session.get()?.token !== token) return;
  pendingFavorites.set((current) => settle(current, sent));
  favorites.set(() => merge(account, pendingFavorites.get()));
}

const trySync = () => void syncFavorites().catch((error: unknown) => console.warn('favoritos não sincronizados', error));

/** Sincroniza ao abrir, ao voltar para o app e pouco depois de cada mudança. */
export function useFavoritesSync(): void {
  const token = useStore(session)?.token;
  const pending = useStore(pendingFavorites);
  const changed = Object.keys(pending).length > 0;

  useEffect(() => {
    if (!token) return;
    trySync();
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && trySync());
    return () => subscription.remove();
  }, [token]);

  useEffect(() => {
    if (!token || !changed) return;
    const timer = setTimeout(trySync, 1_500);
    return () => clearTimeout(timer);
  }, [token, pending, changed]);
}

/** Devolve `false` quando a pessoa desiste na tela do Google. */
export async function signIn(queryClient: QueryClient): Promise<boolean> {
  const idToken = await askGoogle();
  if (idToken === null) return false;
  const next = await api.login(idToken);
  // O que já estava salvo no aparelho se junta à conta.
  pendingFavorites.set(() => Object.fromEntries(favorites.get().map((id) => [id, true])));
  session.set(() => next);
  forgetCached(queryClient);
  return true;
}

export async function signOut(queryClient: QueryClient): Promise<void> {
  // Falha aqui interrompe a saída: os favoritos ainda não enviados seriam perdidos.
  await syncFavorites();
  await api.logout();
  session.set(() => null);
  // Os favoritos pertencem à conta: não podem passar para a próxima pessoa que entrar.
  favorites.set(() => []);
  pendingFavorites.set(() => ({}));
  forgetCached(queryClient);
  await forgetGoogle(false);
}

export async function deleteAccount(queryClient: QueryClient): Promise<void> {
  await api.deleteAccount();
  session.set(() => null);
  pendingFavorites.set(() => ({}));
  forgetCached(queryClient);
  await forgetGoogle(true);
}

function forgetCached(queryClient: QueryClient): void {
  queryClient.removeQueries({ queryKey: ['account'] });
  queryClient.removeQueries({ queryKey: ['reviews'] });
  queryClient.removeQueries({ queryKey: ['photos'] });
}

/** Abre a tela, passando antes pelo login quando preciso. */
export function openSigned(path: Href & string): void {
  if (session.get()) router.push(path);
  else router.push({ pathname: '/entrar', params: { next: path } });
}
