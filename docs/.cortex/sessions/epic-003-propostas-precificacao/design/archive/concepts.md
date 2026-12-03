# Conceitos e Ideação: Propostas e precificação

**Status:** done
**Slug:** epic-003-propostas-precificacao
**Fase:** 3 — Ideate (track STANDARD)
**Iniciado em:** 2026-12-01T19:05:00-03:00
**Fechado em:** 2026-12-01T19:12:07-03:00
**Responsável:** Tech Lead (perfil techlead; sem designer dedicado)

---

## Problema central

**PROBLEMA CENTRAL:**
"O Diretor da BU precisa montar, comparar e levar uma proposta até a decisão num só lugar, com o número certo e a base explícita. Hoje o protótipo divide isso em telas inconsistentes: o detalhe (pág. 5) e a comparação (pág. 6) usam o modelo de tabela de preço, só a Precificação (pág. 8) usa markup, e o funil não tem lugar claro para enviar, aprovar, revisar e perder."

**CRITÉRIOS DE SUCESSO:**
- A MyBar 2027 é montada e enviada sem sair do contexto da proposta.
- Toda margem informa a base ("sobre o valor sem imposto") e a distância da meta em pp.
- O aprovador decide com o impacto na tela: margem vs. meta, Δ da renovação e alertas.
- Versão congelada nunca parece editável.

**RESTRIÇÕES:**
- Prazo jan/2027.
- Só componentes do DS (`components.md`, `custom-components.md`).
- "Ganha" não cria projeto neste épico, então a tela "Registrar decisão" (pág. 7) não se aplica: vira diálogo.
- Deck no Slides fora do escopo; "Gerar deck" não aparece.
- Custo individual não chega ao client sem `person.salary.view`.
- Problemas do ux-audit a resolver: P0-1, P0-2, P1-3, P1-4, P1-7 e P2-9.

---

## Alternativas exploradas

### Alternativa 1 — Abas no detalhe (Resumo · Precificação · Cenários)

**Conceito:**
- Uma rota por proposta (`/propostas/[id]`) com cabeçalho comum e três abas.
- O cabeçalho concentra identidade, status e ações do funil, além de uma faixa de 4 KPIs que acompanha todas as abas.

**Lógica:** o diretor alterna entre "o que é" (Resumo), "como chega no número" (Precificação) e "e se" (Cenários) sem perder o número principal de vista. É o modelo de abas que ele já usa em Cadastros.

**Fluxo resumido:**
1. Lista → abre a proposta (Resumo).
2. Precificação → monta componentes e pessoas → Salvar.
3. Cenários → compara e define o principal.
4. Ação do cabeçalho "Enviar para aprovação" → diálogo com bloqueios e impacto.
5. O aprovador abre o Resumo → painel de decisão → Aprovar (verde) ou Reprovar.

**Rascunho:**
```
Breadcrumb Propostas / MyBar 2027
MYBAR 2027                     [Ações secundárias (outline)]  [Ação do funil (1 laranja)]
[Renovação de MyBar 2026] [Rascunho · v1] 12 meses · Heineken · links
Stepper (indicador)
[KPI Valor do contrato] [KPI Lucro bruto] [KPI Margem s/ sem imposto] [KPI Vs. anterior]
Tabs: Resumo | Precificação | Cenários
```

**Componentes do DS:** PageHeader, Breadcrumb, ProposalStatusStepper, KpiCard, Tabs, Card, Table, PricingComponentTabs/PricingTable, PricingWaterfall, ScenarioCard, RenewalComparison, Dialog, Textarea.

**Pontos fortes:**
- Segue o `architecture.md` (rotas `[id]`, `[id]/precificacao`, `[id]/cenarios`).
- Separa ler de editar.
- KPIs sempre visíveis.

**Pontos fracos / riscos:** o aprovador alterna de aba para ver a cascata. Mitigação: um resumo da cascata no Resumo.

**Esforço:** Médio

### Alternativa 2 — Workspace único

**Conceito:** a tela MyBar vira a página da proposta.
- Coluna principal: KPIs, editor de componentes e cascata.
- Coluna direita: dados gerais (edição em Sheet), renovação e histórico.
- Cenários em abas acima dos KPIs; comparação em outra rota.

**Lógica:** densidade máxima, tudo numa página, como a planilha.

**Fluxo resumido:** abre → edita no mesmo lugar → envia/aprova por diálogo.

**Componentes:** os mesmos da Alt. 1, mais Sheet.

**Pontos fortes:** nenhum clique para ver qualquer número.

**Pontos fracos / riscos:**
- Página muito longa.
- Montar e aprovar misturados.
- Coluna lateral aperta a tabela em 1280px, o que agrava o P1-3.
- O comentário de aprovação vira diálogo, sem contexto visual.

**Esforço:** Médio-alto

### Alternativa 3 — Layout por status

**Conceito:** a mesma rota muda de forma conforme o status.
- Em `draft`: "Montagem" (editor MyBar).
- De `in_approval` em diante: "Documento de decisão" congelado, com KPIs, cascata, cenários e painel de aprovação.

**Lógica:** o momento de montar e o de decidir são tarefas diferentes.

**Fluxo resumido:** monta → envia → a página vira documento → aprova.

