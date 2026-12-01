# Architecture: Fundação da plataforma (auth, perfis, auditoria, shell)

## Visão Geral

**Antes:** repositório só com `docs/` e `.claude/`. Nenhum código.

**Depois:** app Next.js único com as três camadas da ADR 0004 funcionando de ponta a ponta para um módulo real (Usuários e acessos), servindo de molde para todos os épicos seguintes.

```
Navegador
  │  cookie httpOnly (Better Auth)
  ▼
src/app ──────────────────────────────────────────────────────────────
  (auth)/login            → botão "Entrar com Google" → /api/auth/[...all]
  (app)/layout            → getActor() → shell (sidebar por perfil, seletor de BU)
  (app)/usuarios          → Server Component lê services.users.list(actor)
                            Server Actions: invite / updateAccess / deactivate / reactivate
  (app)/agentes/auditoria → services.audit.list(actor, filtros)
  │
  ▼
src/server/services (casos de uso) ───────────────────────────────────
  users.*, audit.list, access.activateOnFirstLogin
    1. Zod parse          2. authz.assert(actor, action, resource)
    3. withTransaction    4. src/domain/access (regras puras)
    5. repositories       6. audit.record(... { session })
    7. DTO filtrado
  │
  ├─ src/server/authz   matriz perfil × ação, escopo por BU
  ├─ src/server/audit   audit_events append-only + redaction
  ├─ src/server/repositories → src/server/db (Mongoose, cache global)
  └─ src/domain/access  status do perfil, invariantes (puro)

Better Auth (src/server/auth)
  Google provider (domínio restrito) ── databaseHooks.user.create.before
      → recusa se e-mail fora do domínio ou sem user_profiles invited/active
  databaseHooks.user.create.after / session.create.after
      → access.activateOnFirstLogin (invited → active, vincula authUserId, audita)
```

**Login:** Google → callback → hook verifica domínio + convite → cria usuário/sessão → ativa perfil (1º login) → `/`.
**Requisição autenticada:** `getActor()` lê a sessão Better Auth → carrega `user_profiles` por `authUserId` → recusa se `deactivated` → monta `Actor { userId, profileId, role, buIds, origin: 'screen', requestId }`.
**Seleção de BU:** cookie `buma_bu` com o id selecionado; validado contra `actor.buIds` a cada requisição (cookie inválido → primeira BU permitida). Só filtra a UI; a autorização nunca confia no cookie.

## Estrutura de Arquivos

Todos os arquivos são **novos**, exceto os marcados com *(modificar)*.

### Raiz
```
package.json                     # pnpm; scripts: dev, build, start, lint, typecheck, test, test:int, test:e2e, verify, db:seed, db:indexes
pnpm-lock.yaml
.npmrc                           # engine-strict=true
.nvmrc                           # Node LTS (22)
tsconfig.json                    # strict, noUncheckedIndexedAccess, paths @/* → src/*
next.config.ts
# Tailwind 4 via @tailwindcss/turbopack: sem postcss.config.mjs nem tailwind.config.ts; tokens em globals.css
components.json                  # shadcn/ui
eslint.config.mjs                # next + typescript-eslint + eslint-plugin-boundaries
.prettierrc
vitest.config.mts                # projetos: unit (src/**) e integration (tests/integration, tests/permissions)
playwright.config.ts
docker-compose.yml               # mongo:7 --replSet rs0 + healthcheck que roda rs.initiate()
.env.example
.gitignore                       # node_modules, .next, .env*, !.env.example, docs/.cortex/sessions-manifest.json, test-results
```

