# Plan: epic-002-cadastros-base

> Gerado pelo Execution Mode (Tech Lead) em 01/12/2026 a partir de `architecture.md` e `design/design.md` (GATE-D aprovado, PM liberou, QA de design obrigatório).
> Branch: `feat/epic-002-cadastros-base`. Um commit por fase com GATE VERDE (lint + typecheck + testes; build e E2E na Fase 5).
> Baseline (main, 01/12/2026): lint ✓ · typecheck ✓ · test ✓ (174).
> Se você está trabalhando nesta feature, atualize este arquivo conforme progride.

## FASE 1 — Dinheiro, ano fiscal e revisões de grade [Completada ✅]
> Agents: nenhum (implementação direta) · Skill: nenhuma

Arquivos: `package.json` (decimal.js), `src/domain/money/decimal.ts`, `src/domain/money/cents.ts`, `src/domain/money/bp.ts`, `src/domain/money/brl.ts`, `src/domain/money/index.ts`, `src/domain/money/cents.test.ts`, `src/domain/money/bp.test.ts`, `src/domain/money/brl.test.ts`, `src/domain/fiscal/fiscal-year.ts`, `src/domain/fiscal/monthly-grid.ts`, `src/domain/fiscal/monthly-grid.test.ts`, `src/domain/shared/ids.ts`, `src/domain/shared/errors.ts`, `src/server/services/errors.ts`, `src/server/db/plugins/year-plan.ts`, `src/server/repositories/year-plans.ts`, `tests/integration/year-plans.repo.test.ts`

- Primitivas `Cents`/`Bp` com decimal.js, arredondamento meio para longe do zero, parse/format BRL.
- `MonthlyGrid<T>`, `copyGrid(adjustBp?)`, `fillEvenly`, `sumGrid`.
- Plugin de revisão (fiscalYear, revision, supersededAt, índices, bloqueio de update/delete) + repositório genérico (current, history, appendRevision, createYear) testado contra um model de teste.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (221)

## FASE 2 — BUs e metas [Completada ✅]
> Agents: nenhum · Skill: nenhuma

Arquivos: `src/domain/goals/goals.ts`, `src/domain/goals/goals.test.ts`, `src/domain/registry/archive-rules.ts`, `src/domain/registry/archive-rules.test.ts`, `src/server/db/models/business-unit.ts`, `src/server/db/models/bu-goal-plan.ts`, `src/server/db/indexes.ts`, `src/server/repositories/business-units.ts`, `src/server/repositories/bu-goals.ts`, `src/server/services/business-units.ts`, `src/server/services/goals.ts`, `src/server/services/schemas/registry.ts`, `src/server/services/dto/business-unit.ts`, `src/server/services/dto/goal-plan.ts`, `src/server/authz/actions.ts`, `src/server/authz/policy.ts`, `src/server/authz/nav.ts`, `src/app/(app)/cadastros/layout.tsx`, `src/app/(app)/cadastros/page.tsx`, `src/app/(app)/cadastros/loading.tsx`, `src/app/(app)/cadastros/bus/page.tsx`, `src/app/(app)/cadastros/bus/actions.ts`, `src/components/registry/registry-tabs.tsx`, `src/components/registry/fiscal-year-select.tsx`, `src/components/registry/money-input.tsx`, `src/components/registry/monthly-grid-input.tsx`, `src/components/registry/revision-history.tsx`, `src/components/registry/copy-year-dialog.tsx`, `src/components/registry/business-units-table.tsx`, `src/components/registry/business-unit-dialog.tsx`, `src/components/registry/goal-plan-form.tsx`, `src/lib/format.ts`, `src/lib/labels.ts`, `tests/integration/business-units.service.test.ts`, `tests/integration/goals.service.test.ts`, `tests/permissions/matrix.test.ts`, `tests/permissions/registry-actions.test.ts`, `tests/setup/factories.ts`

- Ações `registry.view` / `registry.edit`, item "Cadastros e metas" na sidebar.
- Shell da seção (abas como rotas, Select de ano, 404 no layout).
- MonthlyGrid + GridActionBar (componentes base de todas as grades) + Dialog de cópia de ano + Sheet de histórico.

