# Architecture: Cadastros base

## Visão Geral

**Antes (epic-001):**
- `business_units` existe só para leitura (nome e slug).
- Não há dinheiro, ano fiscal nem cadastro algum.
- A matriz de permissões já declara `pricing.edit` e `person.salary.view`.

**Depois:**
- Primitivas de dinheiro e de ano fiscal no domínio.
- Seis cadastros com grades anuais versionadas por revisão.
- Cálculo de custo diluído do prestador com paridade com a planilha.
- Tela "Cadastros e metas" com seis abas.

Tudo segue o molde de camadas do epic-001: `app → services → repositories/db`, com `domain` puro.

```
src/app/(app)/cadastros/<aba>?ano=2027
  layout.tsx  → assertCan(registry.view) antes do streaming (404 real); abas; seletor de ano
  page.tsx    → Server Component chama services.<cadastro>.list/get(actor, ano)
  actions.ts  → Server Actions (Zod) → services.<cadastro>.<escrita>(actor, input)
  │
  ▼
src/server/services
  businessUnits · goals · positions · referencePrices · costItems · providers · clients
    1. Zod parse                         2. assertCan(actor, ação, { buId? })
    3. withTransaction(session)          4. domain (custo, grade, cópia de ano, invariantes)
    5. repositories (session)            6. audit.record({ before, after }, { session })
    7. DTO (serializeProvider remove contrato/custo sem person.salary.view)
  │
  ├─ repositories/year-plans.ts  helper genérico de revisão: current · history · appendRevision
  └─ db/plugins/year-plan.ts     fiscalYear · revision · supersededAt · índice parcial único
                                 · bloqueia delete e qualquer update fora de supersededAt

src/domain (puro, sem I/O)
  money/   Cents · Bp · Decimal · round · parse/format BRL
  fiscal/  FiscalYear · MonthlyGrid<T> (12) · copyGrid(adjustBp?) · sum
  cost/    providerYearCost(plan, itemPrices) → { contractAnnual, thirteenth, itemsAnnual,
                                                   annual, monthly, hourly }
           positionAverageCost(...) · HOURS_PER_MONTH = 160
  reference/ hourlyFromMonthly · implicitMargin(refPrice, avgCost) · LOW_MARGIN_BP = 3500
  goals/   annualRevenue · validateThresholds
  registry/ cnpj (validação) · provider status · invariantes de arquivamento
```

### Modelo de grade anual (revisões)

Toda grade anual é um documento por **(entidade, ano fiscal, revisão)**:

```ts
{ <entityId>, fiscalYear: 2027, revision: 3, supersededAt: null, reason?: string,
  createdBy: UserProfileId, createdAt, ...payload }
```

- Índice único `(entityId, fiscalYear, revision)`.
- Índice parcial único `(entityId, fiscalYear)` com `supersededAt: null`, para que exista uma única revisão vigente.
- **Salvar:**
  1. lê a vigente e confere `expectedRevision`; se divergir, falha com `conflict`;
  2. grava `supersededAt` na vigente (único update permitido);
  3. insere a revisão `n+1`;
  4. audita.

  Os quatro passos rodam numa única transação.
- **Cópia de ano:** insere a revisão 1 do ano N+1 a partir da vigente do ano N. Falha com `conflict` se o ano N+1 já existir.

| Coleção | Entidade | Payload |
|---|---|---|
| `bu_goal_plans` | `buId` | `revenue: Cents[12]`, `marginTargetBp`, `thresholds` |
| `reference_price_plans` | `tableId` (constante: tabela global única) | `lines: { positionId, monthly: Cents[12] }[]`, `copiedFrom?: { year, adjustBp }` — **revisão da tabela inteira** (ajuste de 01/12/2026, ver Trade-offs 7) |
| `cost_item_price_plans` | `costItemId` | `monthly: Cents[12]` (por pessoa) |
| `provider_plans` | `providerId` (+ `buId` copiado) | `contract: Cents[12]`, `items: CostItemId[][12]` |

Cadastros simples (com `version`, `archivedAt` e `basePlugin` do epic-001):

