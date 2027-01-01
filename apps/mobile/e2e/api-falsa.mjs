// Serve os lugares fictícios do kit para o teste no emulador. Nunca usada pelo app publicado.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const url = new URL('../../../packages/shared/test/fixtures/kit-places.json', import.meta.url);
const places = JSON.parse(await readFile(url, 'utf8')).map(({ distanceKm, ...place }, i) => ({
  ...place,
  rating: i % 3 === 0 ? null : place.rating,
  reviewCount: i % 3 === 0 ? 0 : place.reviewCount,
  publishedAt: new Date(Date.now() - (i < 2 ? 1 : 40) * 86_400_000).toISOString(),
}));

createServer((req, res) => {
  const body = { '/places': { places }, '/health': { status: 'ok', database: true } }[req.url];
  res.writeHead(body ? 200 : 404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body ?? { error: 'not_found' }));
}).listen(3333, () => console.log('API falsa na porta 3333'));
