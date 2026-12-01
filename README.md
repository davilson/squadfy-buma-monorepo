# BU Manager

Ferramenta interna da Squadfy para gestão das unidades de negócio (BUs): cadastros, precificação de propostas, alocação de pessoas, projetos, faturamento e realizado, com a mesma camada de serviços atendendo a tela e agentes via MCP.

> **Estado atual:** épico 001 (fundação da plataforma) implementado: login Google por convite, perfis e permissões, auditoria e as telas Usuários e acessos e Auditoria. Os módulos financeiros vêm nos próximos épicos. Veja o [CHANGELOG](CHANGELOG.md).

## Stack

- **Next.js 16** (App Router, React 19, TypeScript `strict`) em app único full-stack ([ADR 0001](docs/technical-context/adr/0001-nextjs-full-stack-app-unico.md))
- **MongoDB + Mongoose** com transações (replica set) ([ADR 0002](docs/technical-context/adr/0002-mongodb-atlas-mongoose.md))
- **Better Auth** com Google Workspace, acesso só por convite ([ADR 0005](docs/technical-context/adr/0005-better-auth-sso-2fa-oauth.md))
- **Tailwind CSS 4 + shadcn/ui**, Zod, pino
- **Vitest** (unidade, integração com `mongodb-memory-server`, permissões) e **Playwright** (E2E)
- Hosting planejado no AWS Amplify ([ADR 0007](docs/technical-context/adr/0007-aws-amplify-hosting.md))

## Quickstart

Pré-requisitos: Node.js 22+ (`.nvmrc`), pnpm 10 e Docker.

```bash
cp .env.example .env.local   # preencha GOOGLE_CLIENT_ID/SECRET e BOOTSTRAP_ADMIN_EMAIL; BETTER_AUTH_SECRET: openssl rand -base64 32
pnpm install
pnpm db:up                   # Mongo 7 em replica set (Docker)
pnpm db:seed                 # BU de exemplo + convite da primeira Diretoria geral
pnpm dev                     # Mongo + Next em http://localhost:3000; Ctrl+C derruba os dois
```

Entre com a conta Google informada em `BOOTSTRAP_ADMIN_EMAIL` (precisa ser do domínio `ALLOWED_GOOGLE_DOMAIN`). Detalhes, como o redirect do OAuth e o teste manual do login, estão em [CONTRIBUTING.md](docs/technical-context/CONTRIBUTING.md#setup-local).

## Scripts

| Script | O que faz |
|---|---|
| `pnpm dev` | Sobe o Mongo (`db:up`) e o `next dev`; no Ctrl+C roda `db:down` |
| `pnpm dev:app` | Só o `next dev` (Mongo já de pé) |
| `pnpm db:up` | `docker compose up -d --wait` (Mongo em replica set `rs0`) |
| `pnpm db:down` | Para o Mongo, mantendo o volume de dados |
| `pnpm db:reset` | Remove o container **e** o volume (apaga a base local) |
| `pnpm db:seed` | Seed idempotente (`scripts/seed.ts`, lê `.env.local`) |
| `pnpm db:indexes` | Sincroniza os índices declarados nos schemas (`scripts/indexes.ts`) |
| `pnpm build` / `pnpm start` | Build e servidor de produção do Next |
| `pnpm lint` | ESLint (inclui fronteiras entre camadas com `eslint-plugin-boundaries`) |
| `pnpm typecheck` | `next typegen` + `tsc --noEmit` |
| `pnpm format` | Prettier em todo o repositório |
| `pnpm test` | Vitest: unidade + integração + permissões |
| `pnpm test:unit` / `pnpm test:int` | Só o projeto `unit` / `integration` do Vitest |
| `pnpm test:e2e` | Playwright (sobe Mongo em memória e um `next dev` isolado; primeira vez: `pnpm exec playwright install chromium`) |
| `pnpm verify` | `lint` + `typecheck` + `test` (obrigatório antes do PR) |

## Documentação

- [CONTRIBUTING.md](docs/technical-context/CONTRIBUTING.md): setup local, testes, fluxo de PR e deploy
- [CODEBASE_GUIDE.md](docs/technical-context/CODEBASE_GUIDE.md): estrutura de diretórios, regras de dependência e coleções
- [ADRs](docs/technical-context/adr/README.md): decisões de arquitetura
- [Regras críticas](docs/technical-context/briefing/critical-rules.md): dinheiro em centavos, domínio puro, permissão no servidor, auditoria
- [Contexto técnico](docs/technical-context/index.md) e [de negócio](docs/business-context/index.md)