| Coleção | Campos |
|---|---|
| `business_units` *(estender)* | `name`, `slug` (imutável), `directorProfileId?` |
| `positions` | `name`, `level: 'junior'\|'mid'\|'senior'` (único por par) |
| `cost_items` | `name`, `type: 'tool'\|'benefit'`, `vendor?`, `notes?` |
| `providers` | `name`, `email?`, `positionId`, `buId`, `status: 'active'\|'hiring'\|'offboarded'`, `startDate?`, `endDate?` |
| `clients` | `name`, `legalName`, `cnpj` (único entre não arquivados), `contacts[]` |

> **Nomes de chave:** o regex de redaction casa `salary|benefit|…`. Nenhuma chave do modelo pode conter `benefit`; o valor `'benefit'` no campo `type` é permitido. A chave `contract` entra no regex.

## Estrutura de Arquivos

### Raiz *(modificar)*
- `package.json`: adicionar `decimal.js` (versão exata).
- `scripts/seed.ts`: chama o seed de cadastros fictícios só quando `NODE_ENV !== 'production'`.

### src/domain (puro)
- `src/domain/money/decimal.ts`: instância `Decimal` configurada (precisão 40, `ROUND_HALF_UP`).
- `src/domain/money/cents.ts`: `Cents` branded, `cents()`, `sumCents`, `roundToCents(Decimal)`, `toDecimal`.
- `src/domain/money/bp.ts`: `Bp` branded, `applyBp`, `ratioToBp`.
- `src/domain/money/brl.ts`: `parseBRL('8.400,00') → Cents`, `formatBRL(Cents)`.
- `src/domain/money/index.ts`
- `src/domain/money/cents.test.ts`, `bp.test.ts`, `brl.test.ts`
- `src/domain/fiscal/fiscal-year.ts`: `FiscalYear` (2000–2100), `MONTHS`, `monthLabel`.
- `src/domain/fiscal/monthly-grid.ts`: `MonthlyGrid<T>` (tupla de 12), `sumGrid`, `copyGrid(grid, adjustBp?)`, `fillEvenly(annual)` (resto distribuído nos primeiros meses).
- `src/domain/fiscal/monthly-grid.test.ts`
- `src/domain/cost/constants.ts`: `HOURS_PER_MONTH = 160`.
- `src/domain/cost/provider-cost.ts`: `providerYearCost`.
- `src/domain/cost/position-average.ts`: `positionAverageCost`.
- `src/domain/cost/provider-cost.test.ts` (inclui o caso de referência), `position-average.test.ts`
- `src/domain/reference/reference-price.ts`: `hourlyFromMonthly`, `implicitMargin`, `LOW_MARGIN_BP`.
- `src/domain/reference/reference-price.test.ts`
- `src/domain/goals/goals.ts`: `annualRevenue`, `validateThresholds`.
- `src/domain/goals/goals.test.ts`
- `src/domain/registry/cnpj.ts`, `provider-status.ts`, `archive-rules.ts`
- `src/domain/registry/cnpj.test.ts`, `archive-rules.test.ts`
- `src/domain/shared/ids.ts` *(modificar)*: `PositionId`, `CostItemId`, `ProviderId`, `ClientId` e os `as*`.
- `src/domain/shared/errors.ts` *(modificar, se preciso)*: códigos `invalid_cnpj`, `duplicate_cnpj`, `year_exists`, `archive_blocked`, `item_not_priced`.

### src/server
- `src/server/db/plugins/year-plan.ts`: campos de revisão, índices e bloqueio de delete/update.
- `src/server/db/models/business-unit.ts` *(modificar)*: `directorProfileId`.
- `src/server/db/models/bu-goal-plan.ts`, `position.ts`, `reference-price-plan.ts`, `cost-item.ts`, `cost-item-price-plan.ts`, `provider.ts`, `provider-plan.ts`, `client.ts`
- `src/server/db/indexes.ts` *(modificar)*: registrar os modelos novos.
- `src/server/repositories/year-plans.ts`: helper genérico (`current`, `currentMany`, `history`, `appendRevision`, `createYear`).
- `src/server/repositories/business-units.ts` *(modificar)*: `create`, `update`, `archive`.
- `src/server/repositories/bu-goals.ts`, `positions.ts`, `reference-prices.ts`, `cost-items.ts`, `providers.ts`, `clients.ts`
- `src/server/services/business-units.ts` *(modificar)*: `list`, `create`, `update`, `archive` (com `pricing.edit`).
- `src/server/services/goals.ts`, `positions.ts`, `reference-prices.ts`, `cost-items.ts`, `providers.ts`, `clients.ts`
- `src/server/services/schemas/registry.ts`: schemas Zod de entrada (grade de 12 `Cents` inteiros ≥ 0, ano, CNPJ, contatos).
- `src/server/services/dto/business-unit.ts`, `goal-plan.ts`, `position.ts`, `reference-price.ts`, `cost-item.ts`, `provider.ts` (com `serializeProvider(actor, provider, plan?, cost?)`), `client.ts`
- `src/server/authz/actions.ts` *(modificar)*: `registry.view` e `registry.edit`.
- `src/server/authz/policy.ts` *(modificar)*:

  | Perfil | `registry.view` | `registry.edit` |
  |---|---|---|
  | Diretoria geral | all | all |
  | Diretor da BU | own_bu | own_bu |
  | Gestor | own_bu | none |
  | Leitura | none | none |