### src/app
```
src/app/layout.tsx               # html lang="pt-BR", fontes, Toaster (Sonner), tema escuro
src/app/globals.css              # tokens CSS do design-system.md (dark canônico)
src/app/(auth)/login/page.tsx    # botão Google + mensagem de erro por ?error=
src/app/(app)/layout.tsx         # getActor(); redirect /login sem sessão; AppShell
src/app/(app)/page.tsx           # redirect ao primeiro item de navegação permitido
src/app/(app)/usuarios/page.tsx
src/app/(app)/usuarios/actions.ts         # 'use server': inviteUser, updateUserAccess, deactivateUser, reactivateUser
src/app/(app)/agentes/auditoria/page.tsx  # searchParams: origin, from, to, cursor
src/app/(app)/actions.ts                  # 'use server': selectBu
src/app/api/auth/[...all]/route.ts        # toNextJsHandler(auth)
src/app/error.tsx                         # erro genérico pt-BR
src/app/not-found.tsx
src/proxy.ts                     # (Next 16: ex-middleware) só checa presença do cookie de sessão p/ redirect rápido; autorização real fica no servidor
```

### src/components
```
src/components/ui/*              # shadcn gerado: button, input, select, dialog, alert-dialog, table, badge, dropdown-menu, sonner, skeleton, label, form, checkbox, separator, tooltip
src/components/shell/app-shell.tsx
src/components/shell/sidebar.tsx         # itens vindos de nav-items filtrados por can()
src/components/shell/bu-selector.tsx     # 'use client'
src/components/shell/user-menu.tsx       # sair
src/components/users/users-table.tsx     # 'use client' (TanStack Table)
src/components/users/invite-user-dialog.tsx
src/components/users/edit-access-dialog.tsx
src/components/users/deactivate-user-dialog.tsx   # confirmação com impacto ("as sessões serão encerradas")
src/components/audit/audit-table.tsx
src/components/audit/audit-filters.tsx   # Todas / Tela / Agente + período
src/components/feedback/empty-state.tsx
src/components/feedback/status-badge.tsx # status com texto (cor nunca sozinha)
```

### src/domain (puro)
```
src/domain/shared/errors.ts      # DomainError { code, message, details }
src/domain/shared/ids.ts         # branded: UserProfileId, BusinessUnitId, AuthUserId
src/domain/access/roles.ts       # Role enum: general_director | bu_director | manager | viewer; ASSIGNABLE_ROLES
src/domain/access/profile.ts     # tipo UserProfile; transições invite/activate/updateAccess/deactivate/reactivate
src/domain/access/profile.test.ts
src/domain/access/invariants.ts  # última Diretoria geral; não desativar a si mesmo; bu_director exige ≥ 1 BU
src/domain/access/invariants.test.ts
src/domain/access/email.ts       # normalização e checagem de domínio
src/domain/access/email.test.ts
```

### src/server
```
src/server/env.ts                # Zod das variáveis; falha no boot se faltar
src/server/log.ts                # pino + redact (salary*, benefits*, costTerms, authorization, cookie)
src/server/request-context.ts    # requestId por requisição

src/server/db/connection.ts      # mongoose.connect com cache em globalThis
src/server/db/transaction.ts     # withTransaction(fn) → session.withTransaction
src/server/db/plugins/base.ts    # timestamps, version (optimistic concurrency), archivedAt
src/server/db/models/user-profile.ts     # coleção user_profiles
src/server/db/models/business-unit.ts    # coleção business_units (mínimo: name, slug, archivedAt)
src/server/db/models/audit-event.ts      # coleção audit_events (sem update/delete expostos)
src/server/db/indexes.ts         # syncIndexes de todos os models

src/server/repositories/user-profiles.ts
src/server/repositories/business-units.ts
src/server/repositories/audit-events.ts  # insert + list paginado por cursor (at desc, _id)

src/server/auth/auth.ts          # betterAuth({ mongodbAdapter, socialProviders.google, databaseHooks, session })
src/server/auth/invite-gate.ts   # lógica do hook user.create.before (usa domain/access/email + repo)
src/server/auth/get-actor.ts     # getActor() / requireActor()
src/server/auth/actor.ts         # tipo Actor

src/server/authz/actions.ts      # catálogo de ações (inclui módulos futuros)
src/server/authz/policy.ts       # matriz perfil × ação + regra de escopo por BU
src/server/authz/can.ts          # can() e assert() → DomainError('forbidden')
src/server/authz/nav.ts          # itens de navegação × ação exigida

src/server/audit/record.ts       # record(actor, action, entity, before, after, { session, buId })
src/server/audit/redact.ts       # mascara campos sensíveis em before/after

src/server/services/users.ts     # list, invite, updateAccess, deactivate, reactivate
src/server/services/access.ts    # activateOnFirstLogin, revokeSessions
src/server/services/audit.ts     # list (escopo por perfil)
src/server/services/business-units.ts    # listForActor
src/server/services/dto/user-profile.ts  # toUserProfileDTO(actor, profile)
src/server/services/dto/audit-event.ts
src/server/services/errors.ts    # DomainError → mensagem pt-BR (mapa por code)
```

