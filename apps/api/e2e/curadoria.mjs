// Abre /curadoria no Chrome e percorre o fluxo da equipe. Exige a API local em
// http://127.0.0.1:3333 com CURATOR_TOKEN=local e um banco de teste vazio.
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SITE = 'http://127.0.0.1:3333';
const DEBUG = 'http://127.0.0.1:9333';
const profile = await mkdtemp(join(tmpdir(), 'curadoria-'));
const chrome = spawn(
  process.env.CHROME ?? 'google-chrome',
  ['--headless=new', '--no-sandbox', '--no-first-run', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--window-size=900,1100', 'about:blank'],
  { stdio: 'ignore' },
);
process.on('exit', () => chrome.kill());

async function until(what, check, timeoutMs = 15_000) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    last = await check().catch((e) => e.message);
    if (last === true) return;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  assert.fail(`${what}: ${last}`);
}

let page;
await until('Chrome não abriu', async () => {
  page = (await (await fetch(`${DEBUG}/json`)).json()).find((t) => t.type === 'page');
  return page !== undefined;
});
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => (socket.onopen = resolve));
const waiting = new Map();
const problems = [];
let lastId = 0;
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) waiting.get(message.id)?.(message.result);
  if (message.method === 'Runtime.exceptionThrown') problems.push(message.params.exceptionDetails.text);
};
const send = (method, params = {}) =>
  new Promise((resolve) => {
    waiting.set(++lastId, resolve);
    socket.send(JSON.stringify({ id: lastId, method, params }));
  });
const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
const status = () => run(`document.getElementById('status')?.textContent`);
const statusIs = (text) => until(`esperava "${text}"`, async () => ((await status()) === text ? true : status()));
const login = (code) => run(`document.getElementById('token').value = '${code}'; document.getElementById('login').requestSubmit()`);

await send('Runtime.enable');
await send('Page.enable');
await send('Page.navigate', { url: `${SITE}/curadoria` });
await until('página não carregou', async () => (await run(`document.readyState === 'complete' && !!document.getElementById('login')`)) === true);

await login('errado');
await statusIs('Código de acesso incorreto.');
await login('local');
await until('painel não abriu', async () => (await run(`!document.getElementById('panel').hidden`)) === true);

// O nome imita um ataque: precisa aparecer como texto, nunca virar HTML.
const name = '<img src=x onerror=alert(1)> Praça';
await run(`document.getElementById('new').click();
  const form = document.querySelector('form.form');
  const values = ${JSON.stringify({ name, neighborhood: 'Centro Histórico', address: 'Rua A, 1', lat: '-30.03', lng: '-51.22', description: 'Teste' })};
  for (const key in values) form.elements[key].value = values[key];
  form.requestSubmit()`);
await statusIs('Salvo.');
assert.ok((await run(`document.querySelector('summary').textContent`)).startsWith(name));
assert.equal(await run('document.images.length'), 0);

await run(`document.querySelector('details').open = true`);
const shot = await send('Page.captureScreenshot', { format: 'png' });
await writeFile('curadoria.png', Buffer.from(shot.data, 'base64'));

await run(`document.querySelector('button.ok').click()`);
await statusIs('Publicado no aplicativo.');
const { places } = await (await fetch(`${SITE}/places`)).json();
assert.equal(places[0].name, name);
assert.ok(places[0].mapX !== null);

// A resposta da coleta é simulada: o teste não pode depender de serviços externos.
await run(`{
  const original = window.fetch;
  window.fetch = (url, init) => String(url).endsWith('/curation/discovery') ? Promise.resolve(Response.json({ created: 3, matched: 1 })) : original(url, init);
  document.getElementById('discover').click();
}`);
await statusIs('3 lugares novos publicados; 1 já estavam no app.');
assert.deepEqual(problems, []);
console.log('Curadoria: fluxo completo aprovado.');
process.exit(0);
