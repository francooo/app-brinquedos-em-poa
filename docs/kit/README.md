# 🎡 Brinca POA — Kit Completo do Aplicativo

**Protótipo mobile interativo · Porto Alegre/RS · Janeiro de 2027**

Este ZIP reúne tudo o que foi definido para o Brinca POA: documento de produto original, design system detalhado (com tokens prontos para código), fluxo completo de telas e jornadas, inventário de ícones e elementos, imagens do protótipo e o código do protótipo navegável.

## Como usar este kit

| Pasta | Conteúdo | Para quem |
|---|---|---|
| `01-documento-original-produto/` | Documento de produto enviado pelo cliente (pesquisa de mercado, diferenciais, design system v1) | Produto / stakeholders |
| `02-design-system/` | Design System detalhado v2/v3 (paleta alegre atual), tokens JSON/CSS/Tailwind, tipografia, componentes, animações | Design / Dev front |
| `03-fluxo-ux/` | Mapa de telas, jornadas do usuário, diagrama de fluxo (Mermaid), regras de negócio e estados | UX / Produto / Dev |
| `04-telas-e-fluxo/` | Levantamento tela a tela (o que está pronto, protótipo ou a ligar no backend), requirements e arquitetura | Todos |
| `05-prototipo/` | `index.html` único e autossuficiente do protótipo navegável (abre no navegador, sem servidor) | Testar fluxos |
| `06-icones-e-elementos/` | Ícones SVG de interface, emojis de capa/pin, badges, gradientes e especificação de cada elemento | Design / Dev |
| `07-imagens/` | Ícone do app, screenshots do protótipo e folha de paleta/gradientes | Marketing / Lojas |
| `08-dados/` | Base de dados ilustrativa dos 14 lugares de POA (JSON + CSV) usada no protótipo | Dev / Conteúdo |

## Status em uma frase
O protótipo já navega por **todas as telas** (Explorar, Mapa, Detalhes, Favoritos, Onboarding, Notificações, Avaliar, Galeria, Modo Chuva, Compartilhar, Coleções, Busca por voz, Sugerir, Roteiro, Perfil, Configurações, Curadoria e Telas). O que falta para produção é **backend real**: conta, fotos enviadas, clima real, push e publicação nas lojas — detalhado em `03-fluxo-ux/FLUXO_E_REGRAS.md`.

## Abrir o protótipo
Abra `05-prototipo/index.html` em qualquer navegador (duplo clique). Não precisa de internet para a estrutura — as fontes Fredoka/Plus Jakarta Sans vêm do Google Fonts quando há rede; sem rede, usa a fonte do sistema.