**Pontos fortes:**
- Versão congelada nunca parece editável.
- O aprovador fica focado.

**Pontos fracos / riscos:**
- Dois layouts para manter.
- A mesma URL muda de forma.
- "Revisar" troca o layout de volta, o que desorienta.

**Esforço:** Alto

---

## Comparativo

| Critério | Alt. 1 | Alt. 2 | Alt. 3 |
|----------|--------|--------|--------|
| Resolve o problema central | sim | sim | sim |
| Alinhamento com UX principles | alto | médio (densidade sim, prevenção fraca) | alto |
| Complexidade para o usuário | baixa | média | média |
| Esforço de implementação | médio | médio-alto | alto |
| Risco de regressão em features existentes | baixo | baixo | baixo |
| Uso de componentes do DS | alto | alto | alto |

**Alternativa mais forte:** Alt. 1. Equilibra densidade e separação de tarefas e segue a arquitetura já fechada.
**Segunda opção:** Alt. 3. Seria preferível se aprovar fosse feito por outra pessoa, num volume alto de propostas.

---

## Decisão

**Alternativa escolhida:** Alt. 1 — Abas no detalhe, com elementos da Alt. 3.

**Por que esta:** mantém os KPIs e as ações do funil sempre visíveis e separa montar, comparar e decidir em abas conhecidas (padrão de Cadastros). Reaproveita quase todos os componentes de domínio já catalogados.

**Aproveitado da Alt. 3:**
- Versão congelada (`frozenAt`) renderiza Precificação e Cenários **sem inputs**: valores em texto, mais a nota "Custos congelados no envio para aprovação (dd/mm/aaaa)". Para mudar, a ação é "Revisar proposta" (cria v N+1).
- **Painel de decisão** no Resumo, só para quem pode aprovar, quando o status é `in_approval`. Mostra margem vs. meta, Δ de renovação e alertas **acima** do comentário, com Reprovar (destructive-outline) e Aprovar (approve, verde).

**Descartado:**
- Coluna lateral fixa na Precificação (Alt. 2): a tabela precisa da largura total (P1-3).
- Troca de layout por status (Alt. 3).

**Decisões complementares:**
1. **Lista de propostas:**
   - Kanban compacto como vista padrão, com 5 colunas abertas: Rascunho, Em aprovação, Aprovada, Enviada, Em negociação.
   - Ganha e Perdida viram **contadores clicáveis** ("Ganhas · 4 · R$ 2,3 mi") que abrem a Lista filtrada. Resolve o P1-4.
   - Lista (tabela densa) como segunda aba.
2. **Salvamento do cenário:**
   - Barra de salvar explícita (padrão GridActionBar do epic-002), sem autosave.
   - A prévia dos KPIs e da cascata durante a edição vem de uma **ação de servidor de simulação**, que não grava, com debounce. O cliente nunca calcula com o custo individual (regra crítica 4).
   - Conflito → AlertDialog com quem salvou e quando.
3. **Terminologia (P0-1/P0-2):**
   - Somem "Preço de tabela" e "Preço final".
   - Os termos passam a ser: **Custo**, **Valor sem imposto**, **Valor do contrato**, **Lucro bruto**, **Margem sobre o valor sem imposto**.
   - Toda margem compactada (cards, badges) tem tooltip com a base.
4. **"Registrar decisão" (pág. 7):** neste épico vira dois diálogos:
   - "Marcar como ganha": resumo da versão final, aviso de que projeto e faturamento chegam na Fase 3, botão approve.
   - "Marcar como perdida": motivo obrigatório, comentário obrigatório se o motivo for "Outro".
5. **Stepper (P2-9):** indicador não interativo, com "Ganha" ou "Perdida" no último passo conforme o desfecho.
6. **Exemplos (P1-7):** todo texto de exemplo usa o Diretor da BU como autor (sem perfil Gestor).

**Próximo passo:** Fase 4 — DESIGN com a direção "Abas no detalhe + documento congelado".

---

## Materiais de ideação

| Formato | Link / Referência | Descrição |
|---------|------------------|-----------|
| Protótipo (PDF) | `docs/assets/screens.pdf` págs. 4–8 | Kanban, detalhe, cenários, registrar decisão, precificação MyBar |
| Auditoria | `docs/design-context/ux-audit.md` | P0-1, P0-2, P1-3, P1-4, P1-7, P2-9 aplicados acima |

---

## Motion Conceitual

| Interação | Comunica | Padrão em motion-principles.md |
|---|---|---|
| Barra de salvar do cenário entrando | "há alterações não salvas" | Sim: fade 150ms ease-out (GridActionBar), desligado com `prefers-reduced-motion` |
| Diálogos do funil (enviar, aprovar, reprovar, ganha, perdida) | confirmação com peso | Sim: Dialog/AlertDialog 150–200ms ease-out |
| Prévia recalculada (KPIs e cascata) | o número mudou | Sim: **números e barras não animam**; troca imediata + destaque de 1s (`--muted`) no KPI alterado |
| Troca de aba Resumo/Precificação/Cenários | continuidade | Sim: página 0ms; Skeleton no conteúdo |
| Kanban | — | Sem drag-and-drop neste épico; transições pelos botões do cabeçalho |
