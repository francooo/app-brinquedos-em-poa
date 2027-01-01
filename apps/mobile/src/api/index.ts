import { createApi } from './client';

// Endereço público da API. Segredos nunca entram aqui: tudo no APK pode ser extraído.
export const api = createApi(process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3333');
