import * as SecureStore from 'expo-secure-store';
import { createPersistedStore } from './persisted';

export interface Session {
  token: string;
  name: string;
}

function parse(raw: unknown): Session | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { token, name } = raw as Record<string, unknown>;
  return typeof token === 'string' && typeof name === 'string' ? { token, name } : null;
}

/** O token fica no cofre do Android, fora do armazenamento comum do app. */
export const session = createPersistedStore<Session | null>(
  { getItem: (key) => SecureStore.getItemAsync(key), setItem: (key, value) => SecureStore.setItemAsync(key, value) },
  'brinca_sessao',
  null,
  parse,
);