Extras: `src/components/registry/{use-grid-draft,grid-action-bar,unsaved-changes,registry-editing,call-action,combobox,form-errors,archive-dialog,revision-tag,registry-skeleton,types}.ts(x)`, `src/components/feedback/notify.tsx`, `src/app/(app)/cadastros/{_lib/registry.ts,error.tsx,bus/loading.tsx}`, `src/server/services/{authors,conflict}.ts`, `src/server/services/dto/revision.ts`, `src/server/db/models/provider.ts` + `src/server/repositories/providers.ts` (contagem para bloquear arquivamento), `src/domain/registry/provider-status.ts`, `tests/e2e/registry.spec.ts`; shadcn: tabs, sheet, scroll-area, textarea, popover, command, card, alert, breadcrumb, input-group.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (294, inclui domínio adiantado das fases 3–4) · e2e ✓ (12) · design compliance: 2 bloqueantes + 14 ajustes corrigidos

## FASE 3 — Cargos e tabela de referência [Completada ✅]
> Agents: nenhum · Skill: nenhuma

Arquivos: `src/domain/reference/reference-price.ts`, `src/domain/reference/reference-price.test.ts`, `src/server/db/models/position.ts`, `src/server/db/models/reference-price-plan.ts`, `src/server/repositories/positions.ts`, `src/server/repositories/reference-prices.ts`, `src/server/services/positions.ts`, `src/server/services/reference-prices.ts`, `src/server/services/dto/position.ts`, `src/server/services/dto/reference-price.ts`, `src/app/(app)/cadastros/cargos/page.tsx`, `src/app/(app)/cadastros/cargos/actions.ts`, `src/app/(app)/cadastros/tabela-referencia/page.tsx`, `src/app/(app)/cadastros/tabela-referencia/actions.ts`, `src/components/registry/positions-table.tsx`, `src/components/registry/position-dialog.tsx`, `src/components/registry/reference-price-grid.tsx`, `tests/integration/positions.service.test.ts`, `tests/integration/reference-prices.service.test.ts`

- Margem implícita entra na Fase 4 (depende do custo dos prestadores); aqui a coluna fica fora do DTO.

Extras: `src/domain/registry/positions.ts`, `src/domain/cost/constants.ts`, loading.tsx das abas. Backend da Fase 4 adiantado e compilando (models `cost-item`, `cost-item-price-plan`, `provider-plan`; repos `cost-items`, `provider-plans`, `providers` completo; `services/cost-items.ts`; `dto/provider.ts`; `contract` no redact) — testes entram na Fase 4.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (306) · e2e ✓ (14) · design compliance: sem bloqueantes, 4 ajustes corrigidos

## FASE 4 — Itens de custo, prestadores e custo [Completada ✅]
> Agents: nenhum · Skill: nenhuma

Arquivos: `src/domain/cost/constants.ts`, `src/domain/cost/provider-cost.ts`, `src/domain/cost/position-average.ts`, `src/domain/cost/provider-cost.test.ts`, `src/domain/cost/position-average.test.ts`, `src/domain/registry/provider-status.ts`, `tests/fixtures/reference/provider-cost.ts`, `src/server/db/models/cost-item.ts`, `src/server/db/models/cost-item-price-plan.ts`, `src/server/db/models/provider.ts`, `src/server/db/models/provider-plan.ts`, `src/server/repositories/cost-items.ts`, `src/server/repositories/providers.ts`, `src/server/services/cost-items.ts`, `src/server/services/providers.ts`, `src/server/services/dto/cost-item.ts`, `src/server/services/dto/provider.ts`, `src/server/redact.ts`, `src/app/(app)/cadastros/itens/page.tsx`, `src/app/(app)/cadastros/itens/actions.ts`, `src/app/(app)/cadastros/prestadores/page.tsx`, `src/app/(app)/cadastros/prestadores/actions.ts`, `src/app/(app)/cadastros/prestadores/[id]/page.tsx`, `src/components/registry/cost-items-table.tsx`, `src/components/registry/cost-item-dialog.tsx`, `src/components/registry/providers-table.tsx`, `src/components/registry/provider-dialog.tsx`, `src/components/registry/provider-plan-form.tsx`, `src/components/registry/provider-items-matrix.tsx`, `src/components/registry/provider-cost-summary.tsx`, `tests/integration/cost-items.service.test.ts`, `tests/integration/providers.service.test.ts`, `tests/integration/log-redaction.test.ts`, `tests/permissions/provider-salary.test.ts`

