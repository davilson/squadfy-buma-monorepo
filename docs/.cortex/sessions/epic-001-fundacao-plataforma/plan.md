# Plan: epic-001-fundacao-plataforma

> Gerado pelo Execution Mode (Tech Lead) em 30/11/2026 a partir de `architecture.md`.
> Modo solo: `design-spec` e `design-qa` dispensados (telas seguem `docs/design-context/` global).
> Cada fase só vira ✓ com GATE VERDE (lint + typecheck + testes; build a partir da Fase 1).

## Fase 1 — Scaffold e toolchain
Arquivos: `package.json`, `pnpm-lock.yaml`, `.npmrc`, `.nvmrc`, `tsconfig.json`, `next.config.ts`, `components.json`, `eslint.config.mjs`, `.prettierrc`, `vitest.config.mts`, `playwright.config.ts`, `docker-compose.yml`, `.env.example`, `.gitignore`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/components/ui/*`
Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test n/a

## Fase 2 — Domínio de acesso (puro)
Arquivos: `src/domain/shared/errors.ts`, `src/domain/shared/ids.ts`, `src/domain/access/roles.ts`, `src/domain/access/profile.ts`, `src/domain/access/profile.test.ts`, `src/domain/access/invariants.ts`, `src/domain/access/invariants.test.ts`, `src/domain/access/email.ts`, `src/domain/access/email.test.ts`
Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (31)

## Fase 3 — Infra de servidor: env, log, banco, auditoria, autorização
Arquivos: `src/server/env.ts`, `src/server/repositories/errors.ts` *(extra)*, `tests/setup/global-mongo.ts` *(extra)*, `tests/setup/env.ts` *(extra)*, `tests/setup/server-only-stub.ts` *(extra)*, `tests/integration/db.test.ts` *(extra)*, `src/server/log.ts`, `src/server/request-context.ts`, `src/server/db/connection.ts`, `src/server/db/transaction.ts`, `src/server/db/plugins/base.ts`, `src/server/db/models/user-profile.ts`, `src/server/db/models/business-unit.ts`, `src/server/db/models/audit-event.ts`, `src/server/db/indexes.ts`, `src/server/repositories/user-profiles.ts`, `src/server/repositories/business-units.ts`, `src/server/repositories/audit-events.ts`, `src/server/audit/record.ts`, `src/server/audit/redact.ts`, `src/server/authz/actions.ts`, `src/server/authz/policy.ts`, `src/server/authz/can.ts`, `src/server/authz/nav.ts`, `src/server/auth/actor.ts`, `tests/setup/factories.ts`, `tests/permissions/matrix.test.ts`
Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (79)

## Fase 4 — Auth e serviços
Arquivos: `src/server/repositories/auth-sessions.ts` *(extra)*, `src/server/auth/auth.ts`, `src/server/auth/invite-gate.ts`, `src/server/auth/get-actor.ts`, `src/server/services/users.ts`, `src/server/services/access.ts`, `src/server/services/audit.ts`, `src/server/services/business-units.ts`, `src/server/services/dto/user-profile.ts`, `src/server/services/dto/audit-event.ts`, `src/server/services/errors.ts`, `tests/integration/users.service.test.ts`, `tests/integration/invite-gate.test.ts`, `tests/integration/activate-first-login.test.ts`, `tests/integration/audit.service.test.ts`
Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (101)

## Fase 5 — Telas, Server Actions e shell
Arquivos: `src/app/(auth)/login/page.tsx`, `src/app/(app)/layout.tsx`, `src/app/(app)/page.tsx`, `src/app/(app)/actions.ts`, `src/app/(app)/usuarios/page.tsx`, `src/app/(app)/usuarios/actions.ts`, `src/app/(app)/agentes/auditoria/page.tsx`, `src/app/api/auth/[...all]/route.ts`, `src/proxy.ts`, `src/components/shell/app-shell.tsx`, `src/components/shell/sidebar.tsx`, `src/components/shell/bu-selector.tsx`, `src/components/shell/user-menu.tsx`, `src/components/users/users-table.tsx`, `src/components/users/invite-user-dialog.tsx`, `src/components/users/edit-access-dialog.tsx`, `src/components/users/deactivate-user-dialog.tsx`, `src/components/audit/audit-table.tsx`, `src/components/audit/audit-filters.tsx`, `src/components/feedback/empty-state.tsx`, `src/components/feedback/status-badge.tsx`, `tests/permissions/users-actions.test.ts`, `src/app/(auth)/login/google-sign-in-button.tsx` *(extra)*, `src/app/(app)/_lib/run-action.ts` *(extra)*, `src/app/(app)/bu-cookie.ts` *(extra)*, `src/app/(app)/error.tsx` *(extra)*, `src/app/(app)/usuarios/layout.tsx` *(extra)*, `src/app/(app)/usuarios/loading.tsx` *(extra)*, `src/app/(app)/agentes/auditoria/layout.tsx` *(extra)*, `src/app/(app)/agentes/auditoria/loading.tsx` *(extra)*, `src/components/shell/page-header.tsx` *(extra)*, `src/components/users/types.ts` *(extra)*, `src/components/users/access-fields.tsx` *(extra)*, `src/components/feedback/table-skeleton.tsx` *(extra)*, `src/lib/auth-client.ts` *(extra)*, `src/lib/labels.ts` *(extra)*, `src/lib/format.ts` *(extra)*
Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (121) · design compliance: 4 bloqueantes corrigidos, ajustes parciais (ver abaixo)

## Fase 6 — Seed, E2E e documentação
Arquivos: `scripts/seed.ts`, `scripts/indexes.ts`, `tests/e2e/fixtures/session.ts`, `tests/e2e/auth.spec.ts`, `tests/e2e/users.spec.ts`, `tests/e2e/audit.spec.ts`, `docs/technical-context/CONTRIBUTING.md`, `docs/technical-context/CODEBASE_GUIDE.md`, `tests/e2e/env.ts` *(extra)*, `tests/e2e/mongo-server.ts` *(extra)*
Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (121) · e2e ✓ (9)

## Aprendizados
### Fase 1
- Next 16.4.6: `middleware.ts` passou a se chamar `proxy.ts`. **Decisão (opção A):** spec ajustada no architecture.md.
- `cacheComponents` vem ligado no scaffold; **desligado** de propósito: o padrão dele para sessão (`use cache: private`) faria cache do usuário e quebraria a revogação imediata da ADR-005.
- Tailwind 4 via loader do Turbopack (`@tailwindcss/turbopack`): não há `postcss.config.mjs` nem `tailwind.config.ts`; tokens em `globals.css`.
- shadcn atual (`radix-nova`) usa o pacote `cn` (oficial, shadcn-ui/cn) e `field` no lugar de `form`.
- `eslint-plugin-boundaries` 7: padrões de elemento casam pastas; arquivos soltos (`src/server/*.ts`, `src/proxy.ts`) ficam em elementos coringa no fim da lista (a ordem importa). Fronteiras verificadas com arquivos de prova.
- `typecheck` = `next typegen && tsc` (tipos `LayoutProps`/`PageProps` são gerados).
### Fase 2
- `normalizeAccess` concentra a regra "Diretoria geral não guarda BU; Diretor da BU exige ≥ 1".
- Reativar volta a `active` se já houve login; senão volta a `invited`.
### Fase 3
- Um único `MongoClient` em `globalThis`, compartilhado por Mongoose (`connection.setClient`) e Better Auth: um pool só e sessões de transação válidas nos dois.
- Mongoose 9: `FilterQuery` → `QueryFilter`; `new: true` → `returnDocument: 'after'`.
- `version` próprio (controle otimista no repositório) com `__v` desligado; `user_profiles` e `business_units` bloqueiam delete por hook; `audit_events` bloqueia update/delete.
- `audit_events.origin` ganhou `system` (seed/jobs, sem usuário). O filtro da tela continua Todas/Tela/Agente.
- Testes: `server-only` vira stub via alias do Vitest; `MongoMemoryReplSet` único por execução, URI via `provide/inject`.
### Fase 4
- Better Auth 1.7: adapter em `better-auth/adapters/mongodb` com `client` (transações); **telemetria desligada**; `cookieCache` desligado; email/senha desligado.
- Gate em dois hooks: `user.create.before` (domínio + convite) e `session.create.before` (recusa desativado; ativa no 1º login; idempotente porque o adapter pode reexecutar o hook).
- Revogação: `deleteMany` na coleção `session` do Better Auth dentro da transação da desativação. Além disso, `getActor` relê o perfil a cada requisição.
- Zod 4: `z.email().trim()` valida antes de aparar; usar `z.string().trim().toLowerCase().pipe(z.email())`.
- `getAuth()` é preguiçoso: o build não exige variáveis de ambiente.
### Fase 5
- Server Actions entram nos componentes como props (o lint de fronteira proíbe `components` → `app`).
- TanStack Table 9: `useTable` + `tableFeatures({})` + `table.FlexRender` (sem `useReactTable`/`flexRender`).
- Com `loading.tsx`, o `notFound()` da página chega depois do streaming e o status sai 200. **Checagem de permissão no `layout.tsx` do segmento** (antes da boundary) garante 404 real; a página mantém a checagem.
- Design compliance (1 execução, sobre a fase). **Corrigidos:** B1–B4 (contraste de erro e do item destrutivo; anel de foco 2px + offset em tudo), A1–A7, A9–A12, A14, A15, A17, A19 e o Skeleton de A8.
- **Divergências [B] registradas para o PR (não corrigidas):**
  1. A13: filtro de origem segmentado próprio (sem setas do teclado) e `<input type="date">` nativo, em vez de Tabs + Date Picker do catálogo.
  2. A18: formulários com `useState` e validação só no envio, em vez de react-hook-form + Zod com validação ao sair do campo.
  3. A16 e S10: mensagem `forbidden` genérica (não cita o perfil); erros de invariantes sem "o que fazer" completo.
  4. Tokens a registrar via `/cortex:design-update` (Designer): `--status-neutral-border`, uso de `--status-crit-foreground` como cor de erro de campo e do destructive-outline, `approve` com texto escuro, e exceção 404-sem-permissão (S12).
  → Total de divergências [B]: 4, acima do limite de 3 do GATE 5: recomendado avisar o Designer antes do merge.
### Fase 6
- E2E isolado: `webServer` em lista (Mongo em memória na porta 27118 → `next dev` na 3100 com `NEXT_DIST_DIR=.next-e2e`). Sessão via `testUtils` do Better Auth em instância só de teste; o app não carrega o plugin.
- O Next injeta `role="alert"` próprio (anunciador de rotas): nos testes, procurar alertas dentro de `main`.
- Seed idempotente testado contra o Mongo local (2 execuções). `tsx --env-file=.env.local --conditions=react-server` resolve `server-only` fora do Next.
