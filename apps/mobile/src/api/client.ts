import {
  accountSchema, favoritesResponseSchema, healthResponseSchema, loginResponseSchema, photosResponseSchema, placesResponseSchema, type Profile, profileSchema,
  type Report, type ReviewInput, reviewsResponseSchema, type Suggestion, suggestionResponseSchema, weatherResponseSchema,
} from '@brinca/shared';

const TIMEOUT_MS = 12_000;
/** Uma foto pode demorar em rede de celular. */
const UPLOAD_TIMEOUT_MS = 60_000;

interface Parser<T> {
  parse(data: unknown): T;
}

/** `message` vem da API pronta para a tela; `null` quando não há uma explicação melhor que a genérica. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly userMessage: string | null, path: string) {
    super(`Resposta ${status} em ${path}`);
  }
}

interface Auth {
  token: () => string | null;
  /** A sessão venceu ou foi encerrada no servidor. */
  onExpired: () => void;
}

export function createApi(baseUrl: string, fetcher: typeof fetch = fetch, auth?: Auth) {
  async function request(method: string, path: string, { body, signed = false, timeout = TIMEOUT_MS }: { body?: unknown; signed?: boolean; timeout?: number } = {}): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    const token = signed ? (auth?.token() ?? null) : null;
    try {
      const response = await fetcher(`${baseUrl.replace(/\/+$/, '')}${path}`, {
        method,
        signal: controller.signal,
        headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body !== undefined && { 'Content-Type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (response.ok) return response;
      // Se a pessoa trocou de conta enquanto a resposta vinha, a sessão nova continua.
      if (response.status === 401 && token && token === auth?.token()) auth.onExpired();
      const data: unknown = await response.json().catch(() => null);
      const message = typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string' ? data.message : null;
      throw new ApiError(response.status, message, path);
    } finally {
      clearTimeout(timer);
    }
  }
  const json = async <T>(response: Promise<Response>, schema: Parser<T>): Promise<T> => schema.parse(await (await response).json());
  const done = async (response: Promise<Response>): Promise<void> => void (await response);

  return {
    health: () => json(request('GET', '/health'), healthResponseSchema),
    places: async () => (await json(request('GET', '/places'), placesResponseSchema)).places,
    weather: async () => (await json(request('GET', '/weather'), weatherResponseSchema)).days,
    login: (idToken: string) => json(request('POST', '/auth/google', { body: { idToken } }), loginResponseSchema),
    logout: () => done(request('POST', '/auth/logout', { signed: true })),
    account: () => json(request('GET', '/me', { signed: true }), accountSchema),
    saveProfile: (body: Profile) => json(request('PUT', '/me/profile', { signed: true, body }), profileSchema),
    deleteAccount: () => done(request('DELETE', '/me', { signed: true })),
    syncFavorites: async (body: { add: string[]; remove: string[] }) =>
      (await json(request('POST', '/me/favorites', { signed: true, body }), favoritesResponseSchema)).favorites,
    reviews: async (placeId: string) => (await json(request('GET', `/places/${placeId}/reviews`, { signed: true }), reviewsResponseSchema)).reviews,
    saveReview: (placeId: string, body: ReviewInput) => done(request('PUT', `/places/${placeId}/review`, { signed: true, body })),
    deleteReview: (placeId: string) => done(request('DELETE', `/places/${placeId}/review`, { signed: true })),
    photos: async (placeId: string) => (await json(request('GET', `/places/${placeId}/photos`, { signed: true }), photosResponseSchema)).photos,
    photoUrl: (id: string) => `${baseUrl.replace(/\/+$/, '')}/photos/${id}`,
    addPhoto: (placeId: string, image: string) => done(request('POST', `/places/${placeId}/photos`, { signed: true, body: { image }, timeout: UPLOAD_TIMEOUT_MS })),
    deletePhoto: (id: string) => done(request('DELETE', `/photos/${id}`, { signed: true })),
    suggest: (body: Suggestion) => json(request('POST', '/suggestions', { signed: true, body }), suggestionResponseSchema),
    report: (body: Report) => done(request('POST', '/reports', { signed: true, body })),
  };
}

export type Api = ReturnType<typeof createApi>;
