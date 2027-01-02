// Serve os lugares fictícios do kit para o teste no emulador. Nunca usada pelo app publicado.
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const url = new URL('../../../packages/shared/test/fixtures/kit-places.json', import.meta.url);
const places = JSON.parse(await readFile(url, 'utf8')).map(({ distanceKm, ...place }, i) => ({
  ...place,
  // Um lugar com posição conhecida basta para testar o tempo do trajeto.
  ...(place.name === 'Parque Germânia' && { lat: -30.022, lng: -51.158 }),
  rating: i % 3 === 0 ? null : place.rating,
  reviewCount: i % 3 === 0 ? 0 : place.reviewCount,
  publishedAt: new Date(Date.now() - (i < 2 ? 1 : 40) * 86_400_000).toISOString(),
}));

// Uma conta só, em memória: basta para o percurso. As regras reais são testadas na API.
const TOKEN = 'sessao-do-percurso';
let account;
const reset = () => (account = { profile: { ageRanges: [], homeNeighborhood: null }, favorites: new Set(), reviews: new Map(), photos: [] });
reset();

// Hoje com chuva, para o aviso aparecer na tela inicial.
const day = (offset) => {
  const date = new Date(Date.now() + offset * 86_400_000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const forecast = [[61, 82], [3, 20], [0, 0], [95, 90], [2, 10], [51, 55], [1, 5]];

const routes = {
  'GET /weather': () => ({ days: forecast.map(([code, rainChance], i) => ({ date: day(i), code, min: 19, max: 27 + (i % 3), rainChance })) }),
  'GET /health': () => ({ status: 'ok', database: true }),
  'GET /places': () => ({ places }),
  'POST /auth/google': () => ({ token: TOKEN, name: 'Ana Souza' }),
  'POST /auth/logout': () => null,
  'GET /me': () => ({ name: 'Ana Souza', profile: account.profile }),
  'DELETE /me': () => (reset(), null),
  'PUT /me/profile': (body) => (account.profile = body),
  'POST /me/favorites': ({ add, remove }) => {
    for (const id of add) account.favorites.add(id);
    for (const id of remove) account.favorites.delete(id);
    return { favorites: [...account.favorites] };
  },
  'POST /suggestions': (body) => {
    const place = { ...places[0], ...body, id: 'sugerido', slug: 'sugerido', neighborhood: 'Petrópolis', rating: null, reviewCount: 0, community: true };
    places.unshift({ ...place, publishedAt: new Date().toISOString() });
    return { id: 'sugerido' };
  },
};
// Imagens escolhidas "na galeria" durante o percurso: uma com rosto e outra sem.
const images = {
  'GET /e2e/rosto.png': process.env.FOTO_COM_ROSTO,
  'GET /e2e/parque.png': new URL('../assets/icon.png', import.meta.url),
};
const photoRoute = /^(GET|POST) \/places\/([^/]+)\/photos$/;
const handlePhotos = (method, placeId, body) => {
  const list = account.photos;
  if (method === 'GET') return { photos: list.filter((p) => p.placeId === placeId).map(({ id }) => ({ id, createdAt: new Date().toISOString(), mine: true })) };
  list.push({ id: `f${list.length}`, placeId, data: Buffer.from(body.image, 'base64') });
  return { id: `f${list.length - 1}` };
};
const reviewRoute = /^(GET|PUT|DELETE) \/places\/([^/]+)\/reviews?$/;
const handleReview = (method, id, body) => {
  if (method === 'PUT') account.reviews.set(id, { id: `r-${id}`, author: 'Ana', createdAt: new Date().toISOString(), mine: true, ...body });
  if (method === 'DELETE') account.reviews.delete(id);
  return method === 'GET' ? { reviews: [...(account.reviews.has(id) ? [account.reviews.get(id)] : [])] } : null;
};

createServer(async (req, res) => {
  const key = `${req.method} ${req.url}`;
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : undefined;
  const image = images[key] ? await readFile(images[key]) : account.photos.find((p) => key === `GET /photos/${p.id}`)?.data;
  if (image) return res.writeHead(200, { 'Content-Type': key.startsWith('GET /e2e') ? 'image/png' : 'image/jpeg' }).end(image);
  const photo = photoRoute.exec(key);
  const review = reviewRoute.exec(key);
  const signed = key.includes('/me') || key.endsWith('/review') || photo?.[1] === 'POST' || key.includes('/suggestions');
  const reply = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(data === null ? undefined : JSON.stringify(data));
  };
  if (signed && req.headers.authorization !== `Bearer ${TOKEN}`) return reply(401, { error: 'unauthorized' });
  if (!photo && !review && !routes[key]) return reply(404, { error: 'not_found' });
  const data = photo ? handlePhotos(photo[1], photo[2], body) : review ? handleReview(review[1], review[2], body) : routes[key](body);
  return reply(data === null ? 204 : 200, data);
}).listen(3333, () => console.log('API falsa na porta 3333'));
