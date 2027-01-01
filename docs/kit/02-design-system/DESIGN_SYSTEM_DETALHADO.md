# 🎨 Brinca POA — Design System Detalhado (v3)

> Evolução: o documento original (v1) definia cream `#FFFDF7`, verde `#10B981`, amarelo `#F59E0B`, azul `#0EA5E9` e coral `#F43F5E`. A pedido do cliente, a **v2/v3 deixou a paleta mais alegre e infantil** (abaixo). As regras semânticas foram mantidas: **verde = gratuito, amarelo/laranja = pago, azul/roxo = ação, rosa/coral = afeto**.

## 1. Princípios
1. **Alegria visível, leitura de adulto.** A criança vê festa; o pai/mãe decide em 3 segundos (preço, idade, nota).
2. **Cor com significado.** Nunca decorativa sem função: verde sempre é "grátis/confiança", amarelo sempre é "pago/destaque".
3. **Toque em tudo.** Todo botão responde com `scale(.95)`; nada é só imagem.
4. **Curadoria invisível.** Termos técnicos (API, scraping, JSON) nunca aparecem; a automação vira "Verificar lugares novos".
5. **Bairro a bairro.** Porto Alegre inteira é a capa do produto — Zona Norte, Sul, Leste, Centro e pracinhas de bairro importam tanto quanto Redenção/Parcão.

## 2. Paleta de cores (tokens)

| Token | Hex | Uso |
|---|---|---|
| `cream` (fundo) | `#FFF8E7` | Fundo quente de todas as telas (substitui branco frio) |
| `parkgreen` | `#22C55E → #8AC926` (gradiente) | Gratuito, confirmações ✓, pins gratuitos |
| `sunyellow` | `#FFB703 → #FF8500` | Pago, estrelas de avaliação, pins pagos |
| `skyblue` | `#00BBF9 → #9B5DE5` | Ações primárias, links, foco |
| `coral` / `pink` | `#FF5A76 → #F15BB5` | Favoritar, badge de contador, etiqueta NOVO!, FAB |
| `purple` (roxo mágico) | `#9B5DE5` | Imaginação, aba ativa, rota no mapa, Como chegar |
| `lime` | `#8AC926` | Transições verde→amarelo, natureza |
| `ink` (texto) | `#1E1B4B` | Títulos e texto principal (roxo-escuro, mais amigável que preto puro) |
| `muted` | `#6B7280` | Subtítulos, legendas, metadados |
| `line` | `#FDE68A` | Bordas suaves quentes |
| `card-border` | `#FFE4F1` | Borda doce dos cards |

### Gradientes oficiais de capa (um por parque, sempre com bolinhas brancas por cima)
- Verde→azul: `linear-gradient(135deg,#06D6A0,#22C55E 45%,#00BBF9)` — 🌳 Redenção
- Azul→roxo→rosa: `linear-gradient(135deg,#00BBF9,#9B5DE5 55%,#F15BB5)` — 🛝 Parcão
- Amarelo→laranja→coral: `linear-gradient(135deg,#FFB703,#FF8500 50%,#FF5A76)` — 🦒 Germânia
- Céu: `linear-gradient(135deg,#00BBF9,#4CC9F0 40%,#9B5DE5)` — ⛵ Orla
- Rosa→coral→amarelo: `linear-gradient(135deg,#F15BB5,#FF5A76 50%,#FFB703)` — 🎡 Marinha
- Lima→verde→amarelo: `linear-gradient(135deg,#8AC926,#06D6A0 55%,#FFB703)` — 🏰 Matriz
- Laranja→coral→roxo: `linear-gradient(135deg,#FF8500,#FF5A76 55%,#9B5DE5)` — 🤸 Trampoline
- Rosa→roxo→azul: `linear-gradient(135deg,#F15BB5,#9B5DE5 55%,#00BBF9)` — 🎠 Espaço Kids / 🎪 Arena
- Amarelo→rosa→verde: `linear-gradient(135deg,#FFB703,#F15BB5 55%,#06D6A0)` — ☕ Café Brincar
- Verde menta: `linear-gradient(135deg,#06D6A0,#8AC926 55%,#00BBF9)` — 🌿 Chico Mendes
- Sol: `linear-gradient(135deg,#FFD166,#FFB703 50%,#06D6A0)` — 🌻 Tristeza
- Água: `linear-gradient(135deg,#4CC9F0,#00BBF9 55%,#06D6A0)` — 🛴 Alim Pedro
- Orla Sul (novo): `linear-gradient(135deg,#00BBF9,#22D3EE 45%,#FFB703)` — 🌊
- Arena Leste (novo): `linear-gradient(135deg,#FF5A76,#F15BB5 55%,#9B5DE5)` — 🎪

**Regra do padrão de bolinhas (dots-pattern):** duas camadas radiais brancas (2px/16px e 1.4px/26px, opacidades .55/.30) sobre toda capa. Nunca remover — é a "textura de festa" da marca.

## 3. Tipografia
- **Títulos e destaques — Fredoka** (500/600/700): geométrica arredondada, lúdica. Usar em nome de parque, saudação, títulos de tela e números de destaque.
- **Corpo/UI — Plus Jakarta Sans** (400–800): legível em 10–15px. Botões 800, metadados 600, descrições 400/600.
- Escala: saudação 27px · título de tela 22–24px · nome no card 16.5px · corpo 13–14px · meta 11.5–12.5px · microcopy 10.5–11px (sempre com peso ≥600).

