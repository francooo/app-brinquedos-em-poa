import { session } from '../state/session';
import { ApiError, createApi } from './client';

// Endereço público da API. Segredos nunca entram aqui: tudo no APK pode ser extraído.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3333';

export const api = createApi(API_URL, (...args) => fetch(...args), {
  token: () => session.get()?.token ?? null,
  onExpired: () => session.set(() => null),
});

export function errorMessage(error: unknown): string {
  return (error instanceof ApiError && error.userMessage) || 'Não deu certo. Confira sua internet e tente de novo.';
}
