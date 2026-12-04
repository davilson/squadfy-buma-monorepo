# Architecture: Propostas e precificação (epic-003)

## Visão Geral

**Antes (epic-002):**
- Há cadastros com custo:
  - custo mensal diluído do prestador (`providerYearCost`);
  - custo médio por cargo + nível (`positionAverageMonthlyCost`);
  - tabela de referência, metas da BU com `marginTargetBp`, e clientes.
- Não existe proposta, componente, cenário nem funil.
- A matriz de permissões já declara `proposal.edit`, `proposal.approve` e `proposal.set_outcome`.

**Depois:**
- Domínio de precificação e máquina de estados puros.
- Três coleções novas:
  - `proposals`: cabeçalho e status;
  - `proposal_versions`: cenários e snapshot;
  - `pricing_default_plans`: padrões de alíquota e markup por ano, com revisão.
- Serviços de proposta, de padrões e de resolução de custos.
- Telas de Propostas e a aba Precificação em Cadastros.

Mesmo molde de camadas: `app → services → repositories/db`, com `domain` puro.

```
src/app/(app)/propostas/…            Server Components + Server Actions (Zod)
  │
  ▼
src/server/services
  proposals          create · updateHeader · archive · list · get
  proposal-scenarios saveScenario · addScenario · duplicateScenario · renameScenario
                     · setPrimary · archiveScenario · compare
  proposal-workflow  submit · approve · reject · markSent · markNegotiating · revise
                     · markWon · markLost
  pricing-defaults   get · save · copyYear                        (pricing.edit)
  cost-inputs        resolveCostInputs(scenario, period)  ← interno, sem actor; só serviços chamam
    1. Zod parse   2. assertCan(actor, ação, { buId })   3. withTransaction(session)
    4. domain (pricing, status, approval, renewal, snapshot)
    5. repositories (session)   6. audit.record(totais, nunca custo por pessoa)
    7. DTO: serializeProposalVersion remove custo por pessoa sem person.salary.view
  │
  ├─ repositories/proposals.ts           (basePlugin, noDelete, archivedAt, version)
  ├─ repositories/proposal-versions.ts   (noDelete; update só enquanto frozenAt = null)
  └─ repositories/pricing-defaults.ts    (createYearPlanRepo — plugin year-plan)

src/domain (puro)
  pricing/  period · squad-cost · component-pricing · proposal-pricing · rounding
            · reference-sanity · defaults · fte
  proposal/ status (máquina de estados) · approval · renewal · validity · snapshot
```

### Fluxo de cálculo (domínio)

```
CostInputs (resolvidos no servidor)              Scenario (entrada do usuário)
  monthlyCost(itemRef, year) → { cents, sourceYear, source } ─┐
  referencePrice(positionId, year, month) → Cents | null      │
                                                              ▼
period(startMonth, durationMonths) → YearMonth[]
squadItemCost(item, period, costInputs) → { cost: Decimal, months[], fallbacks[], error? }
componentPricing(component, period, costInputs) → { cost, grossBeforeDiscount, discount,
                                                    net, tax, gross, profit }   (Decimal)
proposalPricing(scenario, costInputs, marginTargetBp | null)
  → totais + margens (netMarginBp, grossMarginBp, effectiveMarkupBp) + distância da meta
    + fte + alerts[]  → rounding.apply(policy) → PricingResult (Cents/Bp)
```

> **Nomes de chave:** `src/server/redact.ts` mascara chaves que contêm `salary|contract|benefit|…`. Por isso:
> - o valor do contrato da proposta se chama **`grossCents`**;
> - o valor sem imposto se chama `netCents`;
> - o modelo de contrato é `billingModel`;
> - o contrato anterior da renovação é `previousGrossCents`.
>
> Nenhuma chave do modelo pode conter `contract`, para a auditoria não mascarar o valor da proposta.

### Modelo de dados

**`proposals`** (`basePlugin` + `noDeletePlugin` + `archivedAt`):

