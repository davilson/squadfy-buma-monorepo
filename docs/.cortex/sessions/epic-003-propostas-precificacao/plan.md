# Plan: epic-003-propostas-precificacao

> Gerado pelo Execution Mode (Tech Lead) em 03/12/2026 a partir de `architecture.md` e `design/design.md` (GATE-D aprovado, PM liberou, QA de design obrigatório).
> Branch: `feat/epic-003-propostas-precificacao`. Um commit por fase com GATE VERDE (lint + typecheck + testes; build e E2E nas fases de UI).
> Baseline (main, 03/12/2026): lint ✓ · typecheck ✓ · test ✓ (341).
> Decisões de 03/12/2026, já aplicadas na spec:
> - **Caso MyBar provisório.** Os valores documentados entram no fixture e a paridade fica pendente até a planilha chegar.
> - **Custo do perfil genérico = média da BU da proposta.**
> Se você está trabalhando nesta feature, atualize este arquivo conforme progride.

## FASE 1 — Domínio de precificação [Completada ✅]
> Agents: nenhum · Skill: nenhuma

Arquivos: `src/domain/pricing/components.ts`, `src/domain/pricing/period.ts`, `src/domain/pricing/squad-cost.ts`, `src/domain/pricing/component-pricing.ts`, `src/domain/pricing/proposal-pricing.ts`, `src/domain/pricing/rounding.ts`, `src/domain/pricing/reference-sanity.ts`, `src/domain/pricing/fte.ts`, `src/domain/pricing/defaults.ts`, `src/domain/pricing/period.test.ts`, `src/domain/pricing/squad-cost.test.ts`, `src/domain/pricing/component-pricing.test.ts`, `src/domain/pricing/proposal-pricing.test.ts`, `src/domain/pricing/rounding.test.ts`, `src/domain/pricing/reference-sanity.test.ts`, `src/domain/pricing/fte.test.ts`, `src/domain/pricing/mybar-2027.reference.test.ts`, `tests/fixtures/reference/mybar-2027.ts`, `src/domain/shared/ids.ts`, `src/domain/shared/errors.ts`

- Cascata por componente (D4: desconto antes do gross-up), totais, três leituras de margem, distância da meta, FTE e alertas.
- Fallback de ano e `cost_not_available` no custo do Squad.
- Política de arredondamento isolada.
- Caso MyBar **provisório** (paridade pendente da planilha).

Extras: `src/server/services/errors.ts` (mensagens dos 9 códigos novos, pois o mapa é exaustivo).
Aprendizados:
- O alerta de referência só é calculado quando o contexto traz `referencePrice`. O servidor omite o lookup para quem não tem `person.salary.view` (context regra 11), então o dado nem existe no resultado.
- O teste de paridade usa `it.runIf(parity === 'confirmed')` + `it.todo`. Quando a planilha chegar, basta trocar o fixture.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · test ✓ (394 + 1 skip/1 todo da paridade MyBar)

## FASE 2 — Domínio da proposta [Completada ✅]
> Agents: nenhum · Skill: nenhuma

Arquivos: `src/domain/proposal/status.ts`, `src/domain/proposal/approval.ts`, `src/domain/proposal/renewal.ts`, `src/domain/proposal/validity.ts`, `src/domain/proposal/submission.ts`, `src/domain/proposal/snapshot.ts`, `src/domain/proposal/status.test.ts`, `src/domain/proposal/approval.test.ts`, `src/domain/proposal/renewal.test.ts`, `src/domain/proposal/validity.test.ts`, `src/domain/proposal/submission.test.ts`, `src/domain/proposal/snapshot.test.ts`

- Máquina de estados (regra 14), comentário obrigatório, Δ de renovação, validade e bloqueios de envio.
- Snapshot com a invariante "recalcular do snapshot = resultado gravado".

Aprendizados:
- O snapshot guarda também os **preços de referência** usados (além da revisão da tabela). Sem eles, o alerta de referência não seria reproduzível. É um superconjunto do `VersionSnapshot` da arquitetura.
- Validade compara dias civis em UTC: a data é gravada à meia-noite UTC.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · test ✓ (425 + 1 skip/1 todo)

