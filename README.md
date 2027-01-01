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

A página `/curadoria` da API lista os lugares aguardando revisão. O acesso usa o valor de `CURATOR_TOKEN`. Nada aparece no aplicativo sem ser publicado ali.

Toda segunda-feira a Vercel chama `/cron/discovery`, que procura lugares e os coloca na fila. A busca só funciona com `FIRECRAWL_API_KEY` configurada e lê no máximo 12 páginas por execução.

Coordenadas vêm do OpenStreetMap (© colaboradores, licença ODbL).

## Percurso no emulador

O workflow **Percurso no emulador** abre o app com os lugares fictícios do kit, passa pelas telas e guarda as capturas em *Artifacts*.

## APK

O workflow **APK Android** compila, assina e confere o APK. Baixe em *Actions → APK Android → execução → Artifacts*. Uma tag `v*` também cria um Release.

| Nome no GitHub | Tipo |
|---|---|
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` | Secrets |
| `API_URL`, `ANDROID_CERT_SHA256` | Variables |

A chave de assinatura nunca pode mudar: com outra chave, o Android recusa a atualização.
