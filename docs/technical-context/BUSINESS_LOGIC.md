# Lógica de negócio

Especificação das regras que vivem em `src/domain/`. Unidades: **centavos** (`Cents`) e **basis points** (`Bp`, 1% = 100). Ver [ADR 0003](adr/0003-dinheiro-em-centavos-inteiros.md).

---

## 1. Custo do prestador (`domain/cost`)

Revisado em 01/12/2026 (epic-002, decisões D2, D3 e D8). Todos os prestadores são **PJ**. Tudo é por **ano fiscal** (= ano civil) em grades de 12 meses (`MonthlyGrid`, índice 0 = janeiro):

- **Contrato:** um valor por mês. Aumento é registrado na grade a partir do mês em que vale (não existe campo de reajuste).
- **13ª nota:** paga em dezembro, **igual ao contrato de dezembro**.
- **Itens de custo** (ferramentas e benefícios, catálogo único com `type`): preço **por pessoa** por mês. O vínculo item × prestador também é mensal; cada item vinculado no mês soma o preço daquele mês.

```
contratoAnual  = Σ contrato[m]
décimaTerceira = contrato[dez]
itensAnual     = Σ_m Σ_{item ∈ itens[m]} preço[item][m]      // item sem preço no mês → item_not_priced
custoAnual     = contratoAnual + décimaTerceira + itensAnual
custoMensal    = custoAnual ÷ 12          // diluído: usado em precificação e rateio
custoHora      = custoAnual ÷ 12 ÷ 160    // D8: 160 h fixas; arredonda só no fim
```

**Caso de referência** (`tests/fixtures/reference/provider-cost.ts`): contrato R$ 8.400 × 12 + 13ª R$ 8.400 + itens R$ 2.500/mês = 100.800 + 8.400 + 30.000 = R$ 139.200/ano → **R$ 11.600,00/mês**, **R$ 72,50/h** (mesmo número da planilha).

- Custo médio do cargo + nível: média do custo mensal diluído dos prestadores **ativos** (vaga `hiring` não entra), só nas BUs em que o usuário vê salário.
- Valor de contrato é dado sensível: só sai do servidor com `person.salary.view` na BU (regra crítica 4). Criptografia em repouso: ADR-011 pendente — só dados fictícios até lá.
- Grades salvas viram **revisões** imutáveis (ADR-0008, emenda de 01/12/2026).

## 2. Precificação da proposta (`domain/pricing`)

Revisado em 03/12/2026 (epic-003, decisões D4, D5 e D6). Cálculo interno em `Decimal`, sem arredondar valores intermediários.

Por **componente** (`squad`, `infra`, `licenses`, `vendors`, `media_other`; no máximo 1 de cada por cenário), cada um com `markupBp`, desconto (`{ kind: 'bp' | 'cents', value }`) e `taxRateBp` próprios:

```
custoItem(squad)    = Σ_{m ∈ meses do item} custoMensal(item, ano fiscal de m) × dedicaçãoBp/10000
custoDireto         = monthly: valor × meses da proposta · one_time: valor
custoComponente     = Σ custoItem + Σ custosDiretos
semImpostoBruto     = custoComponente × (1 + markupBp/10000)
desconto            = semImpostoBruto × descontoBp/10000      // ou o valor em R$ (cents)
semImposto          = semImpostoBruto − desconto               // D4: desconto ANTES do gross-up
contrato            = semImposto ÷ (1 − impostoBp/10000)       // gross-up
imposto             = contrato − semImposto
lucroBruto          = semImposto − custoComponente
```

- Restrições: `desconto ≤ semImpostoBruto` (senão `discount_exceeds_value`); `0 ≤ impostoBp < 10000` (senão `invalid_tax_rate`).
- No modelo e nos DTOs, o valor do contrato é `grossCents` e o valor sem imposto é `netCents`. Nenhuma chave contém `contract`, porque o redactor da auditoria mascara essas chaves.

### Custo mensal do item do Squad

- **Prestador nomeado** (só da BU da proposta): custo mensal diluído do ano fiscal do mês (§1).
- **Perfil genérico ou vaga a contratar:** média do custo mensal dos prestadores `active` do cargo + nível **da BU da proposta**. Não depende de quem abre a proposta e nunca mistura BUs (decisão de 03/12/2026: a média global permitia deduzir, por subtração, o custo de pessoas de outras BUs). Sem prestador ativo do cargo na BU → `cost_not_available`.
- **Ano sem custo cadastrado:** o mês usa o custo do **último ano fiscal anterior com custo**, com alerta "custo de AAAA não cadastrado; usando AAAA−n". Sem nenhum ano com custo → `cost_not_available` no item, e a proposta não pode ser enviada.

### Padrões de precificação (D5/D6)