Extras: `src/server/repositories/provider-plans.ts`, `src/domain/registry/cost-items.ts`, `src/components/feedback/{kpi-card,margin-badge}.tsx`, `src/app/(app)/cadastros/prestadores/[id]/layout.tsx` (404 antes do streaming), `providersService.averageCostsByPosition` (margem implícita em T1). Clientes (Fase 5) adiantado neste commit.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (339) · e2e ✓ (16) · design compliance: 1 bloqueante + 12 ajustes corrigidos

## FASE 5 — Clientes, seed fictício, E2E e docs [Completada ✅]
> Agents: design-compliance-checker (uma vez sobre o diff de UI) · Skill: nenhuma

Arquivos: `src/domain/registry/cnpj.ts`, `src/domain/registry/cnpj.test.ts`, `src/server/db/models/client.ts`, `src/server/repositories/clients.ts`, `src/server/services/clients.ts`, `src/server/services/dto/client.ts`, `src/app/(app)/cadastros/clientes/page.tsx`, `src/app/(app)/cadastros/clientes/actions.ts`, `src/components/registry/clients-table.tsx`, `src/components/registry/client-dialog.tsx`, `scripts/seed.ts`, `scripts/seed-registry-dev.ts`, `tests/integration/clients.service.test.ts`, `tests/e2e/registry.spec.ts`, `docs/technical-context/BUSINESS_LOGIC.md`, `docs/business-context/features/cadastros-base.md`, `docs/business-context/PRODUCT_STRATEGY.md`, `docs/technical-context/adr/0008-versionamento-e-congelamento.md`, `docs/technical-context/CODEBASE_GUIDE.md`

Extras: `tests/integration/seed-registry-dev.test.ts`; `EmptyState.description` opcional.

Status: ✓ concluída — GATE VERDE: lint ✓ · typecheck ✓ · build ✓ · test ✓ (341) · e2e ✓ (16) · design compliance: sem bloqueantes, 5 ajustes corrigidos