| Campo | Tipo |
|---|---|
| `buId`, `clientId` | ObjectId |
| `title` | string |
| `billingModel` | `'monthly_allocation' \| 'fixed_scope' \| 'hour_bank'` |
| `startMonth` | `{ year, month }` (month 0–11) |
| `durationMonths` | 1–60 |
| `winProbabilityBp` | 0–10.000 |
| `validUntil` | Date \| null |
| `links` | `{ docsUrl?, commercialUrl? }` |
| `renewal` | `null \| { kind: 'proposal', proposalId } \| { kind: 'manual', label, previousGrossCents }`, `decreaseReason?` |
| `status` | `draft \| in_approval \| approved \| sent \| negotiating \| won \| lost` |
| `currentVersionId`, `currentVersionNumber` | ObjectId, number |
| `ownerProfileId` | quem criou |
| `outcome` | `null \| { kind: 'won', at, versionId } \| { kind: 'lost', at, reason, comment? }` |
| `decisions[]` | `{ kind: 'submitted' \| 'approved' \| 'rejected' \| 'sent' \| 'negotiating' \| 'revised' \| 'won' \| 'lost', versionNumber, by, at, comment? }` (append-only) |

Índices:
- `(buId, status, updatedAt)`;
- `(clientId)`;
- `(renewal.proposalId)`.

**`proposal_versions`** (`noDeletePlugin`; o hook bloqueia update quando `frozenAt != null`, exceto ao gravar `outcome`):

| Campo | Tipo |
|---|---|
| `proposalId`, `number` | único `(proposalId, number)` |
| `scenarios[]` | `{ id, name, isPrimary, archivedAt?, components[] }` |
| `components[]` | `{ kind, markupBp, discount: { kind: 'bp' \| 'cents', value }, taxRateBp, squadItems[], directCosts[] }` |
| `squadItems[]` | `{ id, kind: 'provider' \| 'profile' \| 'hire', providerId?, positionId, dedicationBp, startOffset, months, label? }` |
| `directCosts[]` | `{ id, description, amountCents, recurrence: 'monthly' \| 'one_time' }` |
| `defaultsRef` | `{ fiscalYear, revision }` dos padrões usados ao criar os componentes |
| `frozenAt` | Date \| null |
| `snapshot` | `null \| VersionSnapshot` |
| `outcome` | `null \| 'approved' \| 'rejected' \| 'superseded'` |
| `updatedAt`, `updatedBy` | controle de conflito (`expectedUpdatedAt`) |

**`VersionSnapshot`** (gravado no envio; regra 13):

```ts
{
  referenceDate,
  marginTarget: { buId, fiscalYear, revision, bp } | null,
  referenceTable: { fiscalYear, revision }[],
  costs: {
    itemId,
    months: {
      year, month, monthlyCents, sourceYear,
      source: { kind: 'provider', providerId, planRevision }
            | { kind: 'average', positionId, providerCount }
    }[]
  }[],
  results: { scenarioId, result: PricingResult }[]
}
```

**`pricing_default_plans`** (plugin `year-plan`; entidade constante `global`):

```ts
payload: {
  taxRateBp: Bp,
  markupBp: { squad: Bp, infra: Bp, licenses: Bp, vendors: Bp, media_other: Bp }
}
```

Uma revisão por ano fiscal, com cópia N → N+1. O seed cria 2026 e 2027 com 2.000 bp de alíquota e 5.000 bp de markup em todos os componentes.

### Resolução de custos (`services/cost-inputs.ts`)

- **Prestador nomeado:**
  - custo mensal diluído do ano (`providerYearCost` sobre o plano vigente + preços dos itens);
  - fonte: `{ providerId, planRevision }`;
  - item vinculado sem preço (`item_not_priced`) → o mês fica sem custo (`cost_not_available`).
- **Perfil genérico ou vaga:**
  - média do custo **anual** dos prestadores `active` do cargo + nível **da BU da proposta** (`positionAverageMonthlyCost`);
  - **independe do actor**, para que o número da proposta não mude conforme quem abre;
  - nunca mistura BUs: a média global permitia deduzir, por subtração, o custo de uma pessoa de outra BU (decisão de 03/12/2026);
  - sem prestador ativo do cargo na BU → `cost_not_available`.
  - O valor só é exposto a quem tem `person.salary.view` na BU.
- **Fallback de ano (regra 4):** para cada ano do período sem custo, usa o ano anterior mais próximo com custo e registra `sourceYear`. Se não houver nenhum ano com custo → `cost_not_available`.
- **Escopo de carga:** os custos são carregados uma vez por ano fiscal do período, com consultas em lote (`currentMany`), nunca por item.

