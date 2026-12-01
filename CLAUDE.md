# BU Manager (squadfy-buma-monorepo)

> Framework Cortex v2.0.0 · Gerado por `/engineer:discover` em 2026-12-01 · Não editar manualmente

---

## Projeto

| Campo | Valor |
|---|---|
| **Nome** | BU Manager (`squadfy-buma-monorepo`) |
| **Stack** | Next.js 16 + MongoDB/Mongoose 9 + Better Auth + Node 22 |
| **Backend** | `src/server/` (serviços, authz, auditoria, repositórios, db) e `src/domain/` (regras puras) — app único Next.js |
| **Frontend** | `src/app/` (rotas, Server Actions) e `src/components/` (shadcn/ui + Tailwind 4) |
| **Testes** | Vitest (unitário, integração, permissão) + Playwright (E2E) — `pnpm verify`, `pnpm test:e2e` |

> Em desenvolvimento: epic-001 (fundação) e epic-002 (cadastros base) entregues. Hosting no Amplify, MCP e CI ainda planejados.
> Estrutura e coleções em `docs/technical-context/CODEBASE_GUIDE.md`.

---

## Inicialização

Execute `/cortex:boot` ao iniciar qualquer conversa de desenvolvimento.

O Boot carrega contexto completo de `docs/` e atualiza `MEMORY.md` automaticamente.

---

## Regras Críticas do Projeto

> Extraídas de `docs/technical-context/briefing/critical-rules.md`

- **Dinheiro nunca em float:** centavos inteiros (`Cents`) e basis points (`Bp`), cálculo com `decimal.js` (`ROUND_HALF_UP`), arredondar só no fim.
- **Cálculo só em `src/domain/`:** funções puras, com teste unitário e caso de referência da planilha.
- **Tudo pela camada de serviços:** tela e MCP chamam `src/server/services`; nunca models/repositórios direto (garantido por lint).
- **Salário nunca vaza:** `assertCan` e serializadores por campo no servidor, igual para tela e agente; até a ADR-011, só dados fictícios de contrato.
- **Escritas auditadas e transacionais; nada financeiro apagado:** `audit_events` na mesma transação; nova revisão/versão ou arquivamento, nunca editar/deletar.

Para a lista completa: `docs/technical-context/briefing/critical-rules.md`

---

## ADRs Ativas

> 10 ADRs registradas em `docs/technical-context/briefing/adrs-summary.md`

- **ADR-001** — Next.js full-stack em app único (code-organization)
- **ADR-002** — MongoDB Atlas + Mongoose com transações (database)
- **ADR-003** — Dinheiro em centavos inteiros, percentuais em basis points (financial)
- **ADR-004** — Domínio puro + camada de serviços única para tela e MCP (code-organization)
- **ADR-005** — Better Auth: Google SSO, OAuth 2.1 para MCP (sem 2FA) (security)
- **ADR-006** — Servidor MCP como Route Handler no Next (api)
- **ADR-008** — Versionamento por vigência e congelamento de propostas; grades anuais por revisão (domain)
- **ADR-009** — Permissões no servidor + auditoria de toda escrita (security)
- **ADR-010** — Precificação por markup sobre custo, por componente (domain)

Pendente: **ADR-011** (criptografia de salário) — bloqueia valores reais de contrato.

---

## Estrutura do Framework

| Diretório | Conteúdo |
|---|---|
| `.claude/master/` | Protocolos genéricos do Framework Cortex |
| `.claude/agents/` | Agentes especializados |
| `.claude/commands/` | Comandos de ativação dos modos (cortex, design, engineer, product, docs…) |
| `docs/technical-context/` | Stack, ADRs e regras críticas do projeto |
| `docs/business-context/` | Estratégia, personas e backlog |
| `docs/design-context/` | Design System e padrões de UX (alterar só via `/cortex:design-update`) |
| `docs/.cortex/sessions/` | Estado das features em desenvolvimento |

---

## Comandos Principais

| Comando | Quando usar |
|---|---|
| `/cortex:boot` | Iniciar qualquer conversa de desenvolvimento |
| `/engineer:discover` | Atualizar este arquivo e docs/ após mudanças de arquitetura |
| `/cortex:strategy` | Planejar nova feature ou épico |
| `/cortex:execution` | Implementar spec já planejada |
| `/cortex:bug` | Corrigir bug crítico |

---

## Memória Persistente

O Boot lê e atualiza `MEMORY.md` automaticamente a cada inicialização.

- `docs/.cortex/memory.md` — resumo de estado gerado pelo Boot a cada sessão
- `docs/` — fonte de verdade completa (stack, ADRs, regras, sessions)
