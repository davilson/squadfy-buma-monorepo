# Tech Stack · BU Manager

> Gerado por `/docs-commands:discover` em 2026-11-30.
> **Stack planejada, não detectada:** ainda não existe `package.json`. Fonte: [index.md](../index.md), [ADRs](../adr/) e [CONTRIBUTING.md](../CONTRIBUTING.md). Versões exatas serão fixadas quando o projeto for criado — rode `/docs-commands:discover` de novo.

## Resumo

**Next.js + MongoDB/Mongoose + Better Auth + Amplify** — app único full-stack em TypeScript.

## Runtime e linguagem

| Item | Valor | Fonte |
|---|---|---|
| Runtime | Node.js LTS (versão **a definir**) | CONTRIBUTING |
| Linguagem | TypeScript `strict` | ADR 0001 |
| Gerenciador de pacotes | pnpm (ou npm, **a definir**) | CONTRIBUTING |

## Aplicação

| Camada | Tecnologia | Fonte |
|---|---|---|
| Framework | Next.js (App Router, Server Components, Server Actions, Route Handlers) | ADR 0001 |
| UI | shadcn/ui + Tailwind CSS, tema escuro | index |
| Tabelas | TanStack Table | index |
| Gráficos | Recharts | index |
| Validação | Zod (todas as bordas) | ADR 0002 |
| Precisão numérica | decimal.js | ADR 0003 |

## Dados

| Item | Tecnologia | Fonte |
|---|---|---|
| Banco | MongoDB Atlas (replica set, transações) — região `sa-east-1` | ADR 0002, 0007 |
| ODM | Mongoose | ADR 0002 |
| Mongo local | `mongo:7` em Docker com `--replSet rs0` | CONTRIBUTING |
| Criptografia de salário | **Pendente:** Queryable Encryption/CSFLE vs. aplicação + AWS KMS | ADR 0009 |

## Autenticação e agentes

| Item | Tecnologia | Fonte |
|---|---|---|
| Auth | Better Auth (versão a fixar) — Google Workspace SSO (sem 2FA — emenda ADR 0005), OAuth 2.1 provider | ADR 0005 |
| MCP | `@modelcontextprotocol/sdk`, Streamable HTTP sem estado em `/api/mcp` | ADR 0006 |

## Infraestrutura

| Item | Tecnologia | Fonte |
|---|---|---|
| Hosting | AWS Amplify Hosting (SSR) | ADR 0007 |
| Ambientes | `main` → prod · `staging` → homologação · PR → preview | ADR 0007 |
| Segredos | Variáveis do Amplify / AWS Secrets Manager | ADR 0007 |
| Logs | CloudWatch | ADR 0007 |
| Agendamento | EventBridge Scheduler → `/api/jobs/[name]` | ADR 0007 |
| CI | GitHub Actions (`.github/workflows/ci.yml`) | CONTRIBUTING |

## Testes

| Tipo | Ferramenta | Local |
|---|---|---|
| Unitário de domínio | Vitest | `src/domain/**/*.test.ts` |
| Casos de referência (planilha) | Vitest | `tests/fixtures/reference` |
| Integração | Vitest + mongodb-memory-server (replSet) | `tests/integration` |
| Permissão | Vitest | `tests/permissions` |
| E2E | Playwright | `tests/e2e` |

## Integrações externas

| Integração | Status |
|---|---|
| Google Workspace (OIDC) | Fase 1 |
| MongoDB Atlas | Fase 1 |
| AWS Amplify / CloudWatch / Secrets Manager / EventBridge | Fase 1 |
| Clientes MCP (Claude, Claude Code) | Fase 5 |
| Google Slides/Drive (deck da proposta) | **Pendente** |

## Integrações de gestão

Linear/GitHub Issues: **não configurado**. Use `/product:setup-linear` ou `/product:setup-github`.
