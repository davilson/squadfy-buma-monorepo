# Componentes customizados do projeto · BU Manager

**Status:** active
**Gerado em:** 2026-11-30
**Atualizado via:** /cortex:design → [6] HANDOFF (ao criar novos componentes)

> Componentes criados exclusivamente para este projeto. **Não** fazem parte do DS original da Squadfy.
> A carga inicial abaixo foi identificada nas 16 telas do protótipo (`docs/assets/screens.pdf`). Cada um é composto de primitivos do shadcn/ui.

---

## Como este arquivo é atualizado

Sempre que a Fase 6 (HANDOFF) de uma feature criar um componente que não existe no DS, o designer o registra aqui ao finalizar o handoff.

---

## Componentes

### PageHeader
**Telas:** todas · **Descrição:** contexto (caption: "BU Heineken · atualizado em 19/11/2026") + título mono CAIXA ALTA + ações à direita (tabs de período, Exportar, CTA laranja).
**Regras:** no máximo um CTA laranja; o contexto sempre informa BU e data de referência.

### BuSelector
**Telas:** sidebar · **Descrição:** overline "UNIDADE DE NEGÓCIO" + select com a BU ativa. Na visão consolidada mostra "Todas as BUs".
**Regras:** troca a BU de toda a área logada; só lista BUs permitidas ao perfil.

### KpiCard
**Telas:** Saúde da BU, Visão consolidada, Propostas, Alocação, Projetos, Detalhe do projeto, Precificação
**Anatomia:** label (text-body, muted) · StatusBadge opcional (canto superior direito) · valor (text-kpi, mono) · barra de progresso opcional · nota de contexto (text-caption: base, meta, comparação).
**Variantes:** `default`, `highlight-warn` (fundo âmbar; ex.: margem abaixo da meta), `highlight-crit` (fundo vermelho; ex.: em atraso), `accent-value` (valor colorido: laranja para ação pendente, vermelho para atraso).
**Regras:** valor sempre com unidade; nota sempre com a base ou a comparação ("Meta da BU: 35% · 26,7% sobre o contrato"). Clique leva ao drill-down.

### StatusBadge
**Descrição:** pill com fundo escurecido + texto do status. Variantes `ok`, `warn`, `crit`, `info`, `neutral`.
**Rótulos padrão:** No alvo · Atenção · Crítico · Em andamento · Em aprovação · Rascunho · Prevista · A faturar · Recebida · Em atraso · Disponível · Contratar · Conflito: 150% em jan.
**Regras:** **sempre com texto**; nunca só cor ou bolinha.

### MarginBadge
**Descrição:** badge de margem com valor e, quando houver, delta em pp: "Margem 33%", "22% (−16 pp)". Cor pela distância da meta da BU (ok ≥ meta; warn até X pp abaixo; crit abaixo disso; limites por BU).
**Regras:** tooltip informa a base ("sobre o valor sem imposto").

### ProposalStatusStepper
**Telas:** Detalhe da proposta · **Descrição:** sequência Rascunho → Em aprovação → Aprovada → Enviada → Em negociação → Ganha/perdida, com o passo atual destacado.
**Regras:** é **indicador**, não botão (ver ux-audit); transições são feitas pelas ações do cabeçalho.

### KanbanColumn + ProposalCard
**Telas:** Propostas (Kanban) · **Coluna:** bolinha de status + nome + "3 · R$ 1,2 mi". **Card:** nome + versão (v2), área, badge de modelo de contrato, MarginBadge, valor (mono) + estado contextual ("Editado hoje", "Aguarda você" em laranja, "Vence em 3 dias", "Deck pronto"). Borda laranja quando aguarda ação do usuário.

### PricingComponentTabs + PricingTable
**Telas:** Precificação (MyBar) · Abas por componente com valor ("Squad · R$ 1.616.114"); tabela pessoa · função · % atuação · meses · custo mensal; ações "Adicionar pessoa", "Adicionar perfil genérico"; rodapé com 4 mini-cards: custo bruto, markup, desconto, imposto.
**Regras:** custo mensal individual só aparece para quem vê salário; caso contrário mostra custo agregado do componente.