- `src/server/authz/nav.ts` *(modificar)*: item `/cadastros` "Cadastros e metas" (`registry.view`).
- `src/server/redact.ts` *(modificar)*: incluir `contract` no `SENSITIVE_KEY`.

### src/app
- `src/app/(app)/cadastros/layout.tsx`: checa `registry.view`; abas; seletor de ano fiscal (`?ano=`).
- `src/app/(app)/cadastros/page.tsx`: redireciona para a primeira aba permitida.
- `src/app/(app)/cadastros/loading.tsx`
- `src/app/(app)/cadastros/bus/page.tsx`, `actions.ts`
- `src/app/(app)/cadastros/cargos/page.tsx`, `actions.ts`
- `src/app/(app)/cadastros/tabela-referencia/page.tsx`, `actions.ts`
- `src/app/(app)/cadastros/itens/page.tsx`, `actions.ts`
- `src/app/(app)/cadastros/prestadores/page.tsx`, `actions.ts`
- `src/app/(app)/cadastros/prestadores/[id]/page.tsx`: plano anual e resumo de custo.
- `src/app/(app)/cadastros/clientes/page.tsx`, `actions.ts`

### src/components
- `src/components/registry/registry-tabs.tsx`, `fiscal-year-select.tsx`
- `src/components/registry/money-input.tsx`: entrada BRL que devolve `Cents`.
- `src/components/registry/monthly-grid-input.tsx`: 12 colunas mais total, para uma linha ou várias.
- `src/components/registry/revision-history.tsx`, `copy-year-dialog.tsx`
- `src/components/registry/business-units-table.tsx`, `business-unit-dialog.tsx`, `goal-plan-form.tsx`
- `src/components/registry/positions-table.tsx`, `position-dialog.tsx`
- `src/components/registry/reference-price-grid.tsx`: preço por mês mais a margem implícita quando permitido.
- `src/components/registry/cost-items-table.tsx`, `cost-item-dialog.tsx`
- `src/components/registry/providers-table.tsx`, `provider-dialog.tsx`, `provider-plan-form.tsx`
- `src/components/registry/provider-items-matrix.tsx`: itens × meses com checkbox.
- `src/components/registry/provider-cost-summary.tsx`
- `src/components/registry/clients-table.tsx`, `client-dialog.tsx`
- `src/lib/format.ts` *(modificar)*: `formatBRL` e `formatBp` delegando para `@/domain/money`.
- `src/lib/labels.ts` *(modificar)*: rótulos pt-BR de tipo de item, nível, status do prestador e meses.

### scripts e testes
- `scripts/seed-registry-dev.ts`: dados **fictícios**, idempotente.
- `tests/fixtures/reference/provider-cost.ts`: caso de referência de R$ 11.600,00/mês e R$ 72,50/h.
- `tests/integration/year-plans.repo.test.ts`: revisão, conflito, vigente única, cópia de ano, update proibido.
- `tests/integration/business-units.service.test.ts` *(modificar)*, `goals.service.test.ts`, `positions.service.test.ts`, `reference-prices.service.test.ts`, `cost-items.service.test.ts`, `providers.service.test.ts`, `clients.service.test.ts`
- `tests/integration/log-redaction.test.ts` *(modificar)*: `contract` redigido.
- `tests/permissions/matrix.test.ts` *(modificar)*: ações novas.
- `tests/permissions/registry-actions.test.ts`: perfil × escrita, prestador de outra BU.
- `tests/permissions/provider-salary.test.ts`: sem `person.salary.view`, o DTO não tem contrato nem custo, e a auditoria e o log não mostram o valor.
- `tests/setup/factories.ts` *(modificar)*: fábricas dos cadastros.
- `tests/e2e/registry.spec.ts`:
  - Diretoria cria meta 2027;
  - cadastra item e prestador e vê R$ 11.600,00;
  - copia o ano;
  - Diretor da BU não vê aba BUs e metas como editável.

