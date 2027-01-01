# 🧭 Brinca POA — Fluxo do Aplicativo e Regras

## 1. Mapa de telas (arquitetura da informação)
Barra inferior flutuante com **4 abas** no protótipo atual: **Explorar · Mapa · Telas · Favoritos** (badge coral com a contagem de favoritos). Telas secundárias abrem por cima (deslizam da direita) e voltam com o botão ‹.

```
Onboarding (1ª abertura, 3 telinhas, Pular)
└─ Explorar (feed)
   ├─ Verificar lugares novos → bottom sheet (progresso) → +2 lugares NOVO!
   ├─ Busca textual + 🎤 voz → filtra a lista
   ├─ Bairro / tipo / idade / ordenação / modo chuva → filtra a lista
   ├─ 🎲 Dado da sorte → abre o parque sorteado
   ├─ FAB + → Sugerir um lugar → (lista na hora + fila da curadoria)
   ├─ 🔔 Notificações → avisos que levam às telas
   ├─ 🦊 Perfil da família → idades, bairro base, alertas
   │   ├─ ⚙️ Configurações e ajuda (FAQ)
   │   ├─ 🛠️ Curadoria (aprovar/rejeitar sugestões)
   │   └─ 🎡 Rever boas-vindas (onboarding)
   ├─ Card / Mapa (pin) → Detalhes do parque
   │   ├─ Como chegar → Mapa com rota pontilhada (+ Google Maps)
   │   ├─ Favoritar → badge na barra + coleções
   │   ├─ Compartilhar → WhatsApp / link / e-mail / nativo
   │   ├─ 📸 Galeria → lightbox
   │   └─ ⭐ Avaliar → estrelas + texto + fotos → entra na lista
   └─ Puxar para atualizar → skeleton → lista atualizada
Mapa → pins → mini-card → Detalhes · 🌦️ Modo chuva (clima 5 dias + só cobertos)
Favoritos → coleções (Todas/Perto/Chuva/Aniversário/Natureza) → 🗓️ Roteiro do fim de semana
Telas → este levantamento dentro do app
```

## 2. Jornadas principais
1. **Descobrir um passeio:** Explorar → filtrar por bairro/tipo/idade → card (preço+idade+nota) → Detalhes → Como chegar.
2. **Dia de chuva:** Mapa → Modo dia de chuva → previsão POA → lista de cobertos → rota.
3. **Não sei onde ir:** 🎲 Dado da sorte (respeita os filtros ativos) → parque sorteado → Detalhes.
4. **Salvar para depois:** coração no card/detalhe → Favoritos → coleção → Roteiro do fim de semana.
5. **Lugar novo:** Verificar lugares novos → sheet em 3 etapas → confete → 2 lugares NOVO! no topo.
6. **Comunidade:** FAB + → Sugerir um lugar → entra na lista; cópia vai para a fila da Curadoria aprovar/publicar.
7. **Confiar:** Detalhes → galeria + avaliações de famílias → avaliar (estrela+texto+foto) atualiza a nota.
8. **Convidar:** Compartilhar → WhatsApp com mensagem pronta (nome, endereço, preço).
9. **Primeira vez:** Onboarding (3 telinhas) → Explorar. Rever pelo Perfil.

## 3. Diagrama (Mermaid)
```mermaid
flowchart TD
  OB[Onboarding] --> EX[Explorar]
  EX -->|Verificar novos| VS[Bottom sheet 3 etapas]
  VS --> EX
  EX -->|card/pin| DT[Detalhes do parque]
  EX -->|🎲| DT
  EX -->|🎤 voz / busca| EX
  EX -->|+ Sugerir| SG[Sugerir um lugar]
  SG -->|enviar| EX
  SG --> CU[Curadoria]
  DT -->|Como chegar| MP[Mapa + rota]
  DT -->|Compartilhar| SH[WhatsApp/Link/E-mail]
  DT -->|Avaliar| AV[Avaliar ⭐]
  DT -->|Galeria| GA[Lightbox]
  MP -->|Modo chuva| WC[Clima 5 dias + cobertos]
  EX -->|♥| FV[Favoritos + Coleções]
  FV --> RT[Roteiro do fim de semana]
  EX -->|🔔| NT[Notificações]
  EX -->|🦊| PF[Perfil]
  PF --> CF[Configurações/FAQ]
  PF --> CU
```

## 4. Regras de negócio (extraídas do protótipo)
- **Preço manda no card:** gratuito = verde; pago = amarelo/laranja com valor ("Pago · R$ 49").
- **Idade visível sempre** no card e no detalhe; filtro por faixa (0–2, 3–5, 6–9, 10+) cruza as faixas declaradas.
- **Favoritos persistem** no aparelho (localStorage no protótipo; conta/sync no app final) e alimentam badge, coleções e roteiro.
- **Verificar lugares novos** é idempotente no protótipo: roda uma vez e adiciona os 2 lugares; depois avisa "tudo atualizado".
- **Curadoria:** sugestão da comunidade aparece na lista (NOVO!) e na fila interna; aprovar publica de novo com confete.
- **Avaliação do usuário** entra no topo da lista do parque e recalcula a nota média exibida.
- **Modo chuva** é global: filtra a lista para cobertos, mostra chuva no mapa e muda a rota para o destino coberto.
- **Dado da sorte** sorteia apenas entre os lugares dos filtros atuais; sem resultados, avisa sem travar.

## 5. Estados vazios e feedback
- Sem resultados: 🧸 "Nada por aqui... ainda!" + dica de limpar filtros.
- Favoritos vazio: 🧸 + botão Explorar. Coleção vazia: 🧺 + dica.
- Atualizando: skeleton rosado por ~1.3s. Erro/voz indisponível: demonstra com exemplo e avisa no toast.

## 6. O que falta para produção (fora do protótipo)
Backend/conta, sync de favoritos, upload real de fotos, clima real (serviço de previsão), push notifications, reconhecimento de voz em todos os aparelhos, login da equipe na curadoria, integração com a descoberta automática em segundo plano (o botão amigável continua o mesmo), acessibilidade auditada (VoiceOver/TalkBack) e publicação nas lojas.
