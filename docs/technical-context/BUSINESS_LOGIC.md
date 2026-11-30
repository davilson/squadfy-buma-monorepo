# Lógica de negócio

Especificação das regras que vivem em `src/domain/`. Unidades: **centavos** (`Cents`) e **basis points** (`Bp`, 1% = 100). Ver [ADR 0003](adr/0003-dinheiro-em-centavos-inteiros.md).

---

## 1. Custo da pessoa (`domain/cost`)

Regra da planilha atual (decisão de 30/11/2026):

```
salárioReajustado = salário × (1 + reajusteBp/10000)
custoAnual        = (salárioReajustado + benefícios + ferramentas) × 12 + salárioReajustado   // +1 salário extra
custoMensal       = custoAnual ÷ 12
custoHora         = custoMensal ÷ horasÚteisDoMês     // D8: 160 h fixo ou calendário
```

**Caso de referência:** salário R$ 8.000, reajuste 5%, benefícios R$ 500, ferramentas R$ 2.000 → **R$ 11.600,00/mês** (R$ 139.200/ano).

- Vigência: usa os valores vigentes na **data de referência** do cálculo.
- Perfil genérico: custo médio das pessoas **ativas** no cargo e nível na data de referência.
- Vaga (em contratação): custo médio do cargo ou valor informado.
- **Em aberto:** D2 (benefícios, ferramentas e reajuste por pessoa ou por política), D3 (PJ).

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
