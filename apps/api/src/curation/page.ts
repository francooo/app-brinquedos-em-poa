import { randomBytes } from 'node:crypto';
import type { Handler } from 'hono';

export const curationPage: Handler = (c) => {
  const nonce = randomBytes(16).toString('base64');
  c.header(
    'Content-Security-Policy',
    `default-src 'none'; connect-src 'self'; img-src data:; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  );
  c.header('Cache-Control', 'no-store');
  c.header('Referrer-Policy', 'no-referrer');
  c.header('X-Robots-Tag', 'noindex');
  return c.html(html.replaceAll('NONCE', nonce));
};

// Textos coletados entram só por textContent ou value, nunca como HTML.
const html = String.raw`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Curadoria · Brinca POA</title>
<link rel="icon" href="data:,">
<style nonce="NONCE">
:root{--ink:#1E1B4B;--muted:#5B6172;--line:#FDE68A;--purple:#7C3AED;--green:#15803D;--red:#BE123C}
*{box-sizing:border-box}
body{margin:0;background:#FFF8E7;color:var(--ink);font:15px/1.5 system-ui,sans-serif}
main{max-width:900px;margin:auto;padding:24px 16px 80px}
h1{font-size:24px;margin:0 0 16px}
[hidden]{display:none!important}
.bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px;align-items:center}
button,input,select,textarea{font:inherit;color:inherit}
button{min-height:44px;padding:0 16px;border-radius:999px;border:1.5px solid var(--line);background:#fff;font-weight:700;cursor:pointer}
button[aria-pressed=true],button.primary{background:var(--purple);border-color:var(--purple);color:#fff}
button.ok{background:var(--green);border-color:var(--green);color:#fff}
button.no{color:var(--red);border-color:var(--red)}
button:disabled{opacity:.5;cursor:default}
:focus-visible{outline:3px solid var(--purple);outline-offset:2px}
input,select,textarea{width:100%;min-height:44px;padding:8px 12px;border:1.5px solid var(--line);border-radius:12px;background:#fff}
details{background:#fff;border:2px solid #FFE4F1;border-radius:18px;margin-bottom:12px}
summary{padding:14px 16px;cursor:pointer;font-weight:700}
summary small{display:block;font-weight:400;color:var(--muted)}
.form{padding:0 16px 16px;display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
.form label{font-size:13px;font-weight:700}
.wide{grid-column:1/-1}
.source{font-size:13px;color:var(--muted);overflow-wrap:anywhere}
#status{min-height:24px;font-weight:700}
#status.error{color:var(--red)}
</style>
</head>
<body>
<main>
<h1>🎡 Curadoria</h1>
<p id="status" role="status"></p>
<form id="login" class="bar">
  <label class="wide">Código de acesso da equipe<input id="token" type="password" autocomplete="current-password" required></label>
  <button class="primary">Entrar</button>
</form>
<section id="panel" hidden>
  <div class="bar">
    <button type="button" data-status="pending">Aguardando</button>
    <button type="button" data-status="published">Publicados</button>
    <button type="button" data-status="rejected">Rejeitados</button>
    <button type="button" id="new">+ Novo lugar</button>
    <button type="button" id="discover">Buscar lugares agora</button>
    <button type="button" id="logout">Sair</button>
  </div>
  <div id="list"></div>
</section>
</main>
<script nonce="NONCE">
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const TRI = [['', 'Não informado'], ['true', 'Sim'], ['false', 'Não']];
const FIELDS = [
  ['name', 'Nome'], ['type', 'Tipo', [['free', 'Gratuito'], ['paid', 'Pago']]], ['priceLabel', 'Preço (ex.: R$ 49)'],
  ['ageMin', 'Idade mínima', 'number'], ['ageMax', 'Idade máxima', 'number'],
  ['zone', 'Zona', [['centro', 'Centro'], ['norte', 'Norte'], ['sul', 'Sul'], ['leste', 'Leste']]],
  ['neighborhood', 'Bairro'], ['address', 'Endereço'], ['hours', 'Horário'],
  ['lat', 'Latitude', 'number'], ['lng', 'Longitude', 'number'],
  ['mapX', 'Pin: posição horizontal (%)', 'number'], ['mapY', 'Pin: posição vertical (%)', 'number'],
  ['outdoor', 'Ar livre', TRI], ['bathroom', 'Banheiro ou fraldário', TRI], ['fenced', 'Área cercada', TRI], ['shade', 'Sombra', TRI],
  ['accessible', 'Brinquedos adaptados', TRI], ['parking', 'Estacionamento', TRI], ['covered', 'Coberto', TRI],
  ['description', 'Descrição', 'area'],
];
const FEATURES = ['bathroom', 'fenced', 'shade', 'accessible', 'parking', 'covered'];
const NULLABLE = ['priceLabel', 'hours'];
let token = sessionStorage.getItem('curadoria') || '';
let status = 'pending';

function say(message, error = false) { $('status').textContent = message; $('status').classList.toggle('error', error); }

async function call(method, path, body) {
  const res = await fetch('/curation' + path, { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) { logout(); throw new Error('Código de acesso incorreto.'); }
  if (!res.ok) throw new Error(data.message || (res.status === 503 ? 'A curadoria ainda não foi configurada no servidor.' : 'Não deu certo. Tente de novo.'));
  return data;
}

function logout() { token = ''; sessionStorage.removeItem('curadoria'); $('panel').hidden = true; $('login').hidden = false; }

function field([key, label, kind], value) {
  let input;
  if (Array.isArray(kind)) { input = el('select', {}, ...kind.map(([v, t]) => el('option', { value: v, textContent: t }))); input.value = value == null ? kind[0][0] : String(value); }
  else if (kind === 'area') input = el('textarea', { rows: 3, value: value ?? '' });
  else input = el('input', { type: kind || 'text', step: 'any', value: value ?? '' });
  input.name = key;
  return el('label', { textContent: label, className: kind === 'area' ? 'wide' : '' }, input);
}

function read(form) {
  const out = { features: {} };
  for (const [key, , kind] of FIELDS) {
    const raw = form.elements[key].value.trim();
    const value = kind === TRI ? (raw === '' ? null : raw === 'true') : kind === 'number' ? (raw === '' ? null : Number(raw)) : NULLABLE.includes(key) ? raw || null : raw;
    if (FEATURES.includes(key)) out.features[key] = value; else out[key] = value;
  }
  return out;
}

function card(place) {
  const form = el('form', { className: 'form' }, ...FIELDS.map((f) => field(f, FEATURES.includes(f[0]) ? place.features?.[f[0]] : place[f[0]])));
  for (const s of place.sources || []) {
    const line = el('p', { className: 'source wide', textContent: 'Fonte: ' });
    if (/^https?:\/\//.test(s.url)) line.append(el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', textContent: s.url }));
    if (s.evidence) line.append(' — ' + s.evidence);
    form.append(line);
  }
  const act = async (button, work, done) => {
    button.disabled = true;
    try { await work(); await load(); say(done); } catch (e) { say(e.message, true); } finally { button.disabled = false; }
  };
  const bar = el('div', { className: 'bar wide' });
  const save = el('button', { type: 'submit', textContent: place.id ? 'Salvar' : 'Criar e enviar para a fila' });
  bar.append(save);
  const persist = () => call(place.id ? 'PUT' : 'POST', '/places' + (place.id ? '/' + place.id : ''), read(form));
  form.onsubmit = (e) => { e.preventDefault(); act(save, persist, 'Salvo.'); };
  if (place.id && place.status !== 'published') {
    const ok = el('button', { type: 'button', className: 'ok', textContent: 'Salvar e publicar' });
    ok.onclick = () => act(ok, async () => { await persist(); await call('POST', '/places/' + place.id + '/publish'); }, 'Publicado no aplicativo.');
    bar.append(ok);
  }
  if (place.id && place.status !== 'rejected') {
    const no = el('button', { type: 'button', className: 'no', textContent: place.status === 'published' ? 'Retirar do aplicativo' : 'Rejeitar' });
    no.onclick = () => act(no, () => call('POST', '/places/' + place.id + '/reject'), 'Movido para rejeitados.');
    bar.append(no);
  }
  form.append(bar);
  const title = el('summary', { textContent: place.name || 'Novo lugar' }, el('small', { textContent: [place.neighborhood || (place.id && 'sem bairro'), place.address || (place.id && 'sem endereço')].filter(Boolean).join(' · ') }));
  return el('details', { open: !place.id }, title, form);
}

async function load() {
  const { places } = await call('GET', '/places?status=' + status);
  sessionStorage.setItem('curadoria', token);
  $('login').hidden = true; $('panel').hidden = false;
  for (const b of document.querySelectorAll('[data-status]')) b.setAttribute('aria-pressed', String(b.dataset.status === status));
  $('list').replaceChildren(...(places.length ? places.map(card) : [el('p', { textContent: 'Nenhum lugar nesta lista.' })]));
}
const run = async (work) => { say('Carregando...'); try { await work(); say(''); } catch (e) { say(e.message, true); } };

$('login').onsubmit = (e) => { e.preventDefault(); token = $('token').value.trim(); $('token').value = ''; run(load); };
$('logout').onclick = () => { logout(); say(''); };
for (const b of document.querySelectorAll('[data-status]')) b.onclick = () => { status = b.dataset.status; run(load); };
$('new').onclick = () => $('list').prepend(card({ features: {} }));
$('discover').onclick = async (e) => {
  const button = e.target; button.disabled = true; say('Buscando lugares. Isso pode levar alguns minutos...');
  try { const r = await call('POST', '/discovery'); status = 'published'; await load(); say(r.created + ' lugares novos publicados; ' + r.matched + ' já estavam no app.'); }
  catch (err) { say(err.message, true); } finally { button.disabled = false; }
};
if (token) run(load);
</script>
</body>
</html>`;