- Grade por ano fiscal com revisão (`pricing_default_plans`, plugin `year-plan`): alíquota padrão e markup padrão por tipo de componente. Editada em Cadastros › Precificação por quem tem `pricing.edit`; o ano N+1 nasce de cópia do N.
- Valores iniciais: alíquota 20% (2.000 bp) e markup 50% (5.000 bp) em todos os componentes.
- O componente copia o padrão do ano fiscal do mês de início ao ser criado e passa a ser editável. Mudar o padrão depois não altera propostas existentes.
- Ano sem padrões herda do último ano anterior com padrões; sem nenhum, usa 20% / 50%.
- **Sem piso de markup** (D6). O controle é o alerta de margem abaixo da meta e o comentário obrigatório na aprovação.

### Totais, margens e arredondamento

Totais do cenário = soma dos componentes. Margens (sobre os totais):

| Leitura | Fórmula | Uso |
|---|---|---|
| **Margem s/ valor sem imposto** | lucroBruto ÷ semImposto | **Comparada à meta da BU** do ano fiscal do mês de início; distância em pp |
| Margem s/ contrato | lucroBruto ÷ contrato | Informativa |
| Markup efetivo | lucroBruto ÷ custo | Informativa ("markup não é margem") |

- FTE do cenário = Σ (dedicação × meses do item) ÷ duração.
- **Arredondamento** isolado em `src/domain/pricing/rounding.ts`. Política vigente `per_value`: cada valor exibido é arredondado do `Decimal` exato, e o total vem da soma exata (não da soma dos arredondados). A alternativa `per_component` já existe; a escolha final é fixada pelo caso de referência MyBar 2027.

**Caso de referência obrigatório (MyBar 2027):**

| | Squad | Servidores | Total |
|---|---|---|---|
| Custo | 861.927,50 | 56.471,00 | 918.398,50 |
| Markup 50% | | | 459.199,25 |
| Sem imposto | | | 1.377.597,75 |
| Imposto 20% (gross-up) | | | 344.399,44 |
| **Contrato** | 1.616.114,06 | 105.883,13 | **≈ 1.721.997** |
| Margem s/ sem imposto | | | **33,33%** |
| Margem s/ contrato | | | 26,67% |

> **Provisório:** `tests/fixtures/reference/mybar-2027.ts` usa os valores acima, só agregados (sem salário individual). A tela mostra R$ 1.721.996 e Servidores R$ 105.882: há diferença de R$ 1 por arredondamento. O teste de paridade centavo a centavo fica pendente (`it.todo`) até chegarem os valores exatos das células da planilha. Ver [desafios](ARCHITECTURE_CHALLENGES.md).

**Alertas** (nenhum bloqueia, exceto `cost_not_available` no envio):
- `margemSemImposto < metaBU` → alerta; aprovação exige comentário. BU sem meta no ano → alerta; aprovação também exige comentário.
- Custo de ano não cadastrado (fallback de ano).
- **Referência:** item do Squad com preço implícito mensal (`custoMensal × (1 + markup do Squad)`) mais de **20%** abaixo do preço de referência do cargo + nível no mês (`REFERENCE_DEVIATION_BP = 2000`). Visível só com `person.salary.view` na BU; sem a permissão, o servidor nem calcula.
- Validade vencendo em até 7 dias ou vencida (só exibição).
- **Renovação:** `Δ = contrato do cenário principal − contratoAnterior`, em R$ e %. O contrato anterior vem do cenário aprovado da versão final de uma proposta ganha da mesma BU e cliente, ou de nome + valor manual (`previousGrossCents`). Se `Δ < 0`, o motivo é obrigatório antes do envio.

### Versões e cenários

- A proposta tem versões numeradas. A versão 1 nasce com a proposta e um cenário "Completo" principal.
- Cada versão tem **1 a 4 cenários ativos** e **exatamente 1 principal**. Cenário novo vazio ou duplicado de outro; só cenário não principal pode ser arquivado.
- Rascunho é vivo: recalcula com os custos vigentes. O cenário é salvo inteiro, com controle otimista (`expectedRev`); edição desatualizada → `conflict`.
- O envio para aprovação congela a **versão inteira**, com snapshot de todos os cenários ativos ([ADR 0008](adr/0008-versionamento-e-congelamento.md)). Recalcular do snapshot dá o mesmo resultado.

### Privacidade

- Sem `person.salary.view` na BU da proposta, o servidor não serializa custo por pessoa (por item e por mês) nem o alerta de referência. Custos agregados por componente e margens são visíveis a quem vê a proposta (`proposal.view`).
- A auditoria grava totais e decisões, nunca o snapshot.

## 3. Estados da proposta (`domain/proposal/status`)

```
draft → in_approval                  (submit: congela a versão)
in_approval → approved               (approve)
in_approval → draft                  (reject: versão "rejected"; cria N+1 em rascunho)
approved → sent → negotiating        (markSent, markNegotiating)
approved|sent|negotiating → draft    (revise: versão "superseded"; cria N+1 em rascunho)
sent|negotiating → won               (markWon)
draft|in_approval|approved|sent|negotiating → lost   (markLost)
```