## FASE 3 — Padrões de precificação (D5/D6) [Completada ✅]
> Agents: design-compliance-checker (diff de UI) · Skill: nenhuma

Arquivos: `src/server/db/models/pricing-default-plan.ts`, `src/server/repositories/pricing-defaults.ts`, `src/server/services/pricing-defaults.ts`, `src/server/services/dto/pricing-defaults.ts`, `src/server/db/indexes.ts`, `src/app/(app)/cadastros/precificacao/page.tsx`, `src/app/(app)/cadastros/precificacao/actions.ts`, `src/app/(app)/cadastros/precificacao/loading.tsx`, `src/app/(app)/cadastros/_lib/registry.ts`, `src/components/registry/pricing-defaults-form.tsx`, `tests/integration/pricing-defaults.test.ts`, `tests/e2e/pricing-defaults.spec.ts`

- Grade anual com revisão (plugin `year-plan`), cópia N → N+1 e aba "Precificação" em Cadastros (T8).

Extras:
- `src/app/(app)/cadastros/precificacao/error.tsx`.
- `src/components/registry/grid-action-bar.tsx`: prop `unit`, rótulo "N alterações".
- `src/components/registry/types.ts`.
- `src/lib/labels.ts`: `COMPONENT_KIND_LABELS` e ações de auditoria.

Aprendizados:
- O histórico não é grade mensal, então ganhou um Sheet em lista próprio, com os textos do epic-002.
- Depois de salvar, o formulário remonta com a revisão nova (key = ano + revisão). A barra fica em "Salvando…" até o refresh, e o foco volta a "Editar padrões" via sessionStorage.
- O design.md diz que o conflito de T8 é um AlertDialog "como no epic-002". Na verdade o epic-002 usa toast; segui o design.md.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (433 + 1 skip/1 todo) · e2e ✓ (2 novos + 7 de Cadastros) · design compliance: 0 bloqueantes, 9 ajustes corrigidos; 8 observações (textos novos para registrar no design.md, GridActionBar ampliada, role do Alert) vão para o `/cortex:design-update`

## FASE 4 — Backend de propostas [Completada ✅]
> Agents: nenhum · Skill: nenhuma

Arquivos: `src/server/db/models/proposal.ts`, `src/server/db/models/proposal-version.ts`, `src/server/repositories/proposals.ts`, `src/server/repositories/proposal-versions.ts`, `src/server/services/cost-inputs.ts`, `src/server/services/proposals.ts`, `src/server/services/proposal-scenarios.ts`, `src/server/services/proposal-workflow.ts`, `src/server/services/schemas/proposal.ts`, `src/server/services/dto/proposal.ts`, `src/server/authz/actions.ts`, `src/server/authz/policy.ts`, `src/server/authz/nav.ts`, `src/server/audit/redact.ts`, `tests/integration/proposals.test.ts`, `tests/integration/proposal-scenarios.test.ts`, `tests/integration/proposal-workflow.test.ts`, `tests/permissions/proposals.test.ts`

- `proposal.view`.
- Resolução de custos em lote, com média da BU da proposta.
- Serviços e simulação.
- `serializeProposalVersion`, que omite custo por pessoa e alerta de referência sem `person.salary.view`.
- Transações e auditoria.

Extras:
- `src/server/services/proposal-pricing.ts`: módulo interno que calcula ao vivo ou a partir do snapshot, monta o snapshot e os nomes.
- `src/server/repositories/year-plans.ts`: `currentUpTo`, usado no fallback de ano.
- `src/server/db/indexes.ts`.
- `tests/setup/proposals.ts`: mundo de proposta e CNPJ válido.

Movidos:
- `src/server/authz/nav.ts` (item "Propostas") vai para a Fase 5. O link precisa da rota `/propostas`, que ainda não existe.
- `src/server/audit/redact.ts`: revisado, sem mudança. O valor do contrato é `grossCents`, e os testes confirmam que a auditoria não mascara o valor nem leva custo por pessoa.