## Estrutura de Arquivos

### src/domain (puro)
- `src/domain/pricing/components.ts`: `COMPONENT_KINDS`, `ComponentKind`, `Discount`.
- `src/domain/pricing/period.ts`:
  - `YearMonth`, `period(start, duration)`;
  - `itemMonths(period, startOffset, months)`, com a validação de que o item cabe no período.
- `src/domain/pricing/squad-cost.ts`: `squadItemCost(item, months, monthlyCost)` → custo `Decimal`, meses, fallbacks e erro.
- `src/domain/pricing/component-pricing.ts`: `componentPricing(...)`, a cascata da regra 6 com as restrições.
- `src/domain/pricing/proposal-pricing.ts`: `proposalPricing(...)`, com totais, margens, distância da meta e alertas.
- `src/domain/pricing/rounding.ts`:
  - `RoundingPolicy`, `applyRounding(exact, policy)`;
  - a política vigente fica numa constante única, fixada pelo caso MyBar.
- `src/domain/pricing/reference-sanity.ts`: `REFERENCE_DEVIATION_BP = 2000`, `referenceAlert(...)`.
- `src/domain/pricing/fte.ts`: `scenarioFte(items, durationMonths)`.
- `src/domain/pricing/defaults.ts`: `PricingDefaults`, `INITIAL_DEFAULTS`, `validateDefaults`.
- Testes:
  - `src/domain/pricing/period.test.ts`, `squad-cost.test.ts`, `component-pricing.test.ts`, `proposal-pricing.test.ts`, `rounding.test.ts`, `reference-sanity.test.ts`, `fte.test.ts`;
  - `src/domain/pricing/mybar-2027.reference.test.ts`: caso de referência, que lê `tests/fixtures/reference/mybar-2027.ts`.
- `src/domain/proposal/status.ts`:
  - `ProposalStatus`, `transition(status, event)` → próximo status ou `invalid_transition`;
  - `canArchive`, `isFinal`.
- `src/domain/proposal/approval.ts`: `approvalCommentRequired(netMarginBp, target | null)`.
- `src/domain/proposal/renewal.ts`: `renewalDelta(current, previous)` → `{ deltaCents, deltaBp }` e `decreaseReasonRequired`.
- `src/domain/proposal/validity.ts`: `validityState(validUntil, today)` → `'ok' | 'expiring' | 'expired' | 'missing'` (`EXPIRY_WARNING_DAYS = 7`).
- `src/domain/proposal/submission.ts`: `submissionBlockers(proposal, primaryResult)`, com as pré-condições da regra 15.
- `src/domain/proposal/snapshot.ts`:
  - tipos `VersionSnapshot`;
  - `costInputsFromSnapshot(snapshot)`, para recalcular sem banco.
- Testes:
  - `src/domain/proposal/status.test.ts`, `approval.test.ts`, `renewal.test.ts`, `validity.test.ts`, `submission.test.ts`;
  - `src/domain/proposal/snapshot.test.ts`: invariante "recalcular do snapshot = resultado gravado".
- `src/domain/shared/ids.ts` *(modificar)*: `ProposalId`, `ProposalVersionId`, `ScenarioId` e os `as*`.
- `src/domain/shared/errors.ts` *(modificar)*:
  - novos códigos: `cost_not_available`, `discount_exceeds_value`, `invalid_tax_rate`, `item_outside_period`, `scenario_limit`, `primary_scenario_required`, `submission_blocked`, `comment_required`, `version_frozen`;
  - `invalid_transition` já existe.

### tests/fixtures
- `tests/fixtures/reference/mybar-2027.ts`: insumos agregados e resultado esperado das células da planilha. Entregue pelo responsável pelo produto, **sem salário individual**.

### src/server
- `src/server/db/models/proposal.ts`, `proposal-version.ts`, `pricing-default-plan.ts`
- `src/server/db/indexes.ts` *(modificar)*: registrar os três modelos.
- `src/server/repositories/proposals.ts`:
  - `create`, `findById`, `list({ buIds, statuses, clientId })`, `updateHeader(expectedVersion)`;
  - `setStatus(..., decision)` com `$push decisions`;
  - `archive`.