### scripts e testes
```
scripts/seed.ts                  # idempotente: BU Heineken + user_profiles general_director (BOOTSTRAP_ADMIN_EMAIL, invited)
scripts/indexes.ts               # pnpm db:indexes

tests/setup/global-mongo.ts      # MongoMemoryReplSet compartilhado (globalSetup do Vitest)
tests/setup/factories.ts         # actor(), profile(), bu()
tests/integration/users.service.test.ts      # cada escrita grava auditoria; rollback se auditoria falhar; conflict por version
tests/integration/invite-gate.test.ts        # domínio errado, sem convite, desativado, convite válido
tests/integration/activate-first-login.test.ts
tests/integration/audit.service.test.ts      # escopo DG vs Diretor da BU; filtros; paginação
tests/permissions/matrix.test.ts             # 8 permissões × 4 perfis = tabela de permissoes-auditoria.md
tests/permissions/users-actions.test.ts      # cada Server Action × cada perfil; forbidden não revela existência
tests/e2e/fixtures/session.ts                # cria sessão via API interna do Better Auth (só NODE_ENV=test)
tests/e2e/auth.spec.ts           # sem sessão → /login; desativado → /login com mensagem
tests/e2e/users.spec.ts          # DG convida, edita, desativa; Diretor da BU não vê "Usuários"
tests/e2e/audit.spec.ts          # evento aparece após convite; filtro Tela
```

### Docs *(modificar)*
```
docs/technical-context/CONTRIBUTING.md   # setup real (pnpm, docker compose, seed), pnpm verify no checklist, CI "ainda não"
docs/technical-context/CODEBASE_GUIDE.md # coleção user_profiles; campo buId em audit_events
```

### Coleções criadas
| Coleção | Campos principais | Índices |
|---|---|---|
| `user_profiles` | `email` (lower), `authUserId?`, `name?`, `role`, `buIds[]`, `status` (`invited`/`active`/`deactivated`), `invitedBy`, `invitedAt`, `activatedAt?`, `archivedAt?`, `version` | `email` único; `authUserId` único esparso; `status` |
| `business_units` | `name`, `slug`, `archivedAt?`, `version` | `slug` único |
| `audit_events` | `at`, `actorId`, `origin`, `mcpClient?`, `action`, `entity`, `entityId`, `buId?`, `before`, `after`, `requestId`, `idempotencyKey?` | `(at desc)`; `(buId, at desc)`; `(origin, at desc)`; `(actorId, at desc)` |
| Better Auth | `user`, `session`, `account`, `verification` | gerenciados pela lib |

## ADRs Aplicáveis

ADR LOOKUP [Strategy Fase 3] via INDEX (`.cortex-index.json`):