### Docs *(modificar)*
- `docs/technical-context/BUSINESS_LOGIC.md` §1: nova regra de custo (grade, 13ª nota, itens, diluído).
- `docs/business-context/features/cadastros-base.md`: prestadores, itens de custo e ano fiscal.
- `docs/business-context/PRODUCT_STRATEGY.md`: D2, D3, D7 e D8 marcadas como resolvidas.
- `docs/technical-context/adr/0008-versionamento-e-congelamento.md`: emenda "grades anuais versionadas por revisão".
- `docs/technical-context/CODEBASE_GUIDE.md`: coleções novas.

### Coleções criadas
`bu_goal_plans`, `positions`, `reference_price_plans`, `cost_items`, `cost_item_price_plans`, `providers`, `provider_plans`, `clients`. A coleção `business_units` é estendida.

## Fases

| Fase | Conteúdo | Saída verificável |
|---|---|---|
| 1 | Dinheiro e ano fiscal (`domain/money`, `domain/fiscal`), `decimal.js`, plugin `year-plan` + repo genérico | Testes unitários e de integração do repo de revisões |
| 2 | BUs e metas: CRUD de BU, `bu_goal_plans`, ações novas, nav, abas, `goal-plan-form`, cópia de ano | Integração + permissão + tela |
| 3 | Cargos e tabela de referência (grade, R$/h, cópia com reajuste) | Integração + tela; margem implícita entra na fase 4 |
| 4 | Itens de custo, prestadores, plano anual, `providerYearCost`, `serializeProvider`, margem implícita, redaction `contract` | Caso de referência R$ 11.600 + testes de "não vaza contrato" |
| 5 | Clientes, seed fictício, E2E, docs | `pnpm verify` + `pnpm test:e2e` |

## ADRs Aplicáveis
- **ADR-001 · Next.js full-stack em app único:** telas como Server Components, escritas por Server Actions em `src/app/(app)/cadastros/*/actions.ts`.
- **ADR-002 · MongoDB Atlas + Mongoose com transações:**
  - Salvar uma grade (supersede + insert + auditoria) e arquivar com checagem de invariantes usam `withTransaction`, com a `session` em todos os repositórios.
  - Índices únicos garantem a revisão vigente única.
- **ADR-003 · Centavos inteiros e basis points:**
  - Toda grade é `Cents[12]` e percentuais (meta de margem, reajuste, limiares) são `Bp`.
  - Cálculo com `decimal.js`, arredondamento só no resultado e `parseBRL`/`formatBRL` só na borda.
- **ADR-004 · Domínio puro + camada de serviços:**
  - `providerYearCost`, `implicitMargin`, `copyGrid` e as validações ficam em `src/domain` com teste.
  - Telas só chamam `src/server/services`.
- **ADR-005 · Better Auth:** sem mudança; `getActor()` relê perfil e BUs a cada requisição.
- **ADR-008 · Versionamento e congelamento:**
  - Grades anuais versionadas por revisão imutável (`supersededAt`); cadastros com `archivedAt`.
  - Sem delete em nenhuma coleção nova.
  - Precisa de **emenda** registrando o modelo de revisão por ano fiscal.
- **ADR-009 · Permissões no servidor + auditoria:**
  - Ações `registry.view` e `registry.edit`; `serializeProvider` filtra por `person.salary.view`.
  - Auditoria na transação, com `contract` redigido.
  - **Criptografia em repouso pendente (ADR-011):** este épico não grava dado real.
- **ADR-010 · Markup por componente:** a tabela de referência é sanidade, não base de preço. Nenhum cálculo de preço neste épico.
- *ADR-006 (MCP) e ADR-007 (Amplify):* não se aplicam neste épico. Nenhuma operação é longa (o maior payload é uma grade de dezenas de linhas).