- `src/server/repositories/proposal-versions.ts`:
  - `create`, `findCurrent`, `findByNumber`, `listByProposal`;
  - `saveScenarios(expectedUpdatedAt)`, que falha com `version_frozen` se congelada;
  - `freeze(snapshot)`, `setOutcome`.
- `src/server/repositories/pricing-defaults.ts`: `createYearPlanRepo` com a entidade `global`.
- `src/server/services/cost-inputs.ts`: `resolveCostInputs(scenarios, period, { session })` e `referencePrices(years)`.
- `src/server/services/pricing-defaults.ts`: `get`, `save` e `copyYear` (`pricing.edit`; leitura com `registry.view`).
- `src/server/services/proposals.ts`:
  - `create`: cria a proposta + a versão 1 com o cenário "Completo" e os componentes a partir dos padrões, numa transação;
  - `updateHeader`, `archive`;
  - `list`: DTO de cartão com status, cliente, valor do cenário principal, margem, probabilidade e validade;
  - `get`: detalhe + versões + decisões;
  - `renewalCandidates`: propostas ganhas da mesma BU e cliente.
- `src/server/services/proposal-scenarios.ts`:
  - `saveScenario`: substitui o cenário inteiro com `expectedUpdatedAt`; recalcula e devolve o resultado;
  - `addScenario`, `duplicateScenario`, `renameScenario`, `setPrimary`, `archiveScenario`;
  - `compare`: resultados de todos os cenários ativos da versão atual.
- `src/server/services/proposal-workflow.ts`: `submit`, `approve`, `reject`, `markSent`, `markNegotiating`, `revise`, `markWon` e `markLost`. Cada um:
  1. valida a transição no domínio;
  2. checa a permissão;
  3. executa a transação: status + `decisions` + versão (congelar, outcome ou criar N+1) + auditoria.
- `src/server/services/schemas/proposal.ts`: schemas Zod do cabeçalho, do cenário (componentes, itens e custos diretos), das transições e dos padrões.
- `src/server/services/dto/proposal.ts`:
  - `ProposalCardDTO`, `ProposalDetailDTO`, `ScenarioDTO`, `PricingResultDTO`, `ScenarioComparisonDTO`;
  - **`serializeProposalVersion(actor, buId, version, results)`**: omite `monthlyCents` por item e por mês, além dos custos de item, quando `!canSeeContract(actor, buId)` (reusa `dto/provider.ts`). Os custos agregados por componente continuam.
- `src/server/services/dto/pricing-defaults.ts`
- `src/server/authz/actions.ts` *(modificar)*: `proposal.view: 'Ver propostas'`.
- `src/server/authz/policy.ts` *(modificar)*:

  | Perfil | `proposal.view` |
  |---|---|
  | Diretoria geral | all |
  | Diretor da BU | own_bu |
  | Gestor | own_bu |
  | Leitura | own_bu |

  Ações existentes, sem mudança: `proposal.edit`, `proposal.approve` (só diretor da BU, own_bu) e `proposal.set_outcome`.
- `src/server/authz/nav.ts` *(modificar)*: item `/propostas` "Propostas" (`proposal.view`).
- `src/server/audit/redact.ts` *(revisar, sem mudança esperada)*: confirmar que `grossCents`, `netCents` e `marginBp` **não** são mascarados e que o snapshot nunca entra em `before/after`.
- `scripts/seed.ts` *(modificar)*:
  - padrões de 2026 e 2027;
  - 1 proposta fictícia em rascunho e 1 aprovada, com cenários "Completo" e "Enxuto", só com prestadores fictícios.

### src/app
- `src/app/(app)/propostas/layout.tsx`: `assertCan(proposal.view)` antes do streaming (404 real).
- `src/app/(app)/propostas/page.tsx`:
  - lista e kanban (`?view=kanban|lista`), com filtros de status e cliente;
  - escopo de BU pelo `bu-cookie`.
- `src/app/(app)/propostas/loading.tsx`, `error.tsx`
- `src/app/(app)/propostas/actions.ts`: `createProposal`, `archiveProposal`.
- `src/app/(app)/propostas/nova/page.tsx`
- `src/app/(app)/propostas/[id]/layout.tsx`:
  - cabeçalho com status, versão, validade e ações do funil;
  - abas: Resumo, Precificação, Cenários.
