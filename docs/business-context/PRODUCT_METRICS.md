# Métricas de produto

Há dois grupos de métricas. As **métricas de sucesso do produto** dizem se o BU Manager está cumprindo seu papel. Os **indicadores de negócio** são calculados pelo sistema para o usuário.

---

## 1. Métricas de sucesso do produto (MVP)

Os quatro sinais de sucesso definidos na entrevista de 30/11/2026:

| Objetivo | Métrica | Linha de base | Alvo inicial | Fonte |
|---|---|---|---|---|
| **Propostas mais rápidas** | Tempo do rascunho até "aprovada" | RESEARCH NEEDED (medir 2–3 propostas na planilha) | Em horas, não em dias | Auditoria (timestamps de status) |
| | Tempo do rascunho até o deck gerado | RESEARCH NEEDED | < 1 dia útil | Auditoria |
| **Fim da planilha** | % das propostas de 2027 da BU Heineken precificadas no sistema | 0% | 100% a partir de jan/2027 | Contagem de propostas |
| | Planilha de precificação atualizada depois do corte | Sim | Não | Verificação manual |
| **Margem sob controle** | % das propostas aprovadas abaixo da meta **sem** comentário justificado | n/a | 0% (garantido pelo sistema) | Propostas |
| | Dias entre o fim do mês e a importação do realizado | n/a | ≤ 7 dias | Histórico de importações |
| | Projetos com desvio de margem > 5 pp detectados antes do marco seguinte | n/a | 100% | Dashboard |
| **Recebimentos em dia** | Parcelas vencidas sem NF registrada | RESEARCH NEEDED | 0 | Parcelas |
| | % do faturado em atraso | 5,0% (exemplo das telas, nov/2026) | Tendência de queda | Dashboard |

**Métricas de adoção e confiança:**
- Divergência entre o valor do sistema e o da planilha nas propostas de conferência: **R$ 0**.
- Pessoas da BU com custo vigente cadastrado: **100%**.
- Uso via agente: proporção de leitura e escrita, ações críticas confirmadas e recusadas.

**Métricas de segurança (não negociáveis):**
- Incidentes de exposição de salário individual a perfil não autorizado (tela ou agente): **0**.
- Ações críticas executadas por agente sem confirmação: **0**.
- Ações sem registro de auditoria: **0**.

---

## 2. Indicadores de negócio calculados pelo sistema

| Indicador | Cálculo | Visões | Semáforo |
|---|---|---|---|
| Margem real vs. orçada | Margem realizada (receita faturada − custo realizado − custos diretos) vs. margem das propostas e meta da BU. Base: **valor sem imposto** | BU, projeto, mês | Limites por BU |
| Ocupação e ociosidade | % da capacidade alocada; custo em R$ da capacidade livre | BU, cargo, pessoa | Meta Heineken: ocupação > 80% |
| Receita e pipeline vs. meta | Receita faturada acumulada + pipeline ponderado vs. meta anual | Mensal, acumulado | Limites por BU |
| Recebimentos e inadimplência | Recebido vs. faturado; valor em atraso por faixa (a vencer, 1–30, 31–60, 60+) | Cliente, projeto | Limites por BU |
| Projeção de fechamento | Realizado + contratado a faturar + pipeline ponderado | Ano | % da meta |
| Funil comercial | Quantidade e valor por status; conversão (ganhas ÷ decididas); motivos de perda | Ano, período | — |

**Valores de referência das telas (nov/2026, ilustrativos):** meta anual R$ 9,0 mi e 35% de margem; realizado R$ 6,2 mi (69%); margem real 31,4%; ocupação 82%; ociosidade R$ 48,6 mil/mês; recebíveis em atraso R$ 312 mil; conversão 64% (9 de 14).

> Confirmar com o Diretor da BU se esses números são reais ou fictícios antes de usá-los como linha de base.

---

## 3. Saúde técnica que afeta o negócio

- Importação de realizado: % de linhas válidas na primeira tentativa (qualidade dos dados).
- Disponibilidade do servidor MCP.
- Idempotência: escritas duplicadas via agente = 0.
