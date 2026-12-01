# Convenções de Código · BU Manager

> Atualizado por `/engineer:discover` em 2026-12-01 a partir do código (épicos 001 e 002).
> As pastas marcadas como **planejado** ainda não existem. Árvore completa e coleções: [CODEBASE_GUIDE.md](../CODEBASE_GUIDE.md).

## Estrutura (detectada)

```
src/
├── app/                         # UI + adaptadores (Server Components, Server Actions, Route Handlers)
│   ├── (auth)/login/
│   ├── (app)/                   # área autenticada: layout com sidebar
│   │   ├── _lib/                # runAction, helpers de página
│   │   ├── cadastros/<aba>/     # page.tsx · actions.ts · loading.tsx (por aba)
│   │   ├── usuarios/  agentes/auditoria/
│   ├── api/auth/[...all]/       # Better Auth
│   └── api/{mcp,jobs,export}/   # planejado
├── proxy.ts                     # Next 16 (antigo middleware): só redireciona sem sessão
├── domain/                      # PURO: money, fiscal, cost, goals, reference, registry, access, shared
├── server/                      # tudo com 'server-only'
│   ├── services/                # casos de uso + dto/ (serializadores) + schemas/ (Zod)
│   ├── authz/                   # actions, policy (matriz de perfis), can/assertCan, nav
│   ├── audit/                   # record() → audit_events (append-only)
│   ├── auth/                    # Better Auth, getActor()
│   ├── repositories/            # acesso a dados por agregado (+ year-plans genérico)
│   ├── db/                      # connection, transaction, models/, plugins/year-plan, indexes
│   ├── env.ts · log.ts · redact.ts · request-context.ts
│   └── mcp/ jobs/ integrations/ # planejado
├── components/
│   ├── ui/                      # shadcn (não editar à mão fora do necessário)
│   ├── feedback/                # notify, kpi-card, empty-state, status-badge, margin-badge
│   ├── shell/ users/ audit/
│   └── registry/                # cadastros: MonthlyGrid, GridActionBar, diálogos, tabelas
└── lib/                         # format, labels, cn (sem regra de negócio)
scripts/                         # seed.ts, seed-registry-dev.ts, indexes.ts
tests/{fixtures/reference, integration, permissions, setup, e2e}/
```

## Padrão de arquitetura

**Domínio puro + Service Layer + Repository** (não MVC).

| Conceito clássico | Neste projeto |
|---|---|
| Controller / route | Server Action em `app/**/actions.ts` (adaptador fino via `runAction`), Route Handler; ferramenta MCP (planejado) |
| Service | `src/server/services/<agregado>.ts`, exporta um objeto `xService` |
| Repository | `src/server/repositories/<agregado>.ts`, exporta um objeto `xRepo` |
| Model | Mongoose em `src/server/db/models` |
| Tipos e regras | `src/domain/<área>`: funções puras, `DomainError` com `code` |
| DTO | `src/server/services/dto/*`. Filtra campos por permissão (ex.: `serializeProvider` sem `cost` e `contract`). |
| Enums / status | `as const` em inglês no domínio (ex.: `ROLES`, status do prestador); rótulos pt-BR em `src/lib/labels.ts` |

## Regras de dependência (garantidas por `eslint-plugin-boundaries`)

| Camada | Pode importar |
|---|---|
| `domain` | só `domain` (sem Node, Next, Mongoose ou I/O) |
| `lib` | `lib`, `domain` |
| `components` | `components`, `lib`, `domain` (**nunca** `app` nem `server`) |
| `app` | `app`, `components`, `lib`, `domain`, `services`, `auth`, `authz` |
| `services` | `services`, `domain`, `authz`, `audit`, `repositories`, `db`, `auth`, server-core |
| `repositories` | `repositories`, `db`, `domain`, server-core |
| `db` | `db`, `domain`, server-core (**não** importa repositórios) |

Além disso, `no-restricted-imports` bloqueia `@/server/repositories/*`, `@/server/db/*` e `@/server/audit/*` fora de `src/server` (ADR-004).

## Nomenclatura

