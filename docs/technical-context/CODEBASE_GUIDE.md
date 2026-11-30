# Guia do codebase

> **Estrutura planejada.** Ainda não existe código. Ao criar o projeto, siga este layout ou atualize este guia.

## Estrutura de diretórios

```
squadfy-buma-monorepo/
├── docs/                         # contexto de negócio, técnico e design (Cortex)
├── src/
│   ├── app/                      # Next.js App Router: só UI e adaptadores HTTP
│   │   ├── (auth)/login/         # Entrar com Google Workspace + 2FA
│   │   ├── (app)/                # layout com sidebar e seletor de BU
│   │   │   ├── saude/            # Saúde da BU (dashboard)
│   │   │   ├── consolidado/      # Visão consolidada (Diretoria geral)
│   │   │   ├── propostas/        # kanban/lista, [id], [id]/cenarios, [id]/decisao
│   │   │   ├── alocacao/         # mapa de capacidade
│   │   │   ├── projetos/         # lista, [id] (faturamento, time, realizado, aditivos)
│   │   │   ├── cadastros/        # tabela de referência, pessoas, cargos, ferramentas, clientes, BUs e metas
│   │   │   ├── realizado/        # importação mensal
│   │   │   ├── agentes/          # servidor MCP, confirmações pendentes, auditoria
│   │   │   └── usuarios/         # usuários e perfis
│   │   └── api/
│   │       ├── auth/[...all]/route.ts    # Better Auth
│   │       ├── mcp/route.ts              # servidor MCP (Streamable HTTP, sem estado)
│   │       ├── jobs/[name]/route.ts      # gatilhos protegidos (EventBridge): atraso diário etc.
│   │       └── export/[kind]/route.ts    # exportações .xlsx/.csv
│   ├── domain/                   # PURO: sem I/O, sem Next, sem Mongoose
│   │   ├── money/                # Cents, Bp, decimal.js, arredondamento, parse/format
│   │   ├── cost/                 # custo da pessoa, custo médio do cargo
│   │   ├── pricing/              # componentes, markup, desconto, gross-up, margens
│   │   ├── proposal/             # máquina de estados, regras de aprovação, snapshot
│   │   ├── allocation/           # sobrealocação, rateio, ociosidade, previsão
│   │   ├── billing/              # cronogramas por modelo de contrato, aging
│   │   ├── actuals/              # validação de planilha, margem real
│   │   └── indicators/           # pipeline ponderado, projeção, semáforo
│   ├── server/                   # só servidor ('server-only')
│   │   ├── services/             # casos de uso: authz + transação + domínio + repositório + auditoria
│   │   ├── authz/                # matriz de perfis, can(), serializadores com filtro de campo
│   │   ├── audit/                # audit_events append-only
│   │   ├── db/                   # conexão Mongoose (cache global), models, índices
│   │   ├── repositories/         # acesso a dados por agregado
│   │   ├── auth/                 # configuração do Better Auth, getActor()
│   │   ├── mcp/                  # registro das ferramentas, schemas Zod, pending actions
│   │   ├── jobs/                 # tarefas assíncronas (deck, importação grande)
│   │   └── integrations/google/  # Slides/Drive (pendente)
│   ├── components/
│   │   ├── ui/                   # shadcn/ui (gerado)
│   │   └── <feature>/            # componentes por tela
│   └── lib/                      # utilitários sem regra de negócio (datas, formatação)
├── tests/
│   ├── fixtures/reference/       # casos de referência da planilha (MyBar 2027 etc.)
│   ├── integration/              # serviços + Mongo (replSet em memória)
│   ├── permissions/              # matriz perfil × ação × campo (tela e MCP)
│   └── e2e/                      # Playwright
├── amplify.yml                   # build do Amplify
└── .github/workflows/ci.yml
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

**Proposta ganha:** serviço `proposals.markWon` → transação: status `won` + cria `project` + `allocations(reserved)` + `installments` + auditoria.

## Coleções MongoDB (previstas)

`business_units`, `bu_goals`, `clients`, `roles`, `reference_price_tables` (versões), `people`, `person_cost_terms` (vigências), `tools`, `tax_rates` (vigências, se D5 confirmar), `allocations`, `proposals`, `proposal_versions` (componentes, cenários, snapshot), `projects`, `contract_amendments`, `installments`, `actuals_imports`, `actuals_entries`, `pending_actions`, `audit_events`, `idempotency_keys`, `jobs`, além das coleções do Better Auth.

## Integrações externas

| Integração | Uso | Status |
|---|---|---|
| Google Workspace (OIDC) | Login | Fase 1 |
| Google Slides/Drive | Deck da proposta | **Pendente** (OAuth do usuário vs. service account) |
| MongoDB Atlas | Banco | Fase 1 |
| AWS Amplify, CloudWatch, Secrets Manager, EventBridge | Hosting, logs, segredos, agendamento | Fase 1 |
| Clientes MCP (Claude, Claude Code) | Agentes | Fase 5 |