- `src/app/(app)/propostas/[id]/page.tsx`: resumo, renovação, histórico de versões e decisões.
- `src/app/(app)/propostas/[id]/actions.ts`: `updateHeader`, `submit`, `approve`, `reject`, `markSent`, `markNegotiating`, `revise`, `markWon`, `markLost`.
- `src/app/(app)/propostas/[id]/precificacao/page.tsx`: editor do cenário selecionado (`?cenario=`), com a cascata.
- `src/app/(app)/propostas/[id]/precificacao/actions.ts`: `saveScenario`, `addScenario`, `duplicateScenario`, `renameScenario`, `setPrimary`, `archiveScenario`.
- `src/app/(app)/propostas/[id]/cenarios/page.tsx`: comparação lado a lado.
- `src/app/(app)/cadastros/precificacao/page.tsx`, `actions.ts`, `loading.tsx`: padrões por ano.
- `src/app/(app)/cadastros/_lib/registry.ts` *(modificar)*: aba "Precificação".

### src/components
- `src/components/proposals/proposals-table.tsx`, `proposals-kanban.tsx`, `proposal-card.tsx`
- `src/components/proposals/proposal-status-badge.tsx`, que estende `feedback/status-badge`.
- `src/components/proposals/validity-badge.tsx`
- `src/components/proposals/proposal-header-form.tsx`: cliente, modelo, início, duração, probabilidade, validade e links.
- `src/components/proposals/renewal-fields.tsx`
- `src/components/proposals/scenario-tabs.tsx`
- `src/components/proposals/component-editor.tsx`: markup, desconto % ou R$, alíquota.
- `src/components/proposals/squad-items-table.tsx`, `squad-item-dialog.tsx`, `direct-costs-table.tsx`
- `src/components/proposals/pricing-cascade.tsx`: componente de domínio "cascata" do design-context.
- `src/components/proposals/margin-readings.tsx`: as três leituras + distância da meta; usa `feedback/margin-badge`.
- `src/components/proposals/pricing-alerts.tsx`
- `src/components/proposals/scenario-comparison.tsx`
- `src/components/proposals/version-history.tsx`, `decision-timeline.tsx`
- `src/components/proposals/submit-dialog.tsx`: bloqueios e motivo da renovação.
- `src/components/proposals/approve-dialog.tsx`, `reject-dialog.tsx`, `lost-dialog.tsx`, `won-dialog.tsx`
- `src/components/registry/pricing-defaults-form.tsx`
- Reuso: `registry/money-input`, `combobox`, `fiscal-year-select`, `copy-year-dialog`, `revision-history`, `unsaved-changes` e `feedback/*`.
- `src/lib/labels.ts` *(modificar)*: rótulos pt-BR de status, componentes, modelos de contrato e motivos de perda.

### tests
- Integração:
  - `tests/integration/pricing-defaults.test.ts`;
  - `tests/integration/proposals.test.ts`: criação, cabeçalho, arquivamento e lista escopada por BU;
  - `tests/integration/proposal-scenarios.test.ts`: salvar, conflito, limite de 4, principal, fallback de ano, `cost_not_available`;
  - `tests/integration/proposal-workflow.test.ts`: todas as transições, congelamento, recálculo do snapshot, versão congelada imutável, revisar → N+1, reprovação, comentário obrigatório, renovação com Δ < 0, auditoria na mesma transação (rollback).
- `tests/permissions/proposals.test.ts`:
  - perfil × ação para view, edit, approve e set_outcome;
  - Diretoria geral **não** aprova;
  - diretor de outra BU recebe `forbidden`;
  - **"não retorna custo de pessoa"** sem `person.salary.view`;
  - a auditoria não contém custo por pessoa.
- `tests/e2e/proposals.spec.ts`: criar → montar Squad + Infra → enviar → aprovar com comentário (abaixo da meta) → marcar enviada → ganha; e perdida com motivo.
- `tests/e2e/pricing-defaults.spec.ts`