| ADR | Título | Regra específica aplicada aqui |
|---|---|---|
| ADR-001 | Next.js full-stack em app único | App único; separação `src/app` / `src/domain` / `src/server` por pastas, verificada por lint |
| ADR-002 | MongoDB Atlas + Mongoose com transações | Replica set em dev e teste; `withTransaction` em toda escrita (perfil + auditoria); referências validadas no serviço (`buIds` existem) |
| ADR-004 | Domínio puro + camada de serviços | `src/domain/access` sem I/O; Server Actions e Server Components só chamam `src/server/services`; DTOs filtrados |
| ADR-005 *(emendada)* | Better Auth: Google SSO, OAuth 2.1 para MCP | Google restrito ao domínio + convite; adapter MongoDB; perfil/BUs em `user_profiles`, carregados a cada requisição; **sem 2FA**; versão fixada exata; plugin OAuth/MCP fica para a Fase 5 |
| ADR-007 | AWS Amplify Hosting | Não há deploy, mas o código já respeita o runtime alvo: conexão Mongoose em cache global, nada longo síncrono, segredos só por env |
| ADR-008 | Versionamento e congelamento | "Nada é apagado": desativar = `status`/`archivedAt`, reversível |
| ADR-009 | Permissões no servidor + auditoria | `can(actor, action, resource)` declarativo com escopo por BU; `audit_events` append-only na mesma transação; `before/after` com redaction. **Extensão:** campo `buId?` em `audit_events` para escopar a consulta do Diretor da BU |

Não se aplicam diretamente: ADR-003 (money → épico de cadastros), ADR-006 (MCP → Fase 5), ADR-010 (precificação).

## Dependências Externas

| Variável | Formato | Exemplo |
|---|---|---|
| `MONGODB_URI` | URI MongoDB com replica set | `mongodb://localhost:27017/buma?replicaSet=rs0` |
| `BETTER_AUTH_SECRET` | string aleatória ≥ 32 bytes (base64) | `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | URL base do app | `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` | client id OAuth Google (Web) | `xxxx.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | secret OAuth Google | — |
| `ALLOWED_GOOGLE_DOMAIN` | domínio sem `@` | `squadfy.com.br` |
| `BOOTSTRAP_ADMIN_EMAIL` | e-mail do domínio; usado só pelo seed | `diretoria@squadfy.com.br` |

| Serviço | Endpoint / configuração |
|---|---|
| Google OAuth | Redirect URI `{BETTER_AUTH_URL}/api/auth/callback/google`; escopos `openid email profile` |
| MongoDB local | `docker compose up -d` → `localhost:27017`, replica set `rs0` |
| MongoDB em testes | `mongodb-memory-server` (`MongoMemoryReplSet`), sem rede |

Dependências npm principais (versões exatas fixadas na implementação): `next`, `react`, `react-dom`, `typescript`, `better-auth`, `mongoose`, `mongodb`, `zod`, `pino`, `tailwindcss`, `@tanstack/react-table`, `sonner`, `lucide-react`, `server-only`; dev: `vitest`, `mongodb-memory-server`, `@playwright/test`, `eslint`, `eslint-plugin-boundaries`, `typescript-eslint`, `prettier`, `tsx`.

## Trade-offs e Alternativas

