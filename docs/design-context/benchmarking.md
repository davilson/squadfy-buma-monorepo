# Benchmarking · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

> Ferramenta interna: os "concorrentes" são as alternativas avaliadas no [cenário competitivo](../business-context/COMPETITIVE_LANDSCAPE.md). A análise abaixo foca em padrões de UX/UI, a partir do conhecimento público dos produtos. **[PENDENTE]**: validar com uso hands-on (trials).

---

## Alternativas diretas

| Produto | Pontos fortes (UX/UI) | Pontos fracos | Aprendizado |
|---|---|---|---|
| **Planilha Google Sheets** (status quo) | Flexível, conhecida, edição rápida em grade | Sem validação, sem estados, sem hierarquia visual | Manter edição em grade para itens de proposta; exportar para planilha sempre que possível |
| **Productive.io** | Orçamento, custo e margem por projeto num só lugar; relatórios configuráveis | Muitas telas e conceitos; feito para apontamento de horas | Margem por projeto ao lado do orçado; drill-down |
| **Runn** | Heatmap de capacidade claro; projetos "tentativos"; cenários | Pouco foco financeiro de proposta e faturamento | Mapa pessoas × meses com reservado vs. confirmado (já adotado) |
| **Kantata** | Profundidade em alocação e previsão | Interface enterprise densa e pesada | Evitar excesso de configuração |
| **Float** | Agenda de alocação muito legível | Sem financeiro | Legenda e cores de alocação consistentes |

## Referências visuais (inspiração, não concorrentes)

| Produto | O que aproveitar |
|---|---|
| Vercel / Linear (dashboards) | Tema escuro sóbrio, bordas de 1px no lugar de sombras, tipografia mono para dados técnicos |
| Stripe Dashboard | Apresentação de valores financeiros, tabelas densas legíveis, drill-down de números |
| Mercury / Ramp | Hierarquia de KPIs financeiros, estados de transação (prevista, faturada, recebida) |
| shadcn/ui blocks (dashboard) | Base de layout compatível com o stack |

---

## Padrões de mercado (não reinventar)

- Cards de KPI no topo + detalhamento abaixo.
- Kanban para funil comercial; alternância Kanban/Lista.
- Heatmap pessoas × tempo para capacidade.
- Aging de recebíveis por faixas de 30 dias.
- Stepper para importações em etapas, com prévia e validação.
- Badges de status com fundo suave.

## Diferenciação

- **Cascata do custo ao valor do contrato** com as três leituras de margem: ensina a regra ao usuário.
- **Comparação de cenários e de renovação** com distância da meta em pp.
- **Agente de IA como ator visível**: origem nas linhas de auditoria, cenários "criados por agente", fila de confirmação.
- **Uma ação, três efeitos** (proposta ganha) com prévia de conflitos.
