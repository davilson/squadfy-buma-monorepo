# Guia do codebase

> **Estrutura parcialmente implementada.** O épico 001 (fundação: auth, perfis, auditoria, shell) criou o primeiro código. Itens marcados *(planejado)* ainda não existem; ao criá-los, siga este layout ou atualize este guia.

## Estrutura de diretórios

```
squadfy-buma-monorepo/
├── docs/                         # contexto de negócio, técnico e design (Cortex)
├── scripts/
│   ├── seed.ts                   # seed idempotente: BU Heineken + convite da 1ª Diretoria geral (pnpm db:seed)
│   └── indexes.ts                # sincroniza os índices dos schemas (pnpm db:indexes)
├── src/
│   ├── proxy.ts                  # Next 16 (antigo middleware): sem cookie de sessão → /login. Não é autorização
│   ├── app/                      # Next.js App Router: só UI e adaptadores HTTP
│   │   ├── (auth)/login/         # Entrar com Google Workspace
│   │   ├── (app)/                # layout com sidebar e seletor de BU (bu-cookie.ts, actions.ts)
│   │   │   ├── _lib/             # helpers das Server Actions (run-action.ts: erro tipado → mensagem pt-BR)
│   │   │   ├── usuarios/         # usuários e perfis (convidar, alterar, desativar, reativar)
│   │   │   ├── agentes/
│   │   │   │   └── auditoria/    # auditoria (filtro Tela/Agente e período); servidor MCP e confirmações (planejado)
│   │   │   ├── saude/            # (planejado) Saúde da BU (dashboard)
│   │   │   ├── consolidado/      # (planejado) Visão consolidada (Diretoria geral)
│   │   │   ├── propostas/        # funil de propostas (epic-003); layout checa proposal.view
│   │   │   │   ├── (lista)/      # lista e kanban por status, filtros de status e cliente
│   │   │   │   ├── nova/         # nova proposta (cabeçalho + renovação)
│   │   │   │   └── (detalhe)/[id]/   # Resumo: cabeçalho, versões, decisões e ações do funil
│   │   │   │       ├── precificacao/ # editor do cenário com a cascata (?cenario=)
│   │   │   │       └── cenarios/     # comparação dos cenários da versão atual
│   │   │   ├── alocacao/         # (planejado) mapa de capacidade
│   │   │   ├── projetos/         # (planejado) lista, [id] (faturamento, time, realizado, aditivos)
│   │   │   ├── cadastros/        # BUs e metas, cargos, tabela de referência, itens, prestadores, clientes; precificacao/ (padrões por ano, D5/D6)
│   │   │   └── realizado/        # (planejado) importação mensal
│   │   └── api/
│   │       ├── auth/[...all]/route.ts    # Better Auth
│   │       ├── mcp/route.ts              # (planejado) servidor MCP (Streamable HTTP, sem estado)
│   │       ├── jobs/[name]/route.ts      # (planejado) gatilhos protegidos (EventBridge): atraso diário etc.
│   │       └── export/[kind]/route.ts    # (planejado) exportações .xlsx/.csv
│   ├── domain/                   # PURO: sem I/O, sem Next, sem Mongoose
│   │   ├── access/               # perfis, status, e-mail/domínio, invariantes (ex.: sempre há uma Diretoria geral)
│   │   ├── shared/               # DomainError tipado, IDs (branded types)
│   │   ├── money/                # (planejado) Cents, Bp, decimal.js, arredondamento, parse/format
│   │   ├── cost/                 # (planejado) custo da pessoa, custo médio do cargo
│   │   ├── pricing/              # componentes, período, custo do Squad (fallback de ano), cascata (D4), margens, arredondamento, alerta de referência, padrões, FTE
│   │   ├── proposal/             # máquina de estados, aprovação, renovação, validade, bloqueios de envio, snapshot
│   │   ├── allocation/           # (planejado) sobrealocação, rateio, ociosidade, previsão
│   │   ├── billing/              # (planejado) cronogramas por modelo de contrato, aging
│   │   ├── actuals/              # (planejado) validação de planilha, margem real
│   │   └── indicators/           # (planejado) pipeline ponderado, projeção, semáforo
│   ├── server/                   # só servidor ('server-only')
│   │   ├── services/             # casos de uso: authz + transação + domínio + repositório + auditoria; dto/
│   │   ├── authz/                # matriz de perfis, can()/assert, itens de navegação por perfil
│   │   ├── audit/                # record() append-only em audit_events + redaction
│   │   ├── db/                   # conexão Mongoose (cache global), withTransaction, models, plugins, índices
│   │   ├── repositories/         # acesso a dados por agregado (inclui access-locks)
│   │   ├── auth/                 # configuração do Better Auth, gate de convite, getActor()
│   │   ├── env.ts, log.ts        # env validado (Zod) e logger pino com redaction
│   │   ├── request-context.ts    # requestId por requisição
│   │   ├── mcp/                  # (planejado) registro das ferramentas, schemas Zod, pending actions
│   │   ├── jobs/                 # (planejado) tarefas assíncronas (deck, importação grande)
│   │   └── integrations/google/  # (planejado) Slides/Drive
│   ├── components/
│   │   ├── ui/                   # shadcn/ui (gerado)
│   │   ├── shell/                # sidebar, seletor de BU, menu do usuário, cabeçalho
│   │   ├── feedback/             # estado vazio, badge de status, skeleton
│   │   └── <feature>/            # componentes por tela (users/, audit/)
│   └── lib/                      # utilitários sem regra de negócio (formatação, rótulos, auth-client)
├── tests/
│   ├── setup/                    # Mongo em memória (replSet), factories, stub de server-only
│   ├── integration/              # serviços + Mongo (replSet em memória)
│   ├── permissions/              # matriz perfil × ação × campo (tela e MCP)
│   ├── e2e/                      # Playwright (Mongo em memória + next dev isolado)
│   └── fixtures/reference/       # casos de referência da planilha (provider-cost; mybar-2027 provisório)
├── docker-compose.yml            # mongo:7 em replica set rs0 para dev
├── amplify.yml                   # (planejado) build do Amplify
└── .github/workflows/ci.yml      # (planejado)
```

