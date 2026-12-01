# BU Manager (squadfy-buma-monorepo)

> Framework Cortex v2.0.0 · Gerado por `/docs-commands:discover` em 2026-11-30 · Não editar manualmente

---

## Projeto

| Campo | Valor |
|---|---|
| **Nome** | BU Manager (`squadfy-buma-monorepo`) |
| **Stack** | Next.js + MongoDB/Mongoose + Better Auth + Amplify |
| **Backend** | Não detectado — planejado em `src/server/` e `src/domain/` (app único Next.js) |
| **Frontend** | Não detectado — planejado em `src/app/` e `src/components/` |
| **Testes** | Não configurado — planejado: Vitest + Playwright |

> Projeto greenfield: ainda não há código. Estrutura-alvo em `docs/technical-context/CODEBASE_GUIDE.md`.

---

## Inicialização

Execute `/cortex:boot` ao iniciar qualquer conversa de desenvolvimento.

O Boot carrega contexto completo de `docs/` e atualiza `MEMORY.md` automaticamente.

---

## Regras Críticas do Projeto

> Extraídas de `docs/technical-context/briefing/critical-rules.md`

- **Dinheiro nunca em float:** centavos inteiros (`Cents`) e basis points (`Bp`), cálculo com `decimal.js`, arredondar só no fim.
- **Cálculo só em `src/domain/`:** funções puras, com teste unitário e caso de referência da planilha.
- **Tudo pela camada de serviços:** tela e MCP chamam `src/server/services`; nunca models/repositórios direto.
- **Salário nunca vaza:** permissão e filtragem de campo no servidor (`authz.assert`, `serializePerson`), igual para tela e agente.
- **Escritas auditadas e transacionais; nada financeiro apagado:** `audit_events` na mesma transação; versionar ou arquivar, nunca editar/deletar.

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
- **ADR-008** — Versionamento por vigência e congelamento de propostas (domain)
- **ADR-009** — Permissões no servidor + auditoria de toda escrita (security)
- **ADR-010** — Precificação por markup sobre custo, por componente (domain)

---

## Estrutura do Framework

| Diretório | Conteúdo |
|---|---|
| `.claude/commands/cortex/` | Comandos e regras genéricas dos modos do Framework Cortex |
| `.claude/agents/` | Agentes especializados |
| `.claude/commands/` | Demais comandos (design, engineer, product, docs, etc.) |
| `docs/technical-context/` | Stack, ADRs e regras críticas do projeto |
| `docs/business-context/` | Estratégia, personas e backlog |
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