## Aprendizados
### Fase 1
- `decimal.js` 10.6.0 (jul/2025) fixado. `Decimal.clone` com `ROUND_HALF_UP` = meio para longe do zero, igual ao `ROUND` do Sheets.
- Grade vigente marcada por `isCurrent` (além de `supersededAt`): índice parcial do MongoDB não aceita filtro `campo: null`. O plugin só permite o update `$set { isCurrent: false, supersededAt }`.
- `save` do repositório genérico recebe `expectedRevision` (0 = ano vazio); divergiu → `conflict`. `createYear` não sobrescreve (`year_exists`).
- Mongoose 9: `Model.create([...])` não aceita o tipo genérico `Doc`; usado `new M(data).save({ session })`.
- `parseBRL` aceita colagem do Sheets em pt-BR ("8.400,00") e em inglês ("8400.50"); rejeita mais de 2 casas.
- Códigos de erro novos: `year_exists`, `archive_blocked`, `item_not_priced`, `invalid_cnpj`, `duplicate_cnpj`, `duplicate_position`, `duplicate_slug`, `invalid_thresholds` (mensagens pt-BR em services/errors.ts).
### Fase 2
- Dependências novas (aprovadas): react-hook-form 7.92.0, @hookform/resolvers 7.0.6, cmdk 1.1.1 e componentes shadcn. A CLI pediu para sobrescrever `button.tsx` (variantes do DS): rodado com `yes n`, nada sobrescrito.
- DS 1.1.0 aplicado no código: Button `icon-sm` = 24×24 (era 28px); Alert ganhou `ok/warn/crit/info`; utility `text-kpi`.
- Tipo `YearPlanDocBase` mora em `db/plugins/year-plan.ts` (lint de fronteira proíbe `db → repositories`). Revisão ganhou `origin` (screen/agent/system) para o histórico.
- `/` agora cai em `/cadastros/bus` (Cadastros é o 1º item da nav, ordem do protótipo); E2E de usuários ajustado.
- **Bug achado no E2E:** `loading.tsx` na raiz de `/cadastros` fazia o `redirect()` do índice acontecer no cliente (resposta 200 + salto depois do streaming). Loading foi para cada aba; o índice agora redireciona no servidor.
- MonthlyGrid: div nativa com `overflow-x` no lugar do ScrollArea (precisava de ref para o fade e sticky), scrollbar estilizada (`.registry-scroll`). Colunas de mês com mínimo 128px e input 120px (DS fala em mínimo 88px): com o botão "Preencher até dezembro" visível, valores de 7+ dígitos cortam 1 dígito na célula ativa — exceção registrada para o PR (não editei design.md, fora do perfil do Execution).
- Compliance (B1): Sonner fixa `aria-live="polite"`; erros passam por `notifyError` (toast + região `assertive`). (B2): seletor de ano desabilitado durante edição (store `registry-editing`).
- **Limitação conhecida:** voltar/avançar do navegador durante a edição não pergunta antes de descartar (o roteador do Next trata `popstate`); recarregar/fechar a aba são protegidos por `beforeunload`. Declarar no PR.
- Conflito de revisão devolve `details { savedBy, savedAt }` (só nesse código) para a mensagem "alterada por Ana S. às 10:14".
- Limites do semáforo padrão (35/30, 80/70, 90/75, R$ 50 mil/200 mil) só pré-preenchem um ano sem metas; o usuário confirma ao salvar.
- `@axe-core/playwright` não está instalado (epic-001 também não usou): decidir na Fase 5.
### Fase 3
- **INCONSISTÊNCIA resolvida (opção A, decisão do usuário 01/12/2026):** tabela de referência com revisão da TABELA inteira (`tableId` constante, `lines[]`), não por cargo — bate com o design ("Revisão 4", "Salvar revisão 5"). architecture.md ajustado (Trade-offs 7).
- Unicidade de cargo + nível: índice parcial com `archivedAt: { $type: 'null' }` (aceito pelo MongoDB; `campo: null` não é). Chave normalizada sem acento/caixa.
- Linha inteira vazia na grade = cargo sem preço de referência no ano (`useGridDraft({ allowEmptyRows })`); texto de ajuda novo a registrar no design.md (O5).
- `averageCosts` tri-estado: objeto (custos visíveis) · `null` (sem permissão: texto de permissão) · `undefined` (ainda não disponível).
- Callout "N criado a partir de N−1 com reajuste de X%" aparece na página do ANO CRIADO (design dizia "ano seguinte"); compliance aceitou — registrar no design.md (O1), com o texto "sem reajuste".
- Caption novo em T4 sem permissão: "Somente a Diretoria geral e o Diretor da BU editam cargos." — registrar no design.md (A3).
- Bug de processo: um replace em Python falhou em silêncio porque o Prettier já tinha reformatado o trecho; o E2E pegou (aba ausente). Daqui em diante, toda substituição com assert.
- Pendentes para a Fase 4 (compliance O3): MarginBadge (hoje StatusBadge com tom) e limite de 35% vindo do DTO.
### Fase 4
- **Caso de referência ponta a ponta** (domínio, serviço e tela): contrato R$ 8.400 × 12 + 13ª + itens R$ 2.500/mês → **R$ 11.600,00/mês, R$ 72,50/h**.
- **B3 provado por teste:** para o Gestor o DTO não tem `cost` nem `contract` (nem como chave), o HTML da página do plano não contém o valor, histórico e cópia respondem `forbidden`. Auditoria grava `contract: '[redacted]'` (`contract` entrou no regex de redaction).
- Diretor de outra BU: prestador responde `not_found` idêntico a id inexistente; a rota `[id]` responde 404 no layout.
- Custo médio por cargo só com prestadores ATIVOS das BUs em que o actor vê salário; `null` para quem não tem permissão. Limite de 35% vai no DTO da tabela (A10).
- Cópia do plano para N+1 descarta item-mês sem preço no ano novo (devolve a contagem).
- Prévia dos KPIs em T3 usa `providerYearCost` do domínio no client (lint permite components → domain); o servidor recalcula ao salvar.
- Compliance B1 (bloqueante): checkbox `disabled` quebrava o roving tabindex da matriz → `aria-disabled` + toggle ignorado. Ajustes: vazio real × filtro vazio (`totalCount`), ação "Editar preços" do toast via `?editar=precos` (sobrevive à remontagem), tooltip da 13ª nota + total, prestador desligado antes do ano sem CTA, "Desligado" exige data de fim, histórico de preço disponível para quem só lê, foco volta ao menu da linha, "—" quando falta preço na margem implícita.
- **Bug de UX achado no E2E:** com `mode: 'onBlur'` o erro só sumia no próximo blur — o blur do clique movia o botão e o clique se perdia. Todos os formulários passaram para `mode: 'onTouched'` (valida ao sair; depois revalida ao digitar).
- `ClientDialog` usa `defaultValues` + reset ao abrir (`values` ressincronizava e apagava contatos novos); máscara do CNPJ via `Controller`.
- Microcopy nova a registrar no design.md (fora do perfil do Execution): "Informe a data de fim do desligamento.", "Preencha o contrato.", "Somente a Diretoria geral e o Diretor da BU editam cargos/clientes.", "Deixe a linha inteira vazia…", toast "Grade salva." em T5.
- Divergências [B] para o PR: datas com `<input type="date">` (Date Picker não instalado); Cargo como Combobox "Cargo · Nível"; histórico do plano mostra só a linha de contrato; sem debounce de 300 ms na prévia (KpiCard não é região live).
### Fase 5
- Clientes: CNPJ validado por dígitos verificadores, único entre não arquivados (índice parcial `$type: 'null'`); `duplicate_cnpj` devolve o nome do cliente (`details.clientName`) para a mensagem exata.
- Seed de cadastros FICTÍCIOS (`scripts/seed-registry-dev.ts`): só fora de produção, idempotente (não roda se já houver cargo), usa os serviços (mesma validação e auditoria). Testado.
- Docs atualizados: BUSINESS_LOGIC §1 (custo do prestador), features/cadastros-base.md, PRODUCT_STRATEGY (D2, D3, D7, D8 resolvidas), ADR-0008 (emenda: revisão por ano fiscal), CODEBASE_GUIDE (coleções novas).
- `mode: 'onTouched'` (correção da premissa, via compliance): revalida a cada digitação em qualquer campo já tocado, não só após erro. Formalizar em feedback-states.md via `/cortex:design-update`: "on blur na primeira vez; depois revalida on change; sempre no submit".
- `@axe-core/playwright` não instalado: a verificação "axe sem violações em T1, T3 e T5" do design.md fica pendente (dependência nova; decidir no PR/QA).

