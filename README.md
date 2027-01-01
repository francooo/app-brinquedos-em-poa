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

## Percurso no emulador

O workflow **Percurso no emulador** abre o app com os lugares fictícios do kit, passa pelas telas e guarda as capturas em *Artifacts*.

## APK

O workflow **APK Android** compila, assina e confere o APK. Baixe em *Actions → APK Android → execução → Artifacts*. Uma tag `v*` também cria um Release.

| Nome no GitHub | Tipo |
|---|---|
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` | Secrets |
| `API_URL`, `ANDROID_CERT_SHA256` | Variables |

A chave de assinatura nunca pode mudar: com outra chave, o Android recusa a atualização.