### PricingWaterfall ("Do custo ao valor do contrato")
**Descrição:** barras horizontais em cascata: custo do time → fornecedores → markup → desconto → imposto → valor do contrato (barra cheia, branca). Valores à direita, mono.
**Inclui:** callout `info` fixo "Markup não é margem" com as três leituras.

### RenewalComparison
**Descrição:** duas barras (contrato anterior vs. atual) + card de diferença (R$ e %) com pedido de motivo quando negativo.

### FinancialSummaryPanel
**Telas:** Detalhe da proposta (coluna direita) · Linhas custo/valor, destaque da margem em card colorido pelo status, nota de congelamento ("Custos congelados no envio para aprovação (18/11/2026)"), CTA "Gerar deck", "Comparar cenários".
**Regras:** precisa refletir o modelo de **markup** (ver ux-audit P0-1).

### ScenarioCard
**Telas:** Comparar cenários · Título + StatusBadge (Em aprovação / Criado por agente / Rascunho), descrição, margem (kpi-lg), linhas valor/custo/lucro/FTE/distância da meta, time, riscos, ação "Usar este cenário" (outline laranja) ou "Cenário em uso" (card com borda laranja).

### InstallmentSchedule
**Telas:** Registrar decisão, Detalhe do projeto · **Registrar decisão:** resumo "12 × R$ 60.000" + grade de meses. **Projeto:** tabela marco · % · valor · previsão · NF · recebimento · status · ação contextual (Cobrar / Registrar NF / Detalhes).

### AllocationHeatmap
**Telas:** Alocação e capacidade · Grade pessoas × meses. Célula: % + subtítulo ("livre", "2 BUs", "50% Varejo").
**Variantes de célula:** confirmada (laranja sólido) · reservada (borda tracejada) · livre (muted) · acima de 100% (vermelho escuro) · outra BU/parcial (marrom, **incluir na legenda**).
**Regras:** legenda sempre visível; célula acessível por teclado com descrição completa (aria-label "Bruno T., novembro 2026, 120% em 2 BUs, sobrealocado").

### AllocationConflictList
**Telas:** Registrar decisão · Lista pessoa · cargo · % · período + StatusBadge (Conflito / Disponível / Contratar).

### FunnelBars
**Telas:** Saúde da BU · Barras horizontais por status com quantidade e valor; texto de conversão e principal motivo de perda abaixo.

### AgingBuckets
**Telas:** Saúde da BU · 4 cards por faixa (a vencer, 1–30, 31–60, 60+) com cor crescente, valor e número de parcelas.

### RevenueVsGoalChart / ProjectionBar
**Descrição:** barras mensais com linha tracejada da meta; mês corrente parcial em `--chart-partial` (**legenda obrigatória**). Projeção: barra empilhada realizado + contratado + pipeline + falta, com blocos de legenda e valor.

### ImportStepper + ImportErrorTable
**Telas:** Importar realizado · Stepper 3 passos (Enviar planilha → Validar dados → Confirmar importação); tabela de erros linha · coluna · valor (mono) · problema (texto crit); prévia por projeto com desvio em MarginBadge-like; histórico com "Desfazer".

### PendingActionCard
**Telas:** Agentes e auditoria · Título da ação + nome técnico (mono, à direita) + resumo do impacto + origem ("Pedido por você via Claude · há 4 min") + Confirmar (approve) / Recusar (outline).
**Regras:** resumo sempre com valores e distância da meta.

### McpSessionList
Cliente (avatar com sigla) + usuário + datas + "Revogar" (destructive link).

### AuditLogTable
Quando · Quem · Origem (badge "Tela" neutral / "Agente · Claude" info) · Ação · Antes → depois. Filtros Todas/Tela/Agente; Exportar.

### PermissionMatrix
Permissão × perfil com valores "Sim" (ok), "Da própria BU"/"Atribuídas" (warn) e "—".

---

### [Modelo de entrada]

```
### <Nome do Componente>

**Feature de origem:** <slug da session>
**Criado em:** <data ISO 8601>
**Responsável:** <designer>
**Figma:** <link do frame ou "N/A">

**Descrição:**
**Anatomia:**
**Variantes:**
**Estados:** Default / Hover / Focus / Disabled / Loading / Empty
**Tokens aplicados:**
**Regras de uso:**

**Consideração para DS da Squadfy:** [ ] Sim / [x] Exclusivo deste projeto
```