### docs *(modificar)*
- `docs/technical-context/BUSINESS_LOGIC.md` §2–3: D4, D5 e D6 resolvidas, regra do ano/fallback, cenários, revisão, reprovação, renovação e limiar de sanidade.
- `docs/technical-context/adr/0010-precificacao-markup-por-componente.md`: emenda com D4–D6 e a política de arredondamento.
- `docs/technical-context/adr/0008-versionamento-e-congelamento.md`: emenda com versão × cenário, reprovação e revisão.
- `docs/technical-context/API_SPECIFICATION.md`: Server Actions reais.
- `docs/technical-context/CODEBASE_GUIDE.md`: coleções `proposals`, `proposal_versions` e `pricing_default_plans`; troca `tax_rates`.
- `docs/business-context/PRODUCT_STRATEGY.md`: D4, D5 e D6 resolvidas.
- `docs/business-context/features/propostas-precificacao.md`

## ADRs Aplicáveis
- **ADR-003 · Centavos e basis points:**
  - `Cents`/`Bp` em todo o modelo; cascata em `Decimal`.
  - Arredondamento único por valor exibido, num só módulo (`pricing/rounding.ts`).
- **ADR-004 · Domínio puro + serviços:**
  - Toda fórmula, transição e pré-condição fica em `src/domain/pricing` e `src/domain/proposal`, com teste.
  - `cost-inputs` só resolve dados; não calcula preço.
  - Telas chamam só os serviços (lint `boundaries`).
- **ADR-010 · Markup por componente:**
  - Componentes com markup, desconto e alíquota próprios; gross-up; meta comparada à margem s/ valor sem imposto; DTO com as três leituras.
  - Tabela de referência só como alerta.
  - Emenda: D4 (desconto antes do gross-up), D5 (padrão editável por ano) e D6 (padrão sem piso).
- **ADR-008 · Versionamento e congelamento:**
  - Versão imutável após o envio, com snapshot completo e recálculo idêntico.
  - Rascunho vivo.
  - Padrões por ano com revisão (emenda das grades anuais).
  - Nada é apagado: `archivedAt` e `noDeletePlugin`.
- **ADR-002 · MongoDB + transações:** criar (proposta + versão), cada transição (status + decisão + versão + auditoria) e revisar (versão anterior + N+1 + status) rodam em `withTransaction`, com `session` em todos os repositórios.
- **ADR-009 · Permissões + auditoria:**
  - `assertCan` em todo serviço: `proposal.view`, `edit`, `approve` e `set_outcome`, com `{ buId }`.
  - Serializador por campo para custo de pessoa.
  - `audit_events` com totais e decisões.
- **ADR-005 · Better Auth:** sem mudança; o actor vem de `get-actor`.
- **ADR-006 · MCP:** fora do escopo. Os serviços já são a fronteira única e recebem `actor.origin`, prontos para a Fase 5.
- **ADR-007 · Amplify:**
  - Nada longo: o cálculo é em memória (≤ 4 cenários × 5 componentes × dezenas de itens × ≤ 60 meses).
  - Custos carregados em lote por ano.

## Dependências Externas
- **Planilha MyBar 2027:**
  - Entregue pelo responsável pelo produto antes da execução.
  - Vira `tests/fixtures/reference/mybar-2027.ts` no formato `{ components: { kind, costCents, markupBp, taxRateBp }[], expected: { netCents, grossCents, … } }`.
  - Só valores agregados.
- **MongoDB replica set:** `MONGODB_URI`, já existente (`mongodb://localhost:27017/bu_manager?replicaSet=rs0` em dev; `mongodb-memory-server` nos testes).
- **Variáveis de ambiente:** nenhuma nova.
- **Pacotes npm:** nenhum novo.
- **Serviços externos:** nenhum.
- **Design:** `docs/.cortex/sessions/epic-003-propostas-precificacao/design/design.md`, a produzir via `/cortex:design`.
  - Referências: `docs/assets/screens.pdf` telas 4–8 e componentes "cascata" e "KPI card" de `docs/design-context/custom-components.md`.
- **Linear:** não configurado (rastreamento manual).

## Trade-offs e Alternativas
1. **Custo de perfil genérico: média da BU da proposta, independente do actor.**
   - Alternativa A: reusar `averageCostsByPosition`, que filtra pelas BUs em que o actor vê salário. Rejeitada porque o mesmo cenário daria números diferentes para usuários diferentes e o snapshot não seria reprodutível.
   - Alternativa B: média global (todas as BUs). Rejeitada em 03/12/2026: com uma pessoa do cargo na BU do diretor e outra fora, 2 × média − custo conhecido revela o custo da outra; nenhum mínimo fixo resolve.
   - Custo: BU sem prestador ativo no cargo não consegue usar perfil genérico (`cost_not_available`). Com 1 prestador no cargo, a média é o custo dele; por isso o valor por item só sai com `person.salary.view` na BU.