Testes unitários do domínio ficam ao lado do código: `src/domain/**/*.test.ts`.

## Regras de dependência

| De → Para | domain | server/services | server/repositories, db | app | server/mcp |
|---|---|---|---|---|---|
| **domain** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **server/services** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **app** | ✅ (tipos e formatação) | ✅ | ❌ | ✅ | ❌ |
| **server/mcp** | ✅ (tipos) | ✅ | ❌ | ❌ | ✅ |

Verificar com regra de lint (`no-restricted-imports` ou `eslint-plugin-boundaries`).

## Fluxos de dados

**Leitura na tela:** Server Component → `getActor()` → `services.x.get(actor, …)` → authz → repositório → DTO filtrado → render.

**Escrita na tela:** Server Action (Zod) → `getActor()` → serviço → `withTransaction` (domínio + repositório + auditoria) → `revalidatePath`.

**Agente:** `POST /api/mcp` → validação do token OAuth (Better Auth) → `Actor{origin:'agent', mcpClient}` → ferramenta (Zod) → **mesmo serviço** → resultado com contexto. Ação crítica → `PendingAction` → confirmação → execução.

**Proposta ganha:** hoje `proposalWorkflowService.markWon` grava, na transação, status `won`, data e versão final + decisão + auditoria. Na Fase 3: + cria `project` + `allocations(reserved)` + `installments`.

## Coleções MongoDB (previstas)

`business_units`, `bu_goals`, `clients`, `roles`, `reference_price_tables` (versões), `people`, `person_cost_terms` (vigências), `tools`, `pricing_default_plans` (padrões por ano, D5/D6), `allocations`, `proposals`, `proposal_versions` (cenários e snapshot), `projects`, `contract_amendments`, `installments`, `actuals_imports`, `actuals_entries`, `pending_actions`, `audit_events`, `idempotency_keys`, `jobs`, além das coleções do Better Auth.

### Já implementadas (epic-001)

| Coleção | Campos principais | Índices | Regras |
|---|---|---|---|
| `user_profiles` | `email` (lower), `authUserId?`, `name?`, `role`, `buIds[]`, `status` (`invited`/`active`/`deactivated`), `invitedBy`, `invitedAt`, `activatedAt?`, `archivedAt?`, `version` | `email` único; `authUserId` único parcial; `status`; `(role, status)` | Perfil e BUs **fora** dos claims do Better Auth, lidos a cada requisição; sem delete |
| `business_units` | `name`, `slug` (imutável), `directorProfileId?`, `archivedAt?`, `version` | `slug` único | CRUD pela Diretoria geral (epic-002); arquivar bloqueado com prestador ativo/em contratação; sem delete |
| `audit_events` | `at`, `actorId?`, `actorEmail?`, `origin` (`screen`/`agent`/`system`), `mcpClient?`, `action`, `entity`, `entityId`, **`buIds: ObjectId[]`** (união das BUs de antes e depois), `before`, `after`, `requestId`, `idempotencyKey?` | `(at, _id)`; `(buIds, at)`; `(origin, at)`; `(actorId, at)` | Append-only (update/delete bloqueados no model); `buIds` escopa a consulta do Diretor da BU (vê o evento se tocar qualquer BU sua, além dos próprios eventos); `before/after` com redaction de campos sensíveis; `system` = seed/jobs |
| `access_locks` | `_id` (nome do guarda, ex.: `general_directors`), `seq` | só `_id` | Documento-guarda contra write skew: o serviço faz `$inc` no guarda dentro da transação antes de contar Diretorias gerais ativas, forçando WriteConflict entre transações concorrentes (o `withTransaction` re-tenta e relê). Garante "sempre há uma Diretoria geral ativa". Acesso só via `accessLocksRepo` |
| Better Auth | `user`, `session`, `account`, `verification` | gerenciados pela lib | Desativar um perfil apaga as `session` do usuário na mesma transação |

