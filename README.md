# 🎡 Brinca POA

Parques, pracinhas e espaços infantis de Porto Alegre, bairro a bairro.

| Pasta | Conteúdo |
|---|---|
| `apps/mobile` | Aplicativo Android (Expo) |
| `apps/api` | API (Hono) publicada na Vercel, banco Neon |
| `packages/shared` | Contratos e regras usados pelos dois |
| `docs/kit` | Kit original de produto e design. Os lugares do kit são fictícios |

## Desenvolver

Requer Node 22 ou superior.

```bash
npm install
cp apps/api/.env.example apps/api/.env.local   # preencha DATABASE_URL
npm run dev -w @brinca/api
npm run lint && npm run typecheck
```

Os testes da API apagam dados e só aceitam um Postgres local:

```bash
docker run -d --name brinca-test -p 127.0.0.1:55432:5432 --tmpfs /var/lib/postgresql -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=brinca_test postgres:18 -c fsync=off
npm test
```

## Banco

Altere `apps/api/src/db/schema.ts`, gere a migração com `npm run db:generate -w @brinca/api`, revise o SQL e aplique com `npm run db:migrate -w @brinca/api`. O deploy não aplica migrações.

## Curadoria e coleta

Toda segunda-feira a Vercel chama `/cron/discovery`, que busca os lugares e os **publica direto no aplicativo**, sem aprovação manual:

| Fonte | O que traz | Chave |
|---|---|---|
| OpenStreetMap | Parques e praças públicas com parquinho mapeado | Não precisa |
| Firecrawl (provedor `firecrawl-maps`) | Espaços pagos, com endereço e horário; 60 créditos por execução | `FIRECRAWL_API_KEY` |

Buffets, lojas, escolas, lugares fechados e cadastros com menos de 5 avaliações são descartados. Preço e idade ficam como "não informado" quando a fonte não traz.

A página `/curadoria` é opcional e serve para corrigir ou retirar um lugar. O acesso usa o valor de `CURATOR_TOKEN`. A coleta não desfaz o que foi corrigido ou retirado ali.

Os dados do OpenStreetMap são © dos colaboradores (licença ODbL), e o crédito precisa continuar visível no app.

## Contas e comunidade

O app pede o login do Google, e a API confere o token e devolve uma sessão própria (o banco guarda só o hash). Para ligar o login, crie dois clientes OAuth no mesmo projeto do Google Cloud:

1. **Web**: o ID vai em `GOOGLE_WEB_CLIENT_ID`, na Vercel e nas variáveis do GitHub. Ele não é secreto.
2. **Android**: pacote `br.com.brincapoa.app` e o SHA-1 do certificado de assinatura. O ID não é usado em lugar nenhum, mas sem ele o Google recusa o login.

Na tela de consentimento, a política de privacidade é `/privacidade`, na API. `PRIVACY_CONTACT` mostra um contato nela.

Sugestões de lugares são publicadas na hora, depois de conferir o endereço no OpenStreetMap, com limite de 3 por dia. Avaliações e lugares sugeridos saem do ar com 3 denúncias de pessoas diferentes.

## Fotos

O aparelho procura rostos na foto antes do envio (ML Kit, em `apps/mobile/modules/face-check`) e recusa as que têm algum. A API confere que é um JPEG, remove a localização e os outros metadados e guarda no próprio banco (tabela `photos`). Limite de 10 envios por dia; três denúncias apagam a foto.

As fotos podem ocupar até 300 MB (`MAX_TOTAL_BYTES`, em `apps/api/src/photos/routes.ts`), para nunca encherem o banco e pararem o resto do app. Ao chegar no limite, só o envio de fotos é recusado.

A verificação é feita no aplicativo: quem chamar a API por fora dele, com uma conta, consegue pular essa etapa. Nesse caso, restam as denúncias.

## Lembrete do roteiro

É agendado no próprio aparelho, sem Firebase: sexta às 18h ou, se já passou, sábado às 8h. O Android pode atrasar alguns minutos.

## Avisos

A central de avisos (`packages/shared/src/notices.ts`) é montada no aparelho, com o que o app já carregou: lugares publicados depois da primeira abertura, chuva prevista e roteiro salvo. Não envia notificações com o app fechado; só o lembrete do roteiro faz isso.

## Previsão do tempo

`/weather` consulta o [Open-Meteo](https://open-meteo.com) para o centro de Porto Alegre, sem chave e com cache de meia hora. O acesso gratuito é para uso não comercial, e o crédito precisa continuar visível no app.

## Percurso no emulador

O workflow **Percurso no emulador** abre o app com os lugares fictícios do kit, passa pelas telas e guarda as capturas em *Artifacts*.

## APK

O workflow **APK Android** compila, assina e confere o APK. Baixe em *Actions → APK Android → execução → Artifacts*. Uma tag `v*` também cria um Release.

| Nome no GitHub | Tipo |
|---|---|
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` | Secrets |
| `API_URL`, `ANDROID_CERT_SHA256`, `GOOGLE_WEB_CLIENT_ID` | Variables |

A chave de assinatura nunca pode mudar: com outra chave, o Android recusa a atualização.