Aprendizados:
- O alerta de referência é calculado só quando o actor tem `person.salary.view`. Sem permissão, nem o lookup é carregado.
- No rascunho vivo, um cenário pode ficar incalculável quando o custo cai e o desconto em R$ passa do valor. O DTO devolve `summary: null` + `pricingError`, e o envio bloqueia com `pricing_error`.
- O teste de permissão confirmou o risco aceito da Nota 3 do design.md: com uma pessoa no Squad, o agregado é igual ao custo dela. Só afeta Gestor e Leitura.
- O Mongoose 9 marca `new: true` como obsoleto; usar `returnDocument: 'after'`.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (473 + 1 skip/1 todo) · design compliance: n/a (fase sem UI)

## FASE 5 — UI: lista, nova proposta, cabeçalho e Resumo [Completada ✅]
> Agents: design-compliance-checker (diff de UI) · Skill: nenhuma

Arquivos: `src/app/(app)/propostas/layout.tsx`, `src/app/(app)/propostas/page.tsx`, `src/app/(app)/propostas/loading.tsx`, `src/app/(app)/propostas/error.tsx`, `src/app/(app)/propostas/actions.ts`, `src/app/(app)/propostas/nova/page.tsx`, `src/app/(app)/propostas/[id]/layout.tsx`, `src/app/(app)/propostas/[id]/page.tsx`, `src/app/(app)/propostas/[id]/actions.ts`, `src/components/proposals/proposals-table.tsx`, `src/components/proposals/proposals-kanban.tsx`, `src/components/proposals/proposal-card.tsx`, `src/components/proposals/proposal-status-badge.tsx`, `src/components/proposals/validity-badge.tsx`, `src/components/proposals/proposal-header-form.tsx`, `src/components/proposals/renewal-fields.tsx`, `src/components/proposals/version-history.tsx`, `src/components/proposals/decision-timeline.tsx`, `src/components/proposals/submit-dialog.tsx`, `src/components/proposals/approve-dialog.tsx`, `src/components/proposals/reject-dialog.tsx`, `src/components/proposals/lost-dialog.tsx`, `src/components/proposals/won-dialog.tsx`, `src/components/proposals/margin-readings.tsx`, `src/components/proposals/pricing-alerts.tsx`, `src/lib/labels.ts`

- Telas T1–T5 e diálogos D1–D5, D8, D10 e D12.
- O `approve-dialog` é o ApprovalDecisionPanel + D12.

Extras:
- Componentes: `badges.tsx`, `proposals-filters.tsx`, `proposals-skeleton.tsx`, `new-proposal-form.tsx`, `proposal-header.tsx`, `proposal-actions.tsx`, `action-feedback.ts`, `general-data-card.tsx`, `preview-store.ts`, `types.ts`.
- Rotas: `nova/layout.tsx`, `(detalhe)/error.tsx`, `[id]/_lib/load.ts`.
- `kpi-card.tsx`: variantes do catálogo.
- `globals.css`: `--chart-muted`, `text-kpi-lg` e `text-badge`, documentados no DS e ausentes no código.
- `lib/format.ts`: valor compacto por grupo, pp e FTE.
- `authz/nav.ts`: item vindo da Fase 4.
- `tests/e2e/fixtures/session.ts`: `client` e `costWorld`.
- `tests/e2e/users.spec.ts`: "Propostas" passou a ser o primeiro módulo da navegação.

Aprendizados:
- Rotas reorganizadas em `(lista)` e `(detalhe)`. Um `loading.tsx` em `/propostas` envolvia o layout do detalhe: o 404 saía como 200 ("soft 404") e o skeleton era o da lista. Sem loading acima de `[id]/layout`, o 404 sai antes do streaming.
- "Marcar como perdida" não aparece em `in_approval` (design.md › Ações por status), embora o domínio permita.

Status: ✓ concluída — design compliance: 0 bloqueantes, 13 ajustes corrigidos.

## FASE 6 — UI: Precificação e Cenários [Completada ✅]
> Agents: design-compliance-checker (diff de UI) · Skill: nenhuma

