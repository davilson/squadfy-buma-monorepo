# Metas e dashboard de saúde

**Fase:** 4 · Dashboard (o cadastro de metas foi antecipado para a Fase 1) · **Módulo:** 5 · **Telas:** Saúde da BU, Visão consolidada

## Propósito

Responder em uma tela se a BU está no caminho da meta anual.

## Saúde da BU

**Quatro indicadores com semáforo** (limites configuráveis por BU):

| Indicador | Cálculo | Exemplo (nov/2026) |
|---|---|---|
| Margem real vs. orçada | Margem realizada vs. margem das propostas e meta (base: valor sem imposto) | 31,4% vs. 35,2% orçada, meta 35% (Atenção) |
| Ocupação do time | % da capacidade alocada; ociosidade em R$ | 82%; R$ 48,6 mil/mês em 4 pessoas (No alvo) |
| Receita vs. meta anual | Faturado acumulado + pipeline ponderado vs. meta | R$ 6,2 mi = 69% de R$ 9,0 mi; pipeline ponderado R$ 2,1 mi (Atenção) |
| Recebimentos em atraso | Valor em atraso por faixa | R$ 312 mil, 7 parcelas, maior atraso 74 dias (Crítico) |

**Blocos:** receita faturada vs. meta mensal; projeção de fechamento (realizado + contratado a faturar + pipeline ponderado com início no ano); margem real vs. proposta por projeto; funil comercial do ano (quantidade, valor, conversão, principal motivo de perda); recebíveis por faixa de atraso; ocupação por cargo.

**Funcionalidades:** filtro por BU, período (mês/trimestre/ano) e projeto; drill-down de cada número até o registro de origem; exportação em planilha; atalho "Nova proposta".

## Visão consolidada (Diretoria geral)

Todas as BUs: receita total vs. meta somada, margem consolidada ponderada pela receita, ocupação média, recebíveis em atraso; tabela "Saúde por BU"; receita acumulada vs. meta proporcional; pessoas compartilhadas com custo rateado.

> Escopo de 12 meses: só a BU Heineken. A visão consolidada existe, mas com uma única BU real.

## Regras
- Projeção de fechamento só considera pipeline com início no ano corrente.
- Margem sempre na base do valor sem imposto.
- Toda cor de semáforo acompanha rótulo (No alvo / Atenção / Crítico).

## Notas para IA
- MCP: `get_bu_health`, `get_pipeline`, `get_receivables`.
- Ao resumir, siga a ordem margem → ocupação → receita → recebimentos, sempre com o status do semáforo.