## Dependências Externas
- **npm:** `decimal.js`, versão exata no `package.json`, publicada há mais de 2 semanas.
- **Banco:** `MONGODB_URI` já existente, em replica set, porque as transações exigem.
- **Variáveis novas:** nenhuma.
- **Serviços externos:** nenhum. AWS KMS fica para a ADR-011.
- **Dados:** apenas fictícios (`scripts/seed-registry-dev.ts`). Valores reais ficam bloqueados até a ADR-011.

## Trade-offs e Alternativas
1. **Revisão por (entidade, ano) em vez de vigência por data:**
   - **Por que:** o usuário pensa em grades anuais de 12 meses, e a revisão torna cópia de ano, histórico e conflito triviais.
   - **Custo:** a ADR-008 falava em vigência por data e precisa de emenda. Consultar "o valor em 15/03" vira "revisão vigente do ano, mês 2", que é suficiente porque a granularidade é mensal.
2. **`supersededAt` como único update permitido numa grade:**
   - **Alternativa:** grade 100% append-only, com a vigente sendo a de maior `revision`. Mas aí o índice parcial único não garante uma vigente só, e toda leitura precisa ordenar.
   - **Escolha:** um update de metadado controlado pelo plugin, testado.
3. **Itens do prestador como `CostItemId[][12]` no plano (embutido) em vez de coleção de vínculos:**
   - **Por que:** é lido e gravado sempre junto com o contrato, numa revisão só, e o custo do ano sai de uma leitura.
   - **Custo:** consultar "quem usa o Figma em março" exige varrer os planos, o que é aceitável com 8–15 pessoas.
4. **Catálogo global com `registry.edit` own_bu:**
   - **Efeito:** o Diretor da BU edita itens e cargos que afetam outras BUs.
   - **Aceito** porque o escopo de 12 meses é só a BU Heineken.
   - **Reavaliar** ao abrir a segunda BU: catálogo passa a ser `pricing.edit`.
5. **Criptografia adiada:**
   - **Ganho:** reduz o escopo agora.
   - **Custo:** a migração para dado real fica bloqueada pela ADR-011, que precisa ser aceita até meados de dezembro para cumprir janeiro/2027.
   - **Alternativa recomendada e não escolhida:** criptografia na aplicação + AWS KMS neste épico.
6. **Custo diluído (anual ÷ 12) em vez de caixa:** mantém a paridade com a planilha e não pune dezembro em propostas. A visão de caixa pode ser derivada do mesmo plano depois.

7. **Tabela de referência com revisão da tabela inteira (ajuste de 01/12/2026, Execution → opção A):**
   - **Antes:** uma revisão por cargo (`positionId`).
   - **Agora:** um documento por ano com todas as linhas; cada salvamento da grade é uma revisão.
   - **Por que:** o design aprovado (GATE-D) mostra "Revisão 4" no topo da aba, histórico da grade e "Salvar revisão 5 · N células em M cargos". Com revisão por cargo isso não existe.
   - **Custo:** o histórico de um cargo isolado sai da comparação entre revisões da tabela (aceitável: dezenas de linhas).

## Verificação de Consistência
- Os itens 1 a 14 do escopo do `context.md` têm arquivos aqui:
  - 1–2 → `domain/money` e `domain/fiscal`
  - 3 → `year-plan` + `year-plans` repo
  - 4 → `bus/` e `goals`
  - 5 → `cargos/` e `positions`
  - 6 → `tabela-referencia/`, `reference-prices` e `domain/reference`
  - 7 → `itens/` e `cost-items`
  - 8 → `prestadores/`, `providers` e `domain/cost`
  - 9 → `clientes/`, `clients` e `domain/registry/cnpj`
  - 10 → `authz/*`, `redact.ts` e `dto/provider.ts`
  - 11 → `app/(app)/cadastros/*`, `components/registry/*` e `nav.ts`
  - 12 → `seed-registry-dev.ts`
  - 13 → `tests/*`
  - 14 → Docs
- As regras de negócio 1–23 estão cobertas pelo domínio (1–3, 5, 7–10, 12, 14, 20–22), pelo plugin/repo (13, 19), pelo authz/DTO (11, 15–17), pela auditoria (18) e pela restrição de dados (23).
- O excluído no `context.md` (criptografia, alocação, propostas, MCP, importação, deploy) não aparece na estrutura de arquivos.
- Comparado e alinhado em 01/12/2026 · Tech Lead (Strategy).