Arquivos: `src/app/(app)/propostas/[id]/precificacao/page.tsx`, `src/app/(app)/propostas/[id]/precificacao/actions.ts`, `src/app/(app)/propostas/[id]/cenarios/page.tsx`, `src/components/proposals/scenario-tabs.tsx`, `src/components/proposals/component-editor.tsx`, `src/components/proposals/squad-items-table.tsx`, `src/components/proposals/squad-item-dialog.tsx`, `src/components/proposals/direct-costs-table.tsx`, `src/components/proposals/pricing-cascade.tsx`, `src/components/proposals/scenario-comparison.tsx`

- Telas T6 e T7 e diálogos D6, D7, D9 e D11.
- Prévia via Server Action de simulação.
- GridActionBar.
- Modo congelado e modo leitura.

Extras:
- `draft.ts`.
- `squad-items-table.tsx`, `squad-item-dialog.tsx`, `direct-costs-table.tsx`, `pricing-cascade.tsx`, `scenario-tabs.tsx`.
- `precificacao/{loading,error}.tsx`, `cenarios/{loading,error}.tsx`.
- `registry/unsaved-changes.tsx`: unidade "alterações".
- Backend:
  - a simulação devolve o cenário serializado;
  - o conflito traz quem salvou;
  - o DTO traz `fallbackSourceYear`.

Aprendizados:
- A prévia vem de uma Server Action de simulação, debounce de 300 ms. O resumo vai para o cabeçalho via `preview-store`.
- Falha de rede vira "Prévia indisponível", sem bloquear o salvamento.
- Sem `person.salary.view`, o D6 não simula: a resposta de um item isolado equivaleria ao custo da pessoa.

Status: ✓ concluída — design compliance: 1 bloqueante (falha de rede travava o Salvar) + 13 ajustes corrigidos.
GATE VERDE (fases 5+6): lint ✓ · typecheck ✓ · build ✓ · test ✓ (475) · e2e ✓ (22).

## FASE 7 — Seed, E2E, acessibilidade e docs [Completada ✅]
> Agents: nenhum · Skill: nenhuma

Arquivos: `scripts/seed.ts`, `tests/e2e/proposals.spec.ts`, `package.json` (`@axe-core/playwright`), `docs/technical-context/BUSINESS_LOGIC.md`, `docs/technical-context/adr/0010-precificacao-markup-por-componente.md`, `docs/technical-context/adr/0008-versionamento-e-congelamento.md`, `docs/technical-context/API_SPECIFICATION.md`, `docs/technical-context/CODEBASE_GUIDE.md`, `docs/business-context/PRODUCT_STRATEGY.md`, `docs/business-context/features/propostas-precificacao.md`

- Seed fictício: padrões 2026/2027 e propostas em rascunho e aprovada.
- E2E: rascunho → aprovada → ganha, e perdida.
- axe em T1, T5, T6 e T7.
- Docs e emendas das ADRs.

Desvio do architecture.md:
- O seed cria **1 rascunho com 2 cenários e 1 proposta em aprovação**, não 1 aprovada.
- Motivo: só o Diretor da BU aprova, e o seed roda como Diretoria geral. Não registra decisão em nome de outra pessoa.

Extras:
- `scripts/seed-proposals-dev.ts` e `tests/integration/seed-proposals-dev.test.ts`.
- `@axe-core/playwright@4.14.0`: a 4.14.1 tinha menos de 2 semanas.

Docs atualizados:
- BUSINESS_LOGIC §2–3, ADR-0010 (emenda), ADR-0008 (emenda), API_SPECIFICATION, CODEBASE_GUIDE, PRODUCT_STRATEGY (D4–D6) e features/propostas-precificacao.
- Os docs seguem o código onde a arquitetura divergiu em detalhe: `rev`/`expectedVersion` no lugar de `expectedUpdatedAt`; `startYear`/`startMonth`.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (475 + 1 skip/1 todo) · e2e ✓ (22, axe sem violações em T1, T2, T5, T6 e T7)

## Pendências fora deste plano
- **Paridade MyBar:** valores exatos da planilha. Bloqueia a homologação da Fase 2 do produto, não o PR.
- **`/cortex:design-update`:** ApprovalDecisionPanel, rótulos novos, GridActionBar ampliada e `--chart-discount` (perfil Designer/Tech Lead, sessão separada).
- **Regra de agregação mínima**, que vale também para a simulação. Precisa existir antes de habilitar os perfis Gestor e Leitura.
