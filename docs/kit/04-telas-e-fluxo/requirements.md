# Requisitos — Brinca POA (protótipo)

- Moldura mobile com palco de apresentação do design system.
- Aba Explorar: saudação, botão "Verificar lugares novos" (bottom sheet com progresso que adiciona 2 locais NOVO), busca textual, seletor de bairro, filtros pílula (Todos, Gratuitos, Pagos, Ar Livre, Adaptados, Estacionamento), cards com capa gradiente+emoji, badge preço, idade, avaliação, bairro.
- Aba Mapa: mapa estilizado de POA com Lago Guaíba, pins pulsantes verde/amarelo com emoji, mini-card flutuante com atalho para detalhes, legenda.
- Aba Favoritos: lista dos salvos, estado vazio amigável, badge contador coral na barra inferior.
- Detalhes: capa vibrante, descrição, faixa etária, avaliação, endereço, horário, valores, checklist de estrutura (banheiro/fraldário, cercada, sombra, adaptados, estacionamento, coberto), botões "Como chegar" e "Favoritar".
- Dados fictícios realistas de Porto Alegre (Redenção, Parcão, Germânia, Orla, Parque Marinha, pracinhas e espaços pagos).
- Sem backend: estado em memória + localStorage.

## v2 — animações, interatividade e novas telas (2027-01-01)
- Confete, corações e brilhos; pins com bounce; sol/nuvens no mapa; rota pontilhada; chuva para lugares cobertos.
- Dado da sorte; filtro por idade; ordenação; pull-to-refresh com skeleton; bottom sheet arrastável.
- Novas telas protótipo: Sugerir um lugar (+), Roteiro do fim de semana, Perfil da família (avatar), aba Telas com roadmap.
- Levantamento completo em LEVANTAMENTO_TELAS.md.

## v3 — todas as telas do levantamento (2027-01-01)
- Onboarding (3 telinhas), Notificações (sino+badge), Avaliar lugar, Galeria+lightbox, Modo chuva (clima 5 dias + filtro + chuva no mapa), Compartilhar (WhatsApp/link/e-mail/nativo), Coleções de favoritos, Busca por voz, Configurações/FAQ, Painel de curadoria com fila de aprovação.