| Item | Padrão |
|---|---|
| Arquivos | `kebab-case.ts(x)`; testes ao lado: `*.test.ts` |
| Componentes React | `PascalCase` |
| Serviços / repositórios | `xService` / `xRepo` (objeto com métodos) |
| Ação de autorização | `'<área>.<verbo>'` (ex.: `registry.edit`, `person.salary.view`, `pricing.edit`) |
| Ação de auditoria | `'<entidade>.<verbo>'` (ex.: `position.create`) |
| Identificadores de código | inglês |
| Textos de UI | pt-BR exatos do `design.md` da feature |
| Dinheiro / percentual | `Cents`, `Bp` (branded) |
| Erros | `DomainError` com `code` (`conflict`, `year_exists`, `archive_blocked`…) |
| Branches | `feat/…`, `fix/…`, `docs/…`, `chore/…` |
| Commits | Conventional Commits em pt-BR |

## Fluxos

- **Leitura:** a página (Server Component) chama `getActor()` e depois `xService.get(actor, …)`. O serviço faz `assertCan`, lê do repositório e devolve o DTO filtrado. A checagem de 404 fica no `layout.tsx` do segmento, antes do streaming.
- **Escrita:** o Client Component chama a Server Action, recebida **como prop**. A action faz `runAction((actor) => xService.y(actor, input))`. O serviço segue Zod `parse` → `assertCan` → `withTransaction(repo + record)`. A action termina com `revalidatePath`.
- **Grades anuais (ADR-008, emenda):** usam o plugin `yearPlanPlugin` e `createYearPlanRepo`. Cada `save` cria a revisão `n+1` e marca a anterior com `isCurrent: false`. Uma revisão desatualizada gera `conflict`, com quem salvou e quando.
- **Agente (planejado):** `POST /api/mcp`, com `Actor{origin:'agent'}` e o mesmo serviço. Uma ação crítica vira `PendingAction`.

## Exemplo real: serviço (`positions.create`)

```ts
async create(actor: Actor, raw: CreatePositionInput): Promise<PositionDTO> {
  assertCan(actor, 'registry.edit')
  const input = CreatePositionInput.parse(raw)
  const created = await withTransaction(async (session) => {
    const p = await positionsRepo.insert(input, { session })
    await record(actor, { action: 'position.create', entity: 'position', entityId: p.id,
      before: null, after: snapshot(p) }, { session })
    return p
  })
  return toPositionDTO(created, new Map())
}
```

## Exemplo real: Server Action

```ts
'use server'
export async function createCostItem(input: CreateCostItemInput) {
  return done(await runAction((actor) => costItemsService.create(actor, input)))
}
```

## Convenções de UI

- Server Components por padrão. Use `'use client'` só para interatividade e passe as Server Actions como props.
- **Formulários:** RHF + Zod com `mode: 'onTouched'` (feedback-states 1.5.0). Erros via `FieldError`; falha de rede via `notifyError`, toast com região `assertive`.
- **Grades:** use `MonthlyGrid` + `useGridDraft` + `GridActionBar`.
  - Navegação por roving tabindex. Durante a edição, `useMarkEditing` trava o seletor de ano.
  - O contêiner de scroll precisa ser `relative`. Sem isso, o texto `sr-only` das células alarga a página.
- **Chamadas com timeout:** use `callAction` (15 s), com o erro tratado por `reportSaveError`.
- **Estados de carregamento:** `loading.tsx` fica em cada aba, nunca na raiz de um segmento que redireciona.

## Outras convenções

- Não passe objetos Mongoose a Client Components; serialize em DTOs.
- A conexão Mongoose fica em cache global (`src/server/db/connection.ts`). Scripts rodam com `tsx --conditions=react-server`.
- Use `new Model(data).save({ session })` em vez de `Model.create` (tipagem do Mongoose 9).
- Índice parcial do MongoDB não aceita `field: null`. Use um boolean (`isCurrent`) ou `{ $type: 'null' }`.
- **Datas:** competência por ano fiscal (= ano civil) e `MonthlyGrid<T>` como tupla de 12 meses. Exiba em `dd/mm/aaaa`, no fuso `America/Sao_Paulo`.
- **Logs:** o logger faz redaction por regex de chave em `src/server/redact.ts`. O regex cobre `salary`, `contract`, `benefit`, `costterm`, `encargo`, `authorization`, `cookie`, `token`, `secret` e `password`. Por isso, nenhuma chave não sensível pode conter esses termos.
