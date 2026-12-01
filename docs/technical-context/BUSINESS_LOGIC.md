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

Por **componente** (`squad`, `infra`, `licenses`, `vendors`, `media_other`):

```
custoItem(squad)    = custoMensal × dedicaçãoBp/10000 × meses
custoComponente     = Σ custoItem + Σ custosDiretos
semImpostoBruto     = custoComponente × (1 + markupBp/10000)
semImposto          = semImpostoBruto − desconto                 // D4: confirmar ordem
contrato            = semImposto ÷ (1 − impostoBp/10000)          // gross-up
imposto             = contrato − semImposto
lucroBruto          = semImposto − custoComponente
```

Totais da proposta = soma dos componentes. Margens (sobre os totais):

| Leitura | Fórmula | Uso |
|---|---|---|
| **Margem s/ valor sem imposto** | lucroBruto ÷ semImposto | **Comparada à meta da BU** |
| Margem s/ contrato | lucroBruto ÷ contrato | Informativa |
| Markup efetivo | lucroBruto ÷ custo | Informativa ("markup não é margem") |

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

> A tela mostra R$ 1.721.996 e Servidores R$ 105.882: há diferença de R$ 1 por arredondamento. **Descobrir a regra exata de arredondamento da planilha** (por linha, por componente ou no total) antes de fechar o teste. Ver [desafios](ARCHITECTURE_CHALLENGES.md).

**Alertas:**
- `margemSemImposto < metaBU` → alerta; aprovação exige comentário.
- Preço de um item muito distante da tabela de referência do cargo → alerta de sanidade (limiar TO BE COMPLETED).
- Renovação: `Δ = contrato − contratoAnterior`; se `Δ < 0`, motivo obrigatório antes de enviar.

## 3. Estados da proposta (`domain/proposal/status`)

```
draft → in_approval → approved → sent → negotiating → won | lost
in_approval → draft            (reprovada)
approved|sent|negotiating → in_approval   (mudança de valor)
```

| Transição | Pré-condições | Efeitos |
|---|---|---|
| draft → in_approval | Versão válida | **Congela snapshot** ([ADR 0008](adr/0008-versionamento-e-congelamento.md)) |
| in_approval → approved | Actor = diretor da BU; comentário se margem < meta | — |
| in_approval → draft | Actor = diretor da BU | — |
| approved → sent | — | — |
| * → won | Status ∈ {sent, negotiating} | **Transação:** projeto + alocações reservadas + parcelas |
| * → lost | Motivo ∈ {preço, escopo, prazo, concorrência, outro} | — |

Validade: `validUntil`; alerta a 7 dias.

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
2. Proposta `won` ⇒ existe projeto, ≥1 alocação reservada e ≥1 parcela.
3. Snapshot congelado recalculado = valores gravados.
4. Σ (rateio + ociosidade) de uma pessoa no mês = custo mensal dela.
5. Nenhum documento financeiro com `deletedAt`/removido; só `archivedAt` ou reversão.