1. **Sem 2FA no app** (emenda da ADR 0005). Ganho: login de um clique, nada para configurar. Custo: proteção do login depende só da conta Google, com salário no banco (LGPD). Mitigação fora do código: ativar 2-Step Verification no Workspace. Alternativas descartadas: TOTP no app; 2FA delegado e documentado.
2. **Convite como perfil `invited` + hook de criação do Better Auth** vs. coleção `invitations` ou bloqueio em middleware. Escolhido por ter uma única fonte de estado e impedir que contas sem convite existam. Risco: API de `databaseHooks` muda entre versões — mitigado com versão exata e teste de integração do gate.
3. **Auditoria explícita no serviço** vs. hooks do Mongoose. O serviço é o único lugar que conhece `actor` e origem; o custo é disciplina, coberto por teste de integração que falha se uma escrita não gerar evento.
4. **Matriz de permissões completa declarada agora** (inclusive ações de propostas, NF etc.) vs. só as ações deste épico. Antecipa a revisão da matriz com o negócio e dá um teste-tabela único; custo: ações declaradas sem uso até os próximos épicos.
5. **Sem CI**: verificações só valem se rodadas localmente. Mitigação: `pnpm verify` único e exigido no checklist do PR até o épico de CI/deploy.
6. **E2E com sessão criada por fixture** em vez de automatizar o login Google. Não testa o consent real do Google (coberto por teste manual documentado), mas cobre o restante do fluxo de forma determinística.
7. **`business_units` só leitura + seed** vs. CRUD de BU já aqui. O CRUD pertence ao épico de cadastros; aqui só precisamos de BUs para escopo e seletor.
8. **Next 16 (ajuste da spec em 30/11/2026, Execution):** `middleware.ts` virou `proxy.ts`; `cacheComponents` desligado para não cachear sessão (ADR-005); Tailwind 4 sem arquivos de config.

## Verificação de Consistência

Comparado item a item em 30/11/2026 (Strategy Mode, perfil Tech Lead):

| context.md | architecture.md |
|---|---|
| Escopo 1 — scaffold, pnpm, Tailwind/shadcn, tokens, fontes | Raiz + `src/app/layout.tsx`, `globals.css`, `components/ui` |
| Escopo 2 — camadas + boundaries + server-only | `eslint.config.mjs`; árvore `src/domain`, `src/server` |
| Escopo 3 — Mongoose, transação, versão, replSet | `src/server/db/*`, `docker-compose.yml` |
| Escopo 4 — Better Auth Google, convite, sem 2FA | `src/server/auth/*`, `api/auth/[...all]` |
| Escopo 5 — `user_profiles`, `getActor()` | model `user-profile.ts`, `get-actor.ts` |
| Escopo 6 — matriz completa, escopo por BU | `src/server/authz/*`, `tests/permissions/matrix.test.ts` |
| Escopo 7 — auditoria + redaction | `src/server/audit/*`, model `audit-event.ts` |
| Escopo 8 — BU mínima + seed | model `business-unit.ts`, `scripts/seed.ts` |
| Escopo 9 — Login, shell, Usuários, Auditoria | `(auth)/login`, `(app)/layout`, `usuarios/*`, `agentes/auditoria`, `components/shell|users|audit` |
| Escopo 10 — DomainError + pt-BR | `domain/shared/errors.ts`, `services/errors.ts` |
| Escopo 11 — pino com redaction | `src/server/log.ts` |
| Escopo 12 — Vitest, Playwright, `pnpm verify` | `vitest.config.ts`, `playwright.config.ts`, `tests/**`, scripts |
| Escopo 13 — `.env.example`, `.gitignore`, CONTRIBUTING | Raiz + Docs *(modificar)* |
| Regras 1–5 (login, convite, ativação, desativação, perfil por requisição) | `invite-gate.ts`, `access.ts`, `get-actor.ts`; testes `invite-gate`, `activate-first-login`, `auth.spec` |
| Regras 6–9, 13 (gestão de usuários, invariantes, nada apagado, conflict) | `domain/access/*`, `services/users.ts`; testes de domínio e `users.service` |
| Regras 10–12 (auditoria, escopo, forbidden) | `audit/record.ts`, `services/audit.ts`; testes `audit.service`, `users-actions` |
| Regras 14–15 (matriz, sidebar) | `authz/policy.ts`, `authz/nav.ts`, `sidebar.tsx` |
| Excluídos (2FA, deploy, CI, money, cadastros, MCP, exports, jobs) | Nenhum arquivo correspondente na estrutura ✓ |
| Dependências externas | Mesmas 7 variáveis + Google OAuth + Mongo replSet nos dois arquivos ✓ |

✅ Alinhados. Assinado: Strategy Mode · Tech Lead · 30/11/2026.
