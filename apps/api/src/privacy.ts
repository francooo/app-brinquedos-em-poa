import { html } from 'hono/html';
import type { Context } from 'hono';

/** Endereço exigido pelo Google na tela de consentimento. Precisa refletir o que o código faz. */
export const privacyPage = (contact: string | undefined) => (c: Context) => {
  c.header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");
  c.header('Cache-Control', 'public, max-age=3600');
  return c.html(html`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Privacidade · Brinca POA</title>
<style>body{margin:0;background:#FFF8E7;color:#1E1B4B;font:16px/1.6 system-ui,sans-serif}main{max-width:680px;margin:auto;padding:32px 20px 64px}h1{font-size:28px}h2{font-size:19px;margin-top:28px}</style>
</head>
<body><main>
<h1>Privacidade no Brinca POA</h1>
<p>Você pode explorar, buscar e ver o mapa sem conta. O login serve para avaliar, sugerir lugares e levar seus favoritos para outro aparelho.</p>
<h2>O que guardamos de quem entra na conta</h2>
<ul>
<li>O nome e o identificador da sua conta Google. Seu e-mail e sua senha não são guardados.</li>
<li>Seus favoritos, suas avaliações, suas fotos e os lugares que você sugerir.</li>
<li>Se você preencher o perfil: as faixas etárias das crianças e o bairro. Nunca pedimos nome nem data de nascimento delas.</li>
</ul>
<h2>O que fica só no aparelho</h2>
<p>Sua localização é usada no próprio aparelho, para ordenar os lugares por distância. Ela não é enviada para nós. O lembrete do fim de semana também é agendado só no aparelho.</p>
<p>A busca por voz só liga o microfone quando você toca nele. Quem transforma a fala em texto é o serviço de voz do seu celular, em geral o do Google, que pode processar o áudio nos servidores dele. Nós não recebemos nem guardamos o áudio.</p>
<h2>O que outras pessoas veem</h2>
<p>Nas avaliações aparecem seu primeiro nome, as estrelas, o comentário e a data. Lugares sugeridos e fotos aparecem sem o seu nome.</p>
<h2>Fotos</h2>
<p>Antes do envio, o próprio aparelho procura rostos na foto e recusa as que têm algum. A foto não sai do aparelho para isso, mas o componente do Google que faz a verificação (ML Kit) pode enviar ao Google dados técnicos de uso. A verificação pode falhar: confira a foto antes de enviar. A localização e os outros dados gravados na foto são removidos. Fotos denunciadas por três pessoas são apagadas.</p>
<h2>Com quem compartilhamos</h2>
<p>Não vendemos dados nem usamos anúncios. O login é feito pelo Google, e os dados ficam em servidores da Vercel e da Neon. O endereço de um lugar sugerido é conferido no OpenStreetMap, sem identificar você.</p>
<h2>Como apagar seus dados</h2>
<p>No app, abra Perfil, Configurações e “Excluir minha conta”. Tudo o que está ligado a você é apagado na hora. Lugares sugeridos continuam no guia, sem ligação com você.</p>
${contact ? html`<h2>Contato</h2><p>${contact}</p>` : ''}
</main></body></html>`);
};