### Implementadas no epic-002 (cadastros)

| Coleção | Campos principais | Índices | Regras |
|---|---|---|---|
| `positions` | `name`, `level` (`junior`/`mid`/`senior`), `key` (nome normalizado + nível) | `key` único parcial (`archivedAt` null) | Catálogo global; arquivar bloqueado com prestador ativo |
| `cost_items` | `name`, `type` (`tool`/`benefit`), `vendor?`, `notes?` | `(type, name)` | Catálogo global. **Nenhuma chave pode conter "benefit"** (regex de redaction) |
| `providers` | `name`, `email?`, `positionId`, `buId`, `status` (`active`/`hiring`/`offboarded`), `startDate?`, `endDate?` | `(buId, status, name)`, `(positionId, status)` | Desligado exige data de fim; meses após ela ficam vazios |
| `clients` | `name`, `legalName`, `cnpj` (14 dígitos), `contacts[]` | `cnpj` único parcial (não arquivados) | CNPJ validado pelos dígitos verificadores |
| `bu_goal_plans` · `reference_price_plans` · `cost_item_price_plans` · `provider_plans` | entidade (`buId` / `tableId` / `costItemId` / `providerId`), `fiscalYear`, `revision`, `isCurrent`, `supersededAt`, `origin`, `createdBy` + payload (grades de 12 `Cents`) | `(entidade, ano, revisão)` único; `(entidade, ano)` único parcial `isCurrent: true` | Plugin `year-plan`: append-only exceto supersede (ADR-0008, emenda). `provider_plans.contract` é sensível (redigido em log e auditoria) |

### Implementadas no epic-003 (propostas e precificação)

| Coleção | Campos principais | Índices | Regras |
|---|---|---|---|
| `proposals` | `buId`, `clientId`, `title`, `billingModel` (`monthly_allocation`/`fixed_scope`/`hour_bank`), `startYear`, `startMonth` (0–11), `durationMonths` (1–60), `winProbabilityBp?`, `validUntil?`, `links`, `renewal?` (`proposal` + `proposalId` ou `manual` + `label` + `previousGrossCents`), `decreaseReason?`, `status`, `currentVersionId`, `currentVersionNumber`, `ownerProfileId`, `outcome?`, `decisions[]` | `(buId, status, updatedAt)`, `clientId`, `renewal.proposalId` | `basePlugin` + `noDeletePlugin`; só `draft` é arquivada; `decisions[]` append-only. **Nenhuma chave pode conter "contract"** (redaction): o valor do contrato é `grossCents` |
| `proposal_versions` | `proposalId`, `number`, `scenarios[]` (`id`, `name`, `isPrimary`, `archivedAt?`, `components[]` com `markupBp`, `discount`, `taxRateBp`, `squadItems[]`, `directCosts[]`), `defaultsRef`, `frozenAt?`, `snapshot?`, `outcome?` (`approved`/`rejected`/`superseded`), `rev`, `updatedBy` | `(proposalId, number)` único | 1–4 cenários ativos, 1 principal. Congelada no envio: depois só `outcome` muda (`version_frozen`). `rev` = controle otimista. O snapshot tem custo por pessoa: nunca vai para auditoria nem DTO sem `person.salary.view` |
| `pricing_default_plans` | entidade constante `global`, `fiscalYear`, `revision`, `isCurrent`, payload `{ taxRateBp, markupBp: { squad, infra, licenses, vendors, media_other } }` | como as demais grades `year-plan` | Plugin `year-plan` (D5/D6). Substitui o `tax_rates` previsto. Ano sem padrões herda do anterior; sem nenhum, 20% / 50% |

Convenções (plugin `src/server/db/plugins/base.ts`): `createdAt/updatedAt`, `version` para controle otimista (update com versão desatualizada → `conflict`), `archivedAt` em vez de delete, `strict: 'throw'`.

## Integrações externas

| Integração | Uso | Status |
|---|---|---|
| Google Workspace (OIDC) | Login | Fase 1 |
| Google Slides/Drive | Deck da proposta | **Pendente** (OAuth do usuário vs. service account) |
| MongoDB Atlas | Banco | Fase 1 |
| AWS Amplify, CloudWatch, Secrets Manager, EventBridge | Hosting, logs, segredos, agendamento | Fase 1 |
| Clientes MCP (Claude, Claude Code) | Agentes | Fase 5 |