`won` e `lost` são finais. Só `draft` pode ser arquivada (`archivedAt`). Mudança de valor depois da aprovação passa por "Revisar" e novo envio.

| Transição | Permissão | Pré-condições | Efeitos |
|---|---|---|---|
| draft → in_approval | `proposal.edit` | Cenário principal com ≥ 1 componente com custo > 0; nenhum item com `cost_not_available`; cliente ativo; probabilidade e validade preenchidas; motivo se renovação com Δ < 0 (`submission_blocked`) | **Congela a versão** com snapshot de todos os cenários ativos |
| in_approval → approved | `proposal.approve` (só o Diretor da BU; a Diretoria geral não aprova) | Comentário se margem < meta ou BU sem meta (`comment_required`) | Versão `outcome: approved` |
| in_approval → draft | `proposal.approve` | Comentário obrigatório | Versão `rejected`; cria N+1 em rascunho |
| approved → sent → negotiating | `proposal.edit` | — | — |
| approved\|sent\|negotiating → draft | `proposal.edit` | — | Versão `superseded`; cria N+1 em rascunho |
| sent\|negotiating → won | `proposal.set_outcome` | — | Grava status, data e versão final. Projeto, alocações e parcelas ficam para a Fase 3 |
| * → lost | `proposal.set_outcome` | Motivo ∈ {`price`, `scope`, `deadline`, `competition`, `other`}; com `other`, comentário obrigatório | Grava status, data, motivo e versão |

- Cada transição grava `decisions[]` (append-only), status, versão e `audit_events` na mesma transação.
- Probabilidade de ganho em Bp (0–10.000). Validade (`validUntil`) obrigatória para enviar; alerta a 7 dias e badge "vencida" depois da data, sem mudar o status.

## 4. Alocação e rateio (`domain/allocation`)

- Alocação = `{personId, buId, projectId|proposalId, bp, from, to, type: reserved|confirmed}`.
- Sobrealocação: Σ bp de uma pessoa num mês > 10000 → alerta (exceção pode ser registrada).
- **Rateio mensal:** custo mensal da pessoa × (bp confirmado em cada BU/projeto ÷ 10000).
- **Ociosidade:** `custoMensal × max(0, 10000 − Σbp confirmado)/10000` → BU de origem da pessoa.
- Previsão: inclui propostas abertas ponderadas por `probabilidadeBp`.

## 5. Cronograma de faturamento (`domain/billing`)

| Modelo | Geração |
|---|---|
| Alocação mensal | 1 parcela/mês de vigência, valor = contrato ÷ meses, data = último dia útil |
| Escopo fechado | 1 parcela por marco, valor = contrato × %marco; Σ% = 100% |
| Banco de horas | Única na contratação **ou** por consumo mensal (D10) |

- Resíduo de arredondamento vai para a **última parcela** (Σ parcelas = contrato, exato).
- Status: `forecast → to_invoice → invoiced → received`; `overdue` quando `dueDate < hoje` e não recebida (calculado na leitura ou por job diário).
- Aging: a vencer, 1–30, 31–60, 60+.

## 6. Realizado e margem real (`domain/actuals`)

- Importação: linhas `{competência, pessoa, projeto, horas}` (D1: talvez custos).
- Validação por linha: pessoa existe, projeto existe, horas ≥ 0, data válida dentro da competência. O relatório de erros indica linha, coluna, valor e problema.
- Importação gravada como lote (`importBatchId`), desfazível por reversão.
- `custoRealizado = Σ horas × custoHora(pessoa, competência)`
- `margemReal = (receitaFaturadaSemImposto − custoRealizado − custosDiretos) ÷ receitaFaturadaSemImposto`. Confirmar a base com a contabilidade.

## 7. Indicadores (`domain/indicators`)

- Pipeline ponderado = Σ (contrato × probabilidade) das propostas abertas.
- Projeção do ano = realizado + contratado a faturar no ano + pipeline ponderado com início no ano.
- Conversão = ganhas ÷ (ganhas + perdidas) no período.
- Semáforo: limites por BU e indicador (verde / amarelo / vermelho).

## Invariantes (testar sempre)

1. Σ parcelas de um projeto = valor contratado (centavos exatos).
2. Proposta `won` ⇒ existe projeto, ≥1 alocação reservada e ≥1 parcela (a partir da Fase 3; no epic-003, `won` grava só status, data e versão).
3. Snapshot congelado recalculado = valores gravados.
4. Σ (rateio + ociosidade) de uma pessoa no mês = custo mensal dela.
5. Nenhum documento financeiro com `deletedAt`/removido; só `archivedAt` ou reversão.
