# Tech Stack · BU Manager

> Atualizado por `/engineer:discover` em 2026-12-01 a partir do código (`package.json`, `.nvmrc`, configs).
> Primeira versão (2026-11-30): stack planejada. Itens ainda não implementados estão marcados como **planejado**.

## Resumo

**Next.js 16 + MongoDB/Mongoose 9 + Better Auth + Node 22.** É um app único full-stack em TypeScript. O hosting planejado é o AWS Amplify.

## Runtime e linguagem

| Item | Valor | Fonte |
|---|---|---|
| Runtime | Node.js 22 (`.nvmrc`; `engines.node >= 22`) | detectado |
| Linguagem | TypeScript 5.9 `strict` | detectado |
| Gerenciador de pacotes | pnpm 10.33.2 (`packageManager`) | detectado |
| Compilador React | `babel-plugin-react-compiler` 1.0 | detectado |

## Aplicação

| Camada | Tecnologia | Versão |
|---|---|---|
| Framework | Next.js. Usa App Router, Server Components e Server Actions, `proxy.ts` no lugar do middleware e typed routes. | 16.4.6 |
| UI | React 19 + shadcn/ui (`radix-ui`, estilo radix-nova) + Tailwind CSS 4 (tema escuro) | react 19.3.0 · tailwindcss 4.3.3 · shadcn 4.23.1 |
| Formulários | react-hook-form + `@hookform/resolvers` (Zod) com `mode: 'onTouched'` | 7.92.0 · 7.0.6 |
| Tabelas | TanStack Table | 9.3.1 |
| Busca / combobox | cmdk | 1.1.1 |
| Ícones | lucide-react | 1.84.0 |
| Toasts | sonner | 2.0.8 |
| Validação | Zod (todas as bordas) | 4.6.7 |
| Precisão numérica | decimal.js com `ROUND_HALF_UP`, igual ao `ROUND` do Google Sheets | 10.6.0 |
| Logs | pino com redaction por chave (`src/server/log.ts`, `src/server/redact.ts`) | 10.4.0 |
| Gráficos | Recharts | **planejado** |

## Dados

| Item | Tecnologia | Versão / fonte |
|---|---|---|
| Banco | MongoDB com replica set e transações. Em produção, Atlas `sa-east-1` (planejado). | ADR 0002, 0007 |
| ODM | Mongoose; o driver `mongodb` é usado pelo adapter do Better Auth | mongoose 9.13.1 · mongodb 7.9.1 |
| Mongo local | `mongo:7` em Docker com `--replSet rs0` (`docker-compose.yml`, `pnpm db:up`) | detectado |
| Seed | `pnpm db:seed`. Cria a Diretoria geral, a BU e os cadastros **fictícios** (nunca em produção). | detectado |
| Criptografia de salário | **Pendente: ADR-011.** Enquanto não houver decisão, nenhum valor real de contrato é cadastrado. | ADR 0009 |

## Autenticação e agentes

| Item | Tecnologia | Versão / status |
|---|---|---|
| Auth | Better Auth em `/api/auth/[...all]`. Login Google restrito ao domínio Workspace e só por convite, sem 2FA (emenda da ADR 0005). Adapter MongoDB. | 1.7.29 |
| MCP | `@modelcontextprotocol/sdk`, Streamable HTTP em `/api/mcp` | **planejado** (fase 5) |

## Infraestrutura

| Item | Tecnologia | Status |
|---|---|---|
| Hosting | AWS Amplify Hosting (SSR) | **planejado**: não existe `amplify.yml` |
| Ambientes | `main` → prod · `staging` → homologação · PR → preview | **planejado** (ADR 0007) |
| Segredos | Variáveis do Amplify / AWS Secrets Manager. Em dev: `.env.local`, validado em `src/server/env.ts`. | parcial |
| Logs | CloudWatch | **planejado** |
| Agendamento | EventBridge Scheduler → `/api/jobs/[name]` | **planejado** |
| CI | GitHub Actions | **não configurado**: não existe `.github/workflows`. Hoje a verificação é local (`pnpm verify`, `pnpm test:e2e`). |

## Qualidade e testes

| Tipo | Ferramenta | Local | Comando |
|---|---|---|---|
| Lint | ESLint 9 + `eslint-config-next` + `eslint-plugin-boundaries` 7.4 (camadas) | `eslint.config.mjs` | `pnpm lint` |
| Tipos | `next typegen` + `tsc --noEmit` | — | `pnpm typecheck` |
| Formatação | Prettier 3.10 | — | `pnpm format` |
| Unitário de domínio | Vitest 5.1 (projeto `unit`) | `src/**/*.test.ts` | `pnpm test:unit` |
| Casos de referência (planilha) | Vitest | `tests/fixtures/reference` | `pnpm test` |
| Integração | Vitest + mongodb-memory-server 11.4 com replSet (projeto `integration`) | `tests/integration`, `tests/setup` | `pnpm test:int` |
| Permissão | Vitest | `tests/permissions` | `pnpm test` |
| E2E | Playwright 1.65 (Chromium 1440×900). Usa Mongo em memória na porta 27118, `next dev` na porta 3100 e sessão pelo plugin `testUtils` do Better Auth. | `tests/e2e` | `pnpm test:e2e` |
| Acessibilidade (axe) | `@axe-core/playwright` | **não instalado**; exigido no design.md do epic-002 |

Situação em 01/12/2026: 341 testes Vitest e 16 cenários E2E.

## Integrações externas

| Integração | Status |
|---|---|
| Google Workspace (OIDC) | **Em uso**: login |
| MongoDB Atlas | Planejado (hoje Docker/local) |
| AWS Amplify / CloudWatch / Secrets Manager / EventBridge | Planejado |
| Clientes MCP (Claude, Claude Code) | Planejado (fase 5) |
| Google Slides/Drive (deck da proposta) | **Pendente** de ADR |

## Integrações de gestão

Linear e GitHub Issues não estão configurados. O épico 002 foi rastreado sem Linear, por decisão do time. Para configurar, use `/product:setup-linear` ou `/product:setup-github`.