## 4. Formas, bordas e elevação
- Cards: `border-radius 26px`, borda 2.5px `#FFE4F1`, sombra `0 12px 30px -10px rgba(155,93,229,.22), 0 6px 16px -6px rgba(241,91,181,.16)`.
- Botões, chips, badges, toggles: **pílula total** (`999px`). Inputs/seletores: `16px`, borda `line`, foco rosa com anel `rgba(241,91,181,.16)`.
- Barra inferior flutuante: vidro `rgba(255,255,255,.94)` + blur 14px, pílula, sombra elevada roxa.
- Moldura de apresentação (só no protótipo web): gradiente arco-íris coral→amarelo→verde→azul→roxo.

## 5. Componentes (especificação)
| Componente | Regra |
|---|---|
| **Badge Gratuito/Pago** | Adesivo tortinho (`rotate(-3deg)`), borda branca 2px, gradiente verde ou amarelo-laranja, texto branco 800 |
| **Badge NOVO!** | Coral, abaixo do badge de preço, flutua (`floatSlow`) |
| **Card de parque** | Capa 132px + emoji 86px flutuando à direita + nome Fredoka sobre a capa; corpo com título, 📍 bairro·distância, nota em pílula âmbar, até 4 tags |
| **Tags** | Pílula cinza-clara; idade em azul-claro; "Banheiro/Adaptado" em verde-claro |
| **Chips de filtro** | Branco/borda; ativo = gradiente por grupo (roxo-rosa geral, verde gratuitos, laranja pagos, azul-roxo bairro, rosa idades) |
| **Botão primário** | Gradiente + borda branca 2px + sombra colorida; ex.: Como chegar (roxo→rosa), Verificar (rosa→roxo→azul) |
| **Favoritar** | Coração outline coral; favoritado = preenchido + explosão de corações |
| **Pin do mapa** | Gota `50% 50% 50% 6px` rotacionada -45°, emoji interno reto, borda branca; verde/amarelo; selecionado pulsa |
| **Mini-card do mapa** | Branco, raio 22px, sombra forte, capa 58px + info + botão "Ver detalhes" |
| **Bottom sheet** | Raio superior 30px, alça, arrastável para fechar, etapas com ✓ verde e barra de progresso verde→azul |
| **Toast** | Pílula escura (`ink`) na base, sobe com spring, 2.6s |
| **FAB +** | Círculo 58px rosa→roxo, borda branca, abre "Sugerir um lugar" |
| **Toggle** | Trilho 50×29px; ligado = gradiente verde; bolinha branca desliza |
| **Dado da sorte** | Caixa tracejada rosa, botão laranja, resultado vira mini-card tocável |
| **Coleção** | Card colorido 128px com emoji, nome e contagem; selecionada com borda branca + escala |

## 6. Iconografia
- **Interface:** Lucide (traço 2–2.4px, cantos arredondados) — bússola, mapa, coração, sino, microfone, compartilhar, estrela, pin, busca, navegação. Arquivos em `06-icones-e-elementos/icones-ui/`.
- **Lúdicos:** emojis grandes nas capas/pins (identificação instantânea por pais e crianças). Lista oficial em `06-icones-e-elementos/EMOJIS.md`.
- **Estrutura (checklist):** 🚻 banheiro/fraldário · 🛡️ cercada · ⛱️ sombra · ♿ adaptados · 🚗 estacionamento · ☔ coberto.

## 7. Animações e microinterações
| Animação | Onde | Duração/efeito |
|---|---|---|
| `popIn` | Troca de tela, modais, resultados | Escala .97→1 + fade, spring suave |
| `floatSlow` | Emojis de capa/detalhe, NOVO! | Sobe/desce 9px com leve rotação, 3–4.5s infinita |
| `pinPulse` + `pinDrop` | Pin selecionado; pins ao entrar no mapa | Anel expandindo; queda com bounce |
| `riseIn` | Cards ao filtrar/listar | Sobe 16px em cascata (60ms por card) |
| `confettiFall` | Verificar novos, dado, avaliações, sugestões, curadoria | ~45–90 peças arco-íris caindo |
| `heartBurst` / `sparkleFly` | Favoritar, compartilhar, fotos | Corações sobem e somem; brilhos em todas as direções |
| `diceRoll` | Dado da sorte | Gira 360° com escala, ~0.85s |
| `sheetUp` + arrastar | Bottom sheet | Sobe com spring; arrastar >110px fecha |
| `wiggle` | Chips/picks tocados | Balança ±6° |
| `sunSpin` / `cloudDrift` | Mapa | Sol gira em 24s; nuvens derivam |
| `rainFall` | Mapa (modo chuva / destino coberto) | Gotas azuis contínuas |
| `dashMove` | Rota no mapa | Linha pontilhada roxa fluindo |
| `voicePulse` | Busca por voz | Microfone pulsando enquanto ouve |
| `active:scale(.95)` | Todos os botões | Feedback tátil universal |

**Acessibilidade:** contraste do texto principal sobre cream é alto (`#1E1B4B`); nunca usar rosa/amarelo como texto corrido — só em fundos/gradientes com texto branco em negrito. Alvos de toque ≥38px (corpo) e ≥44px (ações principais).

## 8. Voz e microcopy
Acolhedora, curta, com emoji no início da frase quando é celebração. Exemplos oficiais: "Olá, família! ☀️", "Bora brincar hoje?", "Verificar lugares novos", "O dado escolheu: … 🎉", "Dia de chuva? Sem problema: este lugar é coberto!", "Nada por aqui... ainda!". Nunca: "API", "scraping", "JSON", "sincronizando banco de dados".

## 9. Logo e ícone do app
- **Wordmark:** "🎡 Brinca POA" em Fredoka 700; "POA" em gradiente arco-íris (web) ou azul-céu (v1).
- **Ícone:** roda-gigante branca com gôndolas coral sobre gradiente verde→azul com bolinhas — arquivo `07-imagens/icone-app.png` (512×512) e `06-icones-e-elementos/logo-icone.svg`.