2. **Cenário salvo inteiro (substituição) em vez de operações por item.**
   - Mais simples de validar, auditar e detectar conflito (`expectedUpdatedAt`).
   - O payload é pequeno.
   - Custo: dois usuários editando cenários diferentes da mesma versão conflitam. É aceitável com 2–4 usuários.
3. **Cenários embutidos na versão (um documento) em vez de uma coleção `scenarios`.**
   - O congelamento é atômico num único documento e fica dentro do limite de 16 MB.
   - Custo: não dá para consultar cenários isolados. Nenhum caso de uso pede isso.
4. **Resultado calculado na leitura para rascunho; gravado só no snapshot.**
   - O rascunho é vivo (ADR-008) e sempre reflete os custos vigentes.
   - Custo: a lista recalcula o cenário principal de cada rascunho.
   - Mitigação: custos carregados em lote; volume de 15–20 propostas/ano.
5. **"Revisar" volta para `draft`, em vez de ir direto para `in_approval`.** Evita aprovar uma versão ainda em edição. A regra "mudança de valor → nova aprovação" continua garantida pelo envio obrigatório.
6. **Padrões em grade anual com revisão (`year-plan`), em vez de `tax_rates` com `validFrom/validTo`.** Reaproveita o plugin e a tela de cópia de ano do epic-002 e mantém um único modelo de vigência para cadastros mensais. Custo: a alíquota muda por ano, não por data. Basta para D5.
7. **Política de arredondamento parametrizada e fixada por teste.** Isola a incógnita da planilha num só arquivo; trocar a política não muda o modelo nem os dados (o snapshot guarda as entradas e o resultado).
8. **Kanban e lista na mesma rota.** O protótipo só tem o kanban; a lista é necessária para filtros e acessibilidade. Se o prazo apertar, o kanban é o primeiro corte.

## Verificação de Consistência
Context ↔ architecture comparados em 01/12/2026 (Strategy, Tech Lead):

| Item do escopo (context) | Coberto em (architecture) |
|---|---|
| 1. Domínio de precificação e referência MyBar | `domain/pricing/*`, `mybar-2027.reference.test.ts`, fixture |
| 2. Padrões por ano fiscal (D5/D6) | `pricing_default_plans`, `services/pricing-defaults.ts`, `/cadastros/precificacao` |
| 3. Cabeçalho, renovação e arquivamento | `proposals`, `services/proposals.ts`, `renewal-fields.tsx` |
| 4. Versões e cenários (1–4, principal) | `proposal_versions.scenarios[]`, `services/proposal-scenarios.ts` |
| 5. Montagem (componentes, itens, custos diretos) | `component-editor`, `squad-items-table`, `direct-costs-table`, schemas |
| 6. Cálculo, leituras e alertas | `proposal-pricing.ts`, `reference-sanity.ts`, `validity.ts`, `renewal.ts`, `pricing-alerts.tsx` |
| 7. Comparação de cenários | `compare()`, `/propostas/[id]/cenarios` |
| 8. Funil, congelamento e decisões | `domain/proposal/status.ts`, `submission.ts`, `snapshot.ts`, `services/proposal-workflow.ts` |
| 9. Permissões e serializador | `proposal.view` na matriz, `serializeProposalVersion` |
| 10. Telas e sidebar | `src/app/(app)/propostas/**`, `nav.ts` |
| 11. Seed | `scripts/seed.ts` |
| 12. Testes | `tests/integration/*`, `tests/permissions/proposals.test.ts`, `tests/e2e/*` |
| 13. Docs | seção docs acima |

Regras de negócio 1–22 têm um módulo de domínio ou serviço correspondente. As exclusões do context (ganha → projeto, alocação, deck, MCP, job de vencimento, CBS/IBS, piso de markup, D9) não aparecem em nenhum arquivo. Nenhum conflito com ADR ou regra crítica.

✔ Assinado: Strategy · Tech Lead · 2026-12-01
