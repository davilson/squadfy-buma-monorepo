# Convenções de Código · BU Manager

> Gerado por `/docs-commands:discover` em 2026-11-30.
> **Convenções planejadas, não detectadas** — ainda não há código. Fonte: [CODEBASE_GUIDE.md](../CODEBASE_GUIDE.md) e [CLAUDE.meta.md](../CLAUDE.meta.md). Ao criar o projeto, siga este layout ou atualize-o.

## Estrutura (resumo)

```
src/
├── app/                    # UI + adaptadores HTTP (Server Components/Actions, Route Handlers)
│   └── api/{auth,mcp,jobs,export}/
├── domain/                 # PURO: money, cost, pricing, proposal, allocation, billing, actuals, indicators
├── server/                 # 'server-only'
│   ├── services/           # casos de uso
│   ├── authz/              # can(), matriz de perfis, serializadores
│   ├── audit/              # audit_events append-only
│   ├── db/                 # conexão Mongoose (cache global), models, índices
│   ├── repositories/       # acesso a dados por agregado
│   ├── auth/               # Better Auth, getActor()
│   ├── mcp/                # ferramentas, schemas Zod, pending actions
│   ├── jobs/               # tarefas assíncronas
│   └── integrations/google/
├── components/{ui,<feature>}/
└── lib/                    # utilitários sem regra de negócio
tests/{fixtures/reference,integration,permissions,e2e}/
```

Árvore completa em [CODEBASE_GUIDE.md](../CODEBASE_GUIDE.md).

## Padrão de arquitetura

**Domínio puro + Service Layer + Repository** (não MVC). Equivalências:

| Conceito clássico | Neste projeto |
|---|---|
| Controller / route | Server Action, Route Handler, ferramenta MCP (adaptadores finos) |
| Service | `src/server/services` |
| Repository | `src/server/repositories` |
| Model / entity | Mongoose models em `src/server/db` + tipos de domínio em `src/domain` |
| Enums | Status em inglês junto ao domínio (`src/domain/<agregado>`); rótulos pt-BR na UI |

## Regras de dependência

| De → Para | domain | services | repositories/db | app | mcp |
|---|---|---|---|---|---|
| domain | ✅ | ❌ | ❌ | ❌ | ❌ |
| services | ✅ | ✅ | ✅ | ❌ | ❌ |
| app | ✅ tipos/format | ✅ | ❌ | ✅ | ❌ |
| mcp | ✅ tipos | ✅ | ❌ | ❌ | ✅ |

Verificado por `no-restricted-imports` ou `eslint-plugin-boundaries`.

## Nomenclatura

| Item | Padrão |
|---|---|
| Arquivos | `kebab-case.ts` |
| Componentes React | `PascalCase` |
| Identificadores de código | inglês |
| Textos de UI | pt-BR |
| Status | inglês (`draft`, `in_approval`, `won`…) |
| Tipos monetários | `Cents`, `Bp` (branded) |
| IDs | branded (`PersonId`, `ProposalId`…) |
| Erros | `DomainError` com `code` |
| Branches | `feat/…`, `fix/…`, `chore/…`, `docs/…` |
| Commits | Conventional Commits |

## Fluxos

- **Leitura:** Server Component → `getActor()` → `services.x.get(actor, …)` → authz → repositório → DTO filtrado.
- **Escrita:** Server Action (Zod) → `getActor()` → serviço → `withTransaction` (domínio + repo + auditoria) → `revalidatePath`.
- **Agente:** `POST /api/mcp` → token OAuth → `Actor{origin:'agent'}` → ferramenta (Zod) → mesmo serviço. Ação crítica → `PendingAction`.

## Exemplo: serviço

```ts
export async function submitForApproval(actor: Actor, input: SubmitInput) {
  const data = SubmitInput.parse(input);
  return withTransaction(async (session) => {
    const proposal = await proposalsRepo.get(data.proposalId, { session });
    authz.assert(actor, 'proposal.submit', proposal);
    const snapshot = await buildSnapshot(proposal, { session });
    const next = proposalDomain.submit(proposal, snapshot);   // puro
    await proposalsRepo.save(next, { session });
    await audit.record(actor, 'proposal.submit', proposal, next, { session });
    return toProposalDTO(actor, next);
  });
}
```

## Exemplo: ferramenta MCP

```ts
server.tool('simulate_proposal', SimulateInput.shape, async (args, ctx) => {
  const actor = actorFromMcp(ctx);
  const result = await services.proposals.simulate(actor, args);
  return toMcpResult(result);
});
```

## Outras convenções

- Server Components por padrão; `'use client'` só para interatividade.
- Não passar objetos Mongoose a Client Components; serializar DTOs.
- Conexão Mongoose em cache global (serverless).
- Datas em UTC; competência `YYYY-MM`; exibição `America/Sao_Paulo`, `dd/mm/aaaa`.
- Logger com redaction de `salary*`, `benefits*`, `costTerms`.
- `revalidatePath`/`revalidateTag` após escritas.