## GATE 5 — Pre-PR (01/12/2026)
- [x] Fases 1–5 ✓ com GATE VERDE registrado
- [x] build, test (341), typecheck, lint e e2e (16) passando no estado atual da branch
- [x] Aprendizados de cada fase registrados
- [x] Nenhum arquivo de architecture.md pulado (perfil techlead: sem `⏸ fora do perfil`)
- [x] Sem MODO SOLO (design.md com GATE-D, PM liberou)
- Divergências [B] a declarar no PR (≥ 3 → avisar o Designer antes do merge):
  1. Datas com `<input type="date">` nativo (Date Picker do catálogo não instalado)
  2. Cargo do prestador como Combobox único "Cargo · Nível"
  3. Histórico do plano do prestador mostra só a linha de contrato
  4. MonthlyGrid: div nativa com scrollbar estilizada no lugar do ScrollArea; colunas de 128px; com 7+ dígitos a célula ativa corta 1 dígito
  5. Formulários em `mode: 'onTouched'` (feedback-states diz "on blur")
  6. Voltar/avançar do navegador durante a edição não pergunta antes de descartar (beforeunload cobre recarregar/fechar)
  7. Prévia dos KPIs sem debounce de 300 ms
  8. Callout de cópia na página do ano criado; microcopy nova (ver Fases 3–4)
- QA de design: obrigatório → `design.implementation = "ready-for-qa"`
