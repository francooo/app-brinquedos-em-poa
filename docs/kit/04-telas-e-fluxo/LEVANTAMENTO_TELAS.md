# Brinca POA — Levantamento de Telas

Documento vivo do protótipo (janeiro de 2027). Status: **Pronta** = navegável no protótipo · **Protótipo** = tela/ação demonstrável, sem backend · **A fazer** = ainda não desenhada.

## Telas prontas no protótipo

**Explorar (feed principal)** — Saudação "Olá, família!", botão "Verificar lugares novos", busca textual, seletor de bairro (Todos, Moinhos de Vento, Centro Histórico, Zona Sul, Zona Norte, Zona Leste, Cidade Baixa), filtros em pílulas (Todos, Gratuitos, Pagos, Ar Livre, Adaptados, Estacionamento), filtro novo por idade (0–2, 3–5, 6–9, 10+), ordenação (Relevância, Melhor avaliados, Perto de mim, Mais comentados), cards com capa gradiente + emoji flutuante, badge Gratuito/Pago, etiqueta NOVO!, coração de favoritar, avaliação, bairro/distância e tags de estrutura. Inclui o "Dado da sorte" e o botão flutuante +.

**Mapa interativo** — Mapa estilizado de Porto Alegre com Lago Guaíba, ruas, zonas (Norte, Centro, Sul, Moinhos), sol girando, nuvens à deriva, pins pulsantes (verde = gratuito, amarelo = pago) que caem com bounce ao trocar de aba, legenda e mini-card flutuante com atalho para detalhes. Rota animada com linha pontilhada e tempo estimado ao tocar em "Como chegar"; chuva animada quando o destino é coberto.

**Detalhes do parque** — Capa vibrante com emoji grande, descrição, avaliação em estrelas, faixa etária, endereço, horário, bairro, valores, checklist de estrutura (banheiro/fraldário, área cercada, sombra, adaptados, estacionamento, coberto) e ações Como chegar, Favoritar e Compartilhar.

**Favoritos** — Lista dos salvos com contador dinâmico (badge coral na barra inferior), estado vazio amigável e atalho para montar o roteiro.

**Bottom sheet "Verificar lugares novos"** — Progresso animado em 3 etapas amigáveis (sem expor termos técnicos), arrastável para fechar, confete ao concluir e adição de 2 lugares novos (Orla Zona Sul e Arena Kids Leste) com etiqueta NOVO!.

## Telas em protótipo (navegáveis, sem backend)

**Sugerir um lugar** (botão +) — Nome, bairro, tipo (gratuito/pago, ar livre/coberto), idade, fotos de exemplo, descrição e estrutura; ao enviar, o lugar entra na lista na hora com confete.

**Meu roteiro do fim de semana** (aba Favoritos) — Plano sábado/domingo montado a partir dos favoritos, com plano B coberto para chuva.

**Perfil da família** (avatar 🦊 no topo do Explorar) — Nome, idades das crianças, bairro base e interruptores de notificações, alerta de chuva e localização.

**Telas do app** (4ª aba) — Este levantamento dentro do próprio protótipo, com status de cada tela.

## Telas que faltavam — criadas na v3 (2027-01-01)

Todas as telas abaixo foram implementadas no protótipo seguindo o mesmo design system (paleta arco-íris, Fredoka + Plus Jakarta Sans, cards arredondados, pílulas e barra flutuante):

**Notificações** — Push de "chegou pracinha nova no seu bairro", lembrete do roteiro e alerta de chuva. Hoje só existem os interruptores no perfil.

**Avaliações e fotos dos pais** (detalhes → “Avaliar este lugar”) — Estrelas tocáveis, comentário e fotos de exemplo; a avaliação entra na lista na hora e atualiza a nota do parque.

**Galeria do parque** (detalhes → “Ver todas”) — Grade de fotos da comunidade com ampliação em tela cheia (lightbox).

**Modo dia de chuva** (botão no Mapa) — Previsão de 5 dias de POA, lista de lugares cobertos, filtro global “só cobertos” e chuva animada sobre o mapa.

**Compartilhar passeio** (detalhes → Compartilhar) — Tela com WhatsApp (mensagem pronta), copiar link, e-mail, compartilhar nativo e convite para outra família.

**Favoritos por coleção** — Listas nomeadas ("perto de casa", "dia de chuva", "aniversário") em vez de uma lista única.

**Busca por voz** (microfone 🎤 na busca) — Overlay “ouvindo...” com reconhecimento de voz em pt-BR quando disponível; sem permissão, demonstra com um parque de exemplo.

**Configurações e ajuda** — Conta, privacidade, suporte e "sobre" (o perfil cobre parte disso).

**Onboarding** — 3 telinhas de boas-vindas na primeira abertura (com “Pular”); pode rever pelo Perfil → “Rever boas-vindas”.

**Admin/curadoria** (Perfil → Curadoria) — Estatísticas (lugares, gratuitos, pendentes) e fila de sugestões com Aprovar (publica na lista com confete) ou Rejeitar. Sugestões do formulário entram na fila.

## Animações e interatividade da v2

Confete ao verificar lugares novos, jogar o dado e enviar sugestão; corações explodindo e brilhos ao favoritar e compartilhar; pins que caem com bounce; sol girando e nuvens à deriva no mapa; rota pontilhada animada; chuva sobre o mapa; dado rolando e escolhendo um passeio dos filtros atuais; puxar para atualizar com skeleton; bottom sheet arrastável; chips que balançam ao tocar; interruptores animados no perfil.

## Próximos passos sugeridos (após a v3)

1. Ligar backend real: conta, favoritos sincronizados e fotos enviadas pelos pais.
2. Clima real de POA no modo chuva (integração com serviço de previsão).
3. Push notifications reais e busca por voz em todos os aparelhos.
4. Painel de curadoria com login de equipe e trilha de auditoria dos dados externos.
5. Publicar nas lojas (Android/iOS) a partir deste protótipo.
