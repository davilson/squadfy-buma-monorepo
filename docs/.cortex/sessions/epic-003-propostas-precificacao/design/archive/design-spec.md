# Design Spec: Propostas e precificação

**Status:** done
**Slug:** epic-003-propostas-precificacao
**Fase:** 4 — Design / UI (track STANDARD, modo A — markdown)
**Iniciado em:** 2026-12-02
**Fechado em:** 2026-12-02 (após compliance check: 1 bloqueante e 17 ajustes corrigidos) · revisada em 2026-12-03 no HANDOFF (alerta de referência e legenda de edição). Onde divergir, vale o `design.md`.
**Responsável:** Tech Lead (perfil techlead; sem designer dedicado)
**Link Figma (visão geral):** não existe (projeto sem Figma). Referência visual: `docs/assets/screens.pdf` págs. 4–8.

> **Direção** ([concepts.md](concepts.md)): abas no detalhe (Resumo · Precificação · Cenários), com KPIs no cabeçalho e documento congelado a partir do envio.
> **Regras de negócio:** `../../context.md` (regras 1–22). Esta spec não repete fórmulas.

---

## Inventário de telas

| # | Tela | Rota | Quem vê / age |
|---|---|---|---|
| T0 | Item "Propostas" na sidebar | shell | `proposal.view` |
| T1 | Propostas · Kanban (padrão) | `/propostas?view=kanban` | ver: `proposal.view` · criar: `proposal.edit` |
| T2 | Propostas · Lista | `/propostas?view=lista` | idem T1 |
| T3 | Nova proposta | `/propostas/nova` | `proposal.edit` |
| T4 | Cabeçalho da proposta (layout comum) | `/propostas/[id]` (layout) | `proposal.view`; as ações dependem do status e da permissão |
| T5 | Proposta · Resumo | `/propostas/[id]` | idem T4 |
| T6 | Proposta · Precificação | `/propostas/[id]/precificacao?cenario=` | editar: `proposal.edit` + versão não congelada |
| T7 | Proposta · Cenários | `/propostas/[id]/cenarios` | idem T6 |
| T8 | Cadastros · Precificação (padrões por ano) | `/cadastros/precificacao?ano=` | ver: `registry.view` · editar: `pricing.edit` |
| D1 | Enviar para aprovação | Dialog (T4) | autor com `proposal.edit` |
| D2 | Revisar proposta | AlertDialog (T4) | `proposal.edit` |
| D3 | Marcar como enviada / em negociação | AlertDialog (T4) | `proposal.edit` |
| D4 | Marcar como ganha | Dialog (T4) | `proposal.set_outcome` |
| D5 | Marcar como perdida | Dialog (T4) | `proposal.set_outcome` |
| D6 | Pessoa, perfil genérico ou vaga (Squad) | Dialog (T6) | edição |
| D7 | Custo direto | Dialog (T6) | edição |
| D8 | Editar dados gerais | Dialog (T5) | `proposal.edit`, só `draft` |
| D9 | Novo cenário / renomear | Dialog (T6, T7) | edição |
| D10 | Arquivar rascunho / arquivar cenário | AlertDialog | edição |
| D11 | Conflito ao salvar | AlertDialog (T6) | — |
| D12 | Aprovar com margem abaixo da meta | AlertDialog (T5) | `proposal.approve` |

Aprovar e reprovar acontecem no **painel de decisão** do Resumo (T5), que já mostra o impacto. Só a aprovação abaixo da meta pede confirmação extra (D12). Ver *Notas de design* 2.

---

## Componentes

**Reutilizados de `custom-components.md`, sem mudança:** PageHeader, KpiCard, StatusBadge, MarginBadge, ProposalStatusStepper, PricingWaterfall, RenewalComparison.

**Reutilizados do epic-002, ainda fora do catálogo** (registrar no HANDOFF via `/cortex:design-update`):
- RevisionTag (`src/components/registry/revision-tag.tsx`: texto de revisão, não é componente visual próprio);
- diálogo "Criar ano a partir de" (`copy-year-dialog`);
- Sheet "Histórico de revisões".

**Reutilizados com ajuste de conteúdo** (P0-1 do ux-audit: modelo de markup no lugar da tabela de preço):

| Componente | Ajuste |
|---|---|
| **KanbanColumn + ProposalCard** | Linha 2 do card = **cliente** (não há "área" no modelo). Estado contextual: "Aguarda você", "Vence em N dias", "Vencida", "Editado hoje/há N dias". Sem "Deck pronto" (D11 fora do escopo). |
| **PricingComponentTabs + PricingTable** | Abas por componente usam `Tabs` **secundária** (o laranja fica com as abas Resumo · Precificação · Cenários). Colunas novas: Tipo e Período. Mini-cards editáveis em rascunho. |
| **FinancialSummaryPanel** | Linhas: Custo · Markup · Desconto · Valor sem imposto · Imposto · Valor do contrato · Lucro bruto. Destaque da margem com a base. Sem "Preço de tabela" e sem "Gerar deck". |
| **ScenarioCard** | Linhas no modelo de markup e margem com base. Sem os blocos "descrição" e "riscos": o modelo de cenário (architecture.md) não tem esses campos. Ver *Notas de design* 6. O slot do badge de origem ("Criado por agente") fica reservado para a Fase 5 (princípio 5). |
| **GridActionBar** | Uso ampliado: além da MonthlyGrid, barra de edição do cenário (T6, tabela) e do formulário de padrões (T8). Rótulo "N alterações" em vez de "N células alteradas". Ver *Notas de design* 5. |

**Componente novo** (registrar no HANDOFF em `custom-components.md`):

| Componente | Base do DS | Por que não basta o existente |
|---|---|---|
| **ApprovalDecisionPanel** | Card + Alert + lista de definições + Textarea + Button `destructive-outline` + Button `approve` | O protótipo põe o comentário de aprovação no fim do histórico (pág. 5), longe do impacto e dos botões (que ficam no cabeçalho). O painel junta impacto, comentário e decisão num só bloco (princípio 3). |

**Rótulos novos de StatusBadge** (registrar no HANDOFF):

| Grupo | Rótulos |
|---|---|
| Status da proposta | Rascunho (`neutral`, já existe) · Em aprovação (`info`, já existe) · Aprovada (`ok`) · Enviada (`info`) · Em negociação (`info`) · Ganha (`ok`) · Perdida (`neutral`) · Arquivada (`neutral`, já existe) |
| Desfecho da versão | Aprovada (`ok`) · Reprovada (`crit`) · Substituída (`neutral`) |
| Tipo de item | Pessoa (`neutral`) · Perfil genérico (`neutral`) · Contratar (`info`, já existe) |
| Alerta de item | Abaixo da referência (`warn`) · Custo de 2027 (`warn`, ano do fallback) · Sem custo (`crit`) |
| Cenário | Principal (`info`) |
| Validade | Vence em N dias (`warn`) · Vencida (`crit`) |

**Competência (mês de início):** dois `Select` lado a lado, "Mês" (janeiro–dezembro) e "Ano" (ano corrente − 1 a + 3), sob o label "Início". Não usa `<input type="month">`: a exceção 1.5.0 cobre só `type="date"`, e `month` vira texto livre no Firefox e no Safari. Quando o Date Picker for instalado, trocar pelo modo competência dele.

---

## Wireframes

### T0 — Sidebar
Item "Propostas" entre "Visão consolidada" e "Alocação e capacidade" (ordem do protótipo, pág. 16). Aparece só com `proposal.view`. Ativo em `/propostas/**`.

### T1 — Propostas · Kanban

**Layout:** padrão das telas (sidebar 250px; conteúdo com padding 40/32).

**Região 1 — PageHeader**
- Caption: "BU Heineken · 14 propostas abertas · atualizado em 02/12/2026". Na visão "Todas as BUs": "Todas as BUs · 14 propostas abertas · atualizado em 02/12/2026".
- Título: "Propostas".
- À direita: Tabs default **Kanban | Lista** e Button `default` "Nova proposta" (só com `proposal.edit`).

**Região 2 — KPIs (4 KpiCard)**
1. **Pipeline aberto**: `R$ 4,3 mi`. Nota: "Soma do valor do contrato das propostas abertas".
2. **Pipeline ponderado**: `R$ 2,1 mi`. Nota: "Valor × probabilidade de ganho".
3. **Aguardando sua aprovação**: `2 propostas`. Nota: "R$ 648 mil em valor do contrato". Variante `accent-value` (laranja) quando > 0. Só para quem tem `proposal.approve`; para os demais, o card é **Em aprovação**, com o mesmo valor e a mesma nota.
4. **Vencem em 7 dias**: `1 proposta`. Nota: "1 vencida" quando houver; senão, "Nenhuma vencida".

Os valores usam o **cenário principal** da versão atual. "Abertas" = rascunho, em aprovação, aprovada, enviada e em negociação.

**Região 3 — Filtros** (linha única)
- Input "Buscar" (placeholder "Nome da proposta ou cliente").
- Combobox "Cliente".
- Select "Modelo de contrato" (Todos · Alocação mensal · Escopo fechado · Banco de horas).
- Link "Limpar filtros", visível com filtro ativo.

**Região 4 — Desfechos**
- Dois Button `outline` `sm` à esquerda, acima das colunas: "Ganhas em 2026 · 4 · R$ 2,3 mi" e "Perdidas em 2026 · 2 · R$ 0,8 mi".
- Abrem a Lista filtrada pelo status e pelo ano fiscal corrente. Resolve o P1-4.

**Região 5 — Colunas** (5, sempre visíveis)
- Ordem: Rascunho · Em aprovação · Aprovada · Enviada · Em negociação.
- Grade de 5 colunas iguais, com `min-width` 176px. Abaixo disso, `ScrollArea` horizontal com fade de 24px (nunca scrollbar nativa clara; P1-3).
- Cabeçalho da coluna: bolinha decorativa (`aria-hidden`) + nome + "3 · R$ 1,2 mi".
- Cards ordenados por: "aguarda você" primeiro, depois validade mais próxima, depois atualização mais recente.

**ProposalCard**
- Título (`text-body-strong`) + versão "v2" (`text-caption`, à direita).
- Cliente (`text-caption`, `--muted-foreground`).
- Badges empilhados: modelo de contrato (`neutral`) e MarginBadge "Margem 33%". O tooltip da MarginBadge diz "33,3% sobre o valor sem imposto · meta 35%".
- Separator, depois valor do contrato (`text-body-strong`, mono, resumo: "R$ 540 mil") e estado contextual à direita (`text-caption`).
- Borda `--primary` quando aguarda ação do usuário, que é "Aguarda você" (texto `--primary`). Com `proposal.edit`, também quando há bloqueio de envio no rascunho, com estado "Revise para enviar".
- O card inteiro é um link para T5. Foco no card mostra `--ring`.

**Notas de wireframe:** sem arrastar e soltar (transições exigem regras e comentário). Kanban sem filtro de margem (o protótipo tinha): cor de margem já está no card, e o filtro volta se houver pedido.

### T2 — Propostas · Lista

**Regiões:** PageHeader, KPIs e filtros iguais a T1. Os filtros ganham um Select "Status": Abertas (padrão) · Todos · cada status · Arquivadas. Sem a Região 4: os desfechos são filtros de status aqui.

**Tabela** (Table + TanStack, ordenável, cabeçalho fixo):
- Abaixo de 1440px, fica em `ScrollArea` com a primeira coluna fixa.
- Indicação de mais colunas: fade de 24px (`transparent` → `--card`) na borda direita e scrollbar visível do ScrollArea.
- Contêiner focável com `aria-label` "Tabela de propostas, role horizontalmente".

| Coluna | Conteúdo | Alinhamento |
|---|---|---|
| Proposta | título (`text-body-strong`) + cliente (`text-caption`) + badge "Renovação" (`neutral`) quando houver | esquerda |
| Status | StatusBadge | esquerda |
| Versão | `v2` | direita |
| Modelo | texto | esquerda |
| Valor do contrato | `R$ 1.721.996` | direita, tabular |
| Margem | MarginBadge `33,3%` (tooltip com base e meta) | direita |
| Probabilidade | `60%` | direita |
| Validade | `18/12/2026` + badge "Vence em 3 dias"/"Vencida" | esquerda |
| Atualizada | "há 2 dias" (`--subtle-foreground`) | direita |

- Ordenação padrão: Atualizada (desc).
- Linha clicável (link no título; a linha toda tem área de clique).
- Rodapé: "14 propostas · R$ 4,3 mi em valor do contrato".

### T3 — Nova proposta

**Breadcrumb:** Propostas / Nova proposta.
**PageHeader:** caption "BU Heineken" e título "Nova proposta". Sem ações no cabeçalho: o CTA fica no fim do formulário.

**Card "Dados gerais"** (grade de 3 colunas, como o protótipo pág. 5):
- Linha 1:
  - Título da proposta (2 colunas).
  - BU: Select, só visível para quem tem mais de 1 BU no escopo; senão o caption do cabeçalho basta.
- Linha 2: Cliente (Combobox) · Modelo de contrato (Select) · Início (Selects "Mês" + "Ano").
- Linha 3: Duração (meses) · Probabilidade de ganho (%) · Validade da proposta (data).
- Linha 4: Link da documentação · Link da proposta comercial (opcionais).

**Card "Renovação"**
- Checkbox "É renovação de um contrato anterior". Ao marcar, aparece o Select "Contrato anterior" com:
  - as propostas **ganhas** da mesma BU e cliente ("MyBar 2026 · R$ 2.095.080");
  - a opção final "Informar manualmente".
- "Informar manualmente" abre dois campos: Nome do contrato anterior e Valor do contrato anterior (R$).
- Sem cliente escolhido, o Select fica desabilitado com helper "Escolha o cliente para ver os contratos anteriores."

**Card "Padrões de precificação"** (só leitura)
- Texto: "Os componentes começam com imposto de 20% e markup de 50%, os padrões de 2027. Você pode mudar em cada componente."
- O ano é o do mês de início. Sem padrões no ano, usa o do ano anterior e diz: "padrões de 2026; 2027 ainda não tem padrões".

**Ações** (rodapé, alinhadas à direita): link "Cancelar" e Button `default` "Criar proposta".
- Ao criar, vai para T6 (Precificação) com o cenário "Completo".
- Toast: "Proposta criada."

### T4 — Cabeçalho da proposta (layout comum às abas)

**Breadcrumb:** Propostas / MyBar 2027 (/ Precificação | Cenários).

**Linha 1:**
- Título "MyBar 2027" (`text-page-title`).
- À direita: ações do funil, ver tabela *Ações por status* abaixo.

**Linha 2** (`text-caption`, badges `text-badge`):
- Badge "Renovação de MyBar 2026" (`neutral`), quando houver.
- StatusBadge do status + "· v1". Ex.: "Rascunho · v1".
- "BU Heineken · 12 meses · jan/27 a dez/27 · Heineken · Alocação mensal". A BU aparece sempre, para fazer sentido na visão "Todas as BUs".
- Links "Documentação" e "Proposta comercial" (Button `link`), quando houver.
- Validade: "Válida até 18/12/2026", ou badge "Vence em 3 dias" / "Vencida".

**Linha 3:** ProposalStatusStepper (indicador, P2-9). O último passo mostra "Ganha" ou "Perdida" conforme o desfecho, ou "Ganha / perdida" quando ainda não há.

**Linha 3b — Quem edita** (só para quem tem `proposal.view` sem `proposal.edit`): caption `text-caption`, `--muted-foreground`, "Somente a Diretoria geral e o Diretor da BU editam esta proposta." (`content-guidelines.md` 1.5.0).

**Linha 4 — Contexto dos números** (`text-caption`, `--muted-foreground`):
- "Cenário principal · Completo".
- Em T6/T7 com outro cenário selecionado: "Cenário em edição · Enxuto (não é o principal)".

**Linha 5 — KPIs (4 KpiCard, do cenário da Linha 4):**
1. **Valor do contrato**: `R$ 1.721.996`. Nota: "Já com imposto · 12 meses".
2. **Lucro bruto**: `R$ 459.199`. Nota: "Markup efetivo de 50% sobre R$ 918.398 de custo".
3. **Margem sobre o valor sem imposto**: `33,3%`.
   - Nota: "Meta da BU: 35% · −1,7 pp · 26,7% sobre o contrato".
   - Variante `highlight-warn` quando abaixo da meta.
   - Sem meta no ano: nota "A BU não tem meta de 2027" e variante `default`.
4. Depende da proposta:
   - **Renovação:** **Vs. MyBar 2026** `−17,8%`, nota "R$ 2.095.080 no contrato anterior".
   - **Demais:** **Valor ponderado** `R$ 1.033.198`, nota "Probabilidade de ganho de 60%".

**Linha 6 — Tabs default:** Resumo · Precificação · Cenários (cada aba é uma rota).

**Faixa de congelamento** (Alert `info`, entre os KPIs e as abas, quando a versão atual tem `frozenAt`):
- Título: "Versão 1 congelada em 18/11/2026".
- Texto: "Custos, markup, desconto e imposto ficaram fixos no envio para aprovação. Para mudar valores, revise a proposta; isso cria a versão 2."

**Ações por status** (no máximo **um** `default` laranja; `approve` só em decisão financeira):

| Status | Quem | Ações (direita → esquerda) |
|---|---|---|
| `draft` | `proposal.edit` | `default` "Enviar para aprovação" (D1) · DropdownMenu "Mais ações": Arquivar rascunho (D10), Marcar como perdida (D5, se `set_outcome`) |
| `in_approval` | `proposal.approve` na BU | `outline` "Ir para a decisão": link para o painel de decisão (T5 `#decisao`), que foca o comentário. Aprovar (`approve`) e Reprovar (`destructive-outline`) existem **só** no painel. |
| `in_approval` | demais | nenhuma ação; na Linha 2, texto "Aguardando aprovação do Diretor da BU" |
| `approved` | `proposal.edit` | `default` "Marcar como enviada" (D3) · `outline` "Revisar proposta" (D2) · Mais ações: Marcar como perdida |
| `sent` | `proposal.edit` / `set_outcome` | `outline` "Marcar como ganha" (D4) · `outline` "Marcar em negociação" (D3) · `outline` "Revisar proposta" (D2) · Mais ações: Marcar como perdida |
| `negotiating` | idem | `outline` "Marcar como ganha" (D4) · `outline` "Revisar proposta" (D2) · Mais ações: Marcar como perdida |
| `won` / `lost` | — | nenhuma ação |

Quem não tem a permissão da ação não vê o botão (não fica desabilitado).

### T5 — Proposta · Resumo

**Layout 2:1** (conteúdo + resumo lateral, `design-system.md` › Layout).

**Coluna principal, de cima para baixo:**

1. **Alerts de negócio** (só os que valem):
   - `warn` **Margem abaixo da meta da BU.** "O cenário principal tem margem de 33,3% sobre o valor sem imposto, abaixo da meta de 35%. Para aprovar, o Diretor da BU deixa um comentário justificando."
   - `crit` **Proposta não pode ser enviada.** Lista os bloqueios (regra 15) como links para onde se resolve: "Defina a validade" → D8; "2 pessoas sem custo cadastrado" → T6.
   - `warn` **Proposta vencida.** "A validade terminou em 18/12/2026. Atualize a validade antes de enviar ao cliente." Só em `draft`/`approved`/`sent`/`negotiating`. A saída é sempre o D8: completo em `draft` e reduzido (probabilidade e validade) nos demais. Mudar validade não muda valor, então não exige revisão.

2. **ApprovalDecisionPanel** (`id="decisao"`). Aparece só para quem tem `proposal.approve`, com status `in_approval`.
   - Título: "Sua decisão sobre a versão 1".
   - Lista de impacto (pares rótulo/valor, `text-body`, valores mono à direita):
     - Margem sobre o valor sem imposto: 33,3% (−1,7 pp da meta de 35%)
     - Margem sobre o contrato: 26,7%
     - Valor do contrato: R$ 1.721.996
     - Vs. contrato anterior: −17,8% (−R$ 373.084), com o motivo registrado em citação
     - Alertas de item: "1 pessoa abaixo do preço de referência" (link para T6)
   - Textarea "Comentário" (4 linhas).
     - Helper quando obrigatório: "Obrigatório: margem abaixo da meta."
     - Helper quando opcional: "Opcional ao aprovar. Obrigatório ao reprovar."
   - Texto de impacto (`text-caption`, acima dos botões): "Ao aprovar, a versão 1 fica aprovada e pode ser enviada ao cliente. Ao reprovar, a proposta volta para Rascunho com a versão 2, copiada da versão 1."
   - Ações à direita: `destructive-outline` "Reprovar" e `approve` "Aprovar proposta". Durante a ação, os labels mudam para "Reprovando…" e "Aprovando…".
   - **Aprovar abaixo da meta** (ou sem meta no ano) pede uma confirmação curta (`feedback-states.md` › Confirmação de ação crítica). É o **D12**, um AlertDialog:
     - título "Aprovar com margem abaixo da meta";
     - texto "A versão 1 tem margem de 33,3% sobre o valor sem imposto, 1,7 pp abaixo da meta de 35%. Seu comentário fica registrado na proposta e na auditoria.", com o comentário citado abaixo;
     - ações "Cancelar" + `approve` "Aprovar proposta".
     - Acima da meta, aprovar não pede confirmação: o painel já mostra o impacto.

3. **Card "Dados gerais"** (leitura; grade de 3 colunas como T3).
   - Ação no cabeçalho do card: `outline` `sm` "Editar dados" (D8), só em `draft` com `proposal.edit`.
   - Probabilidade e validade continuam editáveis em `approved`/`sent`/`negotiating`, porque não mudam valor. O botão vira "Editar probabilidade e validade" e abre o D8 só com esses dois campos.

4. **Card "Renovação"** (só se for renovação): RenewalComparison com:
   - barras "MyBar 2026" × "MyBar 2027" e o card de diferença (`warn` quando negativa);
   - quando a diferença é negativa:
     - em `draft`: Textarea "Motivo da redução", com Button `outline` `sm` "Salvar motivo";
     - nos demais status: o motivo vem em texto.

5. **Card "Versões e decisões"**:
   - Tabela de versões: Versão · Enviada em · Desfecho (badge) · Cenário principal · Valor do contrato · Margem s/ valor sem imposto (MarginBadge com tooltip de base).
   - Versão 1 ainda não enviada: uma linha "v1 · Rascunho · não enviada" e, na linha do tempo, só "Diretor da BU criou a proposta · 10/11/2026".
   - Abaixo, linha do tempo de decisões (Avatar com iniciais + texto + data em `--subtle-foreground`).
     - "Diretor da BU enviou a versão 1 para aprovação · 18/11/2026 16:42"
     - Comentários em citação (`--muted`, borda esquerda `--border`).
   - Origem agente aparece como no protótipo ("Agente (via MCP) …"), pronto para a Fase 5.

**Coluna lateral — FinancialSummaryPanel** (cenário principal):
- Overline "CENÁRIO PRINCIPAL · COMPLETO · 12 MESES".
- Linhas:
  - Custo · R$ 918.398
  - Markup (50%) · + R$ 459.199
  - Desconto · − R$ 0
  - **Valor sem imposto · R$ 1.377.598**
  - Imposto (20%) · + R$ 344.399
  - **Valor do contrato · R$ 1.721.996**
  - Lucro bruto · R$ 459.199
- Card de margem colorido pelo status da MarginBadge: `33,3%` (`text-kpi-lg`), "sobre o valor sem imposto · meta 35% · −1,7 pp".
- Nota de congelamento, quando houver: "Custos congelados no envio para aprovação (18/11/2026)."
- Ações: `outline` "Ver cálculo" (T6) e `outline` "Comparar cenários" (T7).

### T6 — Proposta · Precificação

**Barra da aba** (acima do card de componentes):
- À esquerda: Select "Cenário" (Completo · principal | Enxuto | …). Troca o `?cenario=`; com alterações não salvas, abre o AlertDialog "Descartar alterações".
- À direita, em rascunho: `outline` "Novo cenário" (D9).

**Alerts de cálculo** (acima do card):
- `warn` **Custo de 2028 ainda não cadastrado.** "3 pessoas usam o custo de 2027 nos meses de 2028. Cadastre os planos de 2028 em Cadastros › Prestadores para o valor refletir o ano." Saída: link para Cadastros.
- `crit` **Pessoa sem custo.** "Eng. de dados · Pleno não tem pessoa ativa para calcular o custo médio. Escolha outro perfil ou uma pessoa." O envio fica bloqueado.

**Card "Componentes da proposta"** (largura total)
- Cabeçalho:
  - título + caption "Cada componente tem markup, desconto e imposto próprios, como as abas da planilha";
  - em rascunho, `outline` "Adicionar componente" → DropdownMenu com os tipos que ainda faltam (Squad, Infra e cloud, Licenças e ferramentas, Fornecedores e terceiros, Mídia e outros).
- Tabs secundárias por componente: "Squad · R$ 1.616.114", "Infra e cloud · R$ 105.882". O valor é o do contrato do componente.
- **Conteúdo do componente Squad:**
  - PricingTable em `ScrollArea` com 1ª coluna fixa.
    - Indicação de mais colunas: fade de 24px na borda direita e scrollbar visível.
    - Contêiner focável com `aria-label` "Tabela de pessoas do componente Squad, role horizontalmente".

    | Coluna | Conteúdo |
    |---|---|
    | Pessoa | nome (pessoa), "Perfil genérico" ou "Vaga" (`text-body-strong`) |
    | Função | cargo · nível |
    | Tipo | badge Pessoa / Perfil genérico / Contratar |
    | % atuação | `100%` |
    | Período | `jan/27 a dez/27` |
    | Meses | `12` |
    | Custo mensal | `R$ 11.600,00`; vira "Varia por ano" + Tooltip com os anos quando o período cruza anos |
    | Custo no período | `R$ 139.200,00` |
    | Alertas | badges de alerta de item |
    | Ações | ghost `icon-sm` (`aria-label` "Ações de Giovanna J.", Tooltip "Mais ações") com DropdownMenu: Editar (D6), Remover |

  - Linha de total: "Custo do time · R$ 861.928". Painel sem centavos; centavos só no custo mensal por pessoa.
  - **Badge "Abaixo da referência" e privacidade:**
    - **Sem `person.salary.view`:** o alerta **não existe** (context regra 11). O servidor não serializa badge, tooltip nem contagens (painel de decisão, ScenarioCard, D6, simulação). Até a presença do badge revelaria uma faixa do custo da pessoa.
    - **Com a permissão:** badge + tooltip com o texto completo (ver Microcopy).
  - Sem `person.salary.view`: as colunas "Custo mensal" e "Custo no período" **não existem** (o dado não chega ao client). Acima da tabela vai o caption "Seu perfil não dá acesso a salários individuais. Mostrando o custo agregado." A linha de total continua.
  - Ações abaixo da tabela (rascunho): `outline` "Adicionar pessoa", `ghost` "Adicionar perfil genérico", `ghost` "Adicionar vaga" (D6).
  - Caption de fórmula: "Custo mensal = custo anual da pessoa ÷ 12, do cadastro em Cadastros › Prestadores. Perfil genérico e vaga = média das pessoas ativas do cargo e nível. O rascunho recalcula quando o cadastro muda."
- **Custos diretos** (todo componente; no Squad, abaixo das pessoas):
  - Sub-título "Custos diretos".
  - Tabela: Descrição · Recorrência (Mensal × 12 / Único) · Valor · Total · Ações.
  - Rascunho: `ghost` "Adicionar custo" (D7).
  - Em componentes sem pessoas, é a única tabela. Vazio: "Nenhum custo neste componente. Adicione servidores, licenças ou outro custo." + "Adicionar custo".
- **Ajustes do componente** (4 sub-cards em `--muted`, grade de 4):
  1. **Custo**: `R$ 861.928` (leitura) · "time + custos diretos".
  2. **Markup**: Input `%` (rascunho) ou valor (congelado) · nota "+ R$ 430.964" · helper "Padrão 2027: 50%" quando diferente do padrão.
  3. **Desconto**: Select de unidade (`%` | `R$`) + Input · nota "− R$ 0 · sobre o valor sem imposto, antes do imposto".
  4. **Imposto**: Input `%` · nota "+ R$ 323.223 · gross-up".

**Card "Do custo ao valor do contrato"** — PricingWaterfall (soma dos componentes):
- Barras: Custo do time · Custos diretos e fornecedores · Markup (50%) · Desconto · Imposto (20%) · Valor do contrato.
- Callout `info` fixo "Markup não é margem": "O markup de 50% sobre o custo vira 33,3% de margem sobre o valor sem imposto e 26,7% sobre o valor do contrato. O sistema mostra as três leituras para evitar comparar números diferentes com a meta."
- Quando os componentes têm markups diferentes, o rótulo vira "Markup (efetivo 47,2%)".
- Alternativa textual (A8): as barras são `aria-hidden`; rótulo e valor de cada etapa ficam numa `dl` lida em ordem. O mesmo vale para o RenewalComparison em T5.

**GridActionBar** (rascunho com alterações):
- Esquerda: Badge `info` "3 alterações" + erros como links.
- Direita: "Descartar alterações" + "Salvar".
- Enquanto a barra aparece, o "Enviar para aprovação" do cabeçalho some (regra da GridActionBar).

**Modo congelado:**
- Nenhum input nem ação de edição: Select de cenário, tabs e tabelas em leitura.
- Os sub-cards mostram valores em texto.
- A faixa de congelamento (T4) explica como mudar.

### T7 — Proposta · Cenários

**Barra da aba:**
- À esquerda: caption "Mesmo cliente, prazo de 12 meses e padrões de 2027 · versão 1".
- À direita, em rascunho: `outline` "Adicionar cenário" (D9). Some quando já há 4 cenários, com o caption "Limite de 4 cenários por versão."

**Grade de ScenarioCard:** 1 a 4 cards. Usa 3 colunas em 1280–1439px e 4 colunas a partir de 1440px; o 4º card quebra a linha.

**ScenarioCard (ajustado):**
- Título (`text-section`) + badge "Principal" (`info`).
- Overline "MARGEM SOBRE O VALOR SEM IMPOSTO" + `33,3%` (`text-kpi-lg`) + caption "Meta 35% · −1,7 pp".
- Linhas (rótulo / valor mono): Valor do contrato · Valor sem imposto · Custo · Lucro bruto · Margem sobre o contrato · Pessoas (FTE).
- Diferença para o principal, nos cards que não são o principal, em linha própria:
  - "Vs. principal · −R$ 120.000 · −2,1 pp";
  - sinal tipográfico `−`; cor só no texto `--status-*-foreground` + o próprio sinal.
- Bloco "Time" (`text-caption`): "Tech lead · Sênior · 100%", "Vaga · Eng. de dados · Pleno · 100%".
- Bloco "Alertas", quando houver: badges de alerta.
- Rodapé, em rascunho:
  - principal: texto "Cenário principal" centralizado e card com borda `--primary`;
  - demais: Button `outline` "Usar como principal".
  - DropdownMenu no canto superior: ghost `icon-sm` com `aria-label` "Ações do cenário Enxuto" e Tooltip "Mais ações". Itens: Editar (T6 `?cenario=`), Duplicar, Renomear (D9), Arquivar cenário (D10; não disponível no principal).
- Congelado: sem rodapé de ações nem menu. O badge do principal fica.

**Acessibilidade da comparação:** cada card é um `article` com `aria-labelledby` no título. As linhas são `dl`/`dt`/`dd`, para o leitor de tela ler "Valor do contrato, R$ 1.721.996".

### T8 — Cadastros · Precificação

**Shell:** T0 do epic-002, com uma aba nova **"Precificação"** depois de "BUs e metas". Leva o Select "Ano fiscal". Aba de catálogo global: o caption não cita BU (exceção 1.2.0 do PageHeader).

**Cabeçalho da aba:**
- RevisionTag "Revisão 2 · Diretoria geral · 01/12/2026".
- À direita: `outline` "Histórico" (Sheet de revisões), `outline` "Criar 2028 a partir de 2027" (copy-year-dialog, sem reajuste %) e `default` "Editar padrões". Os dois últimos só com `pricing.edit`.
- Sem `pricing.edit`: caption "Somente a Diretoria geral edita os padrões de precificação."

**Card "Padrões de 2027":**
- Linha 1: **Alíquota de imposto** `20%` (Input `%` em edição) + helper "Gross-up: valor do contrato = valor sem imposto ÷ (1 − alíquota)."
- Tabela "Markup padrão por componente": Componente · Markup (`50%`) · Margem equivalente sobre o valor sem imposto (`33,3%`, leitura, calculada).
  - Essa coluna reforça "markup não é margem": mostra o que cada markup entrega antes de desconto.
  - Linhas: Squad · Infra e cloud · Licenças e ferramentas · Fornecedores e terceiros · Mídia e outros.
- Alert `info` fixo: "Os padrões valem para propostas criadas daqui em diante. Componentes já criados mantêm os próprios valores, e versões enviadas ficam congeladas."

**Edição:**
- Inputs no card + GridActionBar ("Salvar" grava nova revisão).
- Para manter um só padrão de salvar no produto, usa a mesma barra das grades. Ver *Notas de design* 5.

**Vazio (ano sem padrões):**
- Título "2028 ainda não tem padrões de precificação."
- Frase "Propostas que começam em 2028 usam os padrões de 2027 até você criar este ano."
- CTA `default` "Criar 2028 a partir de 2027".
- No vazio, "Editar padrões" e o `outline` "Criar 2028 a partir de 2027" saem do cabeçalho da aba (um só CTA laranja).

**Confirmação ao salvar:** sem AlertDialog de impacto. Diferente da tabela de referência e do contrato, os padrões não alteram nenhum valor existente: só o ponto de partida de componentes novos. O Alert `info` fixo já diz isso.

### Diálogos

**D1 — Enviar para aprovação** (Dialog, 560px)
- Título: "Enviar versão 1 para aprovação".
- Resumo (lista): cenário principal "Completo", valor do contrato, margem sobre o valor sem imposto com a distância da meta, número de cenários.
- Se houver bloqueios: Alert `crit` "Resolva os itens abaixo para enviar." com a lista. O botão de confirmar fica `aria-disabled` (focável), sem tooltip, porque o Alert já explica.
- Renovação com Δ < 0 e sem motivo: Textarea "Motivo da redução" **dentro do diálogo**, obrigatório, que grava junto com o envio.
- Texto de impacto: "Ao enviar, custos, markup, desconto e imposto desta versão ficam congelados. O Diretor da BU aprova ou reprova; para mudar valores depois, será preciso revisar a proposta."
- Ações: "Cancelar" + `default` "Enviar para aprovação".

**D2 — Revisar proposta** (AlertDialog)
- Título: "Revisar a proposta".
- Texto: "Isso cria a versão 2 em rascunho, copiada da versão 1, e a proposta volta para Rascunho. A versão 1 continua no histórico como substituída. A nova versão precisa de nova aprovação."
- Ações: "Cancelar" + `default` "Criar versão 2".

**D3 — Marcar como enviada / em negociação** (AlertDialog)
- Enviada: "Marcar como enviada ao cliente?" + "Registra que a versão 1 aprovada foi enviada em 02/12/2026."
- Em negociação: "Marcar como em negociação?" + "Registra que o cliente respondeu e a proposta está em negociação."
- Botão `default` com o verbo: "Marcar como enviada" / "Marcar em negociação".

**D4 — Marcar como ganha** (AlertDialog: não tem campos; primeiro foco em "Cancelar")
- Título: "Marcar MyBar 2027 como ganha".
- Resumo: versão final, cenário, valor do contrato, margem sobre o valor sem imposto e período.
- Texto de impacto: "A proposta sai do pipeline e fica registrada como ganha com a versão 1. Essa ação não pode ser desfeita."
- Alert `info`: "Projeto, alocações reservadas e cronograma de faturamento serão criados na próxima etapa do produto. Por enquanto, a proposta fica registrada como ganha com a versão 1."
- Ações: "Cancelar" + `approve` "Confirmar proposta ganha".

**D5 — Marcar como perdida** (Dialog)
- Título: "Marcar MyBar 2027 como perdida".
- Select "Motivo": Preço · Escopo · Prazo · Concorrência · Outro.
- Textarea "Comentário": obrigatório com "Outro" (helper "Descreva o motivo."); senão "Opcional".
- Texto de impacto: "A proposta sai do pipeline e fica registrada como perdida com a versão 1. Essa ação não pode ser desfeita."
- Ações: "Cancelar" + `default` "Marcar como perdida". Não é `destructive`: perder não apaga nada.

**D6 — Pessoa, perfil genérico ou vaga** (Dialog, 560px)
- Título conforme o tipo: "Adicionar pessoa" / "Adicionar perfil genérico" / "Adicionar vaga" (ou "Editar …").
- Campos:
  - Pessoa: Combobox de prestadores **ativos e em contratação da BU da proposta**, com "nome · cargo · nível".
  - Perfil e vaga: Combobox "Cargo e nível".
  - % de atuação (Input `%`, 1–100).
  - Início no mês (Select com os meses da proposta: "jan/27 (mês 1)" …).
  - Meses (Input, até o fim da proposta).
- Prévia (com `person.salary.view`):
  - "Custo mensal R$ 11.600,00 · custo no período R$ 139.200,00".
  - Quando aplicável: "Usa o custo de 2027 nos meses de 2028".
  - Badge "Abaixo da referência" com o preço de referência.
- Prévia **sem** `person.salary.view`: só o alerta de período ("Usa o custo de 2027 nos meses de 2028"); sem custo e sem alerta de referência.
- Ações: "Cancelar" + `default` "Adicionar pessoa" / "Adicionar perfil" / "Adicionar vaga" / "Aplicar alterações". Altera o rascunho local; grava pelo "Salvar" da barra.

**D7 — Custo direto** (Dialog)
- Campos: Descrição · Recorrência (Select: Mensal, multiplica pelos meses da proposta / Único) · Valor (R$).
- Prévia: "Total R$ 56.471,04 (R$ 4.705,92 × 12)".
- Ações: "Cancelar" + `default` "Adicionar custo" / "Aplicar alterações".

**D8 — Editar dados gerais** (Dialog, 720px): mesmos campos de T3 (Dados gerais + Renovação). Salva direto, sem barra, e mostra o toast "Dados gerais salvos."
- Mudar início ou duração recalcula os itens. Quando algum item ficaria fora do período, um Alert `warn` no diálogo avisa: "2 pessoas terminam depois do novo fim e serão ajustadas para caber em 6 meses."

**D9 — Novo cenário / renomear** (Dialog)
- Campos: Nome; para novo cenário, Select "Começar de": Vazio | Duplicar "Completo" | Duplicar "Enxuto"….
- Ações: `default` "Criar cenário" / "Renomear".

**D10 — Arquivar** (AlertDialog)
- Rascunho: "Arquivar MyBar 2027? A proposta sai das listas e do pipeline e continua no histórico e na auditoria." → "Arquivar rascunho".
- Cenário: "Arquivar o cenário Enxuto? Ele sai da comparação e da lista de cenários desta versão." → "Arquivar cenário".
- Botão `destructive-outline`.

**D11 — Conflito ao salvar** (AlertDialog)
- Título: "Este cenário foi alterado por outra pessoa".
- Texto: "Ana Souza salvou o cenário Completo às 10:14. Recarregue para ver a versão atual; suas alterações não salvas serão descartadas." Usa o nome da pessoa, não o perfil.
- Ações: `outline` "Manter minhas alterações na tela" e `default` "Recarregar".

---

## UI de alta fidelidade

> Layout, regiões e componentes por tela estão nos wireframes acima. Esta seção fixa os tokens e regras visuais comuns e as particularidades por tela.

### Tokens comuns

| Elemento | Token | Valor (escuro) |
|---|---|---|
| Fundo da página | `--background` | `#0A0A0A` |
| Cards, painéis, colunas do kanban | `--card` + borda `--border` 1px, `--radius-lg` | `#141414` / `#2A2A2A` / 12px |
| Sub-cards (ajustes do componente, citações) | `--muted`, `--radius` | `#1C1C1C` / 8px |
| Título de tela | `text-page-title` (CAIXA ALTA via CSS) | JetBrains Mono 32/40 |
| Números de KPI | `text-kpi`; margem do resumo e do cenário `text-kpi-lg` | mono 32/40 · 44/52 |
| Valores em tabela | `text-body` + `tabular-nums`, à direita | Inter 14/20 |
| Labels e cabeçalhos de coluna | `text-label`, `--muted-foreground` | 13/18 |
| Notas de KPI, captions, timestamps | `text-caption`, `--muted-foreground` / `--subtle-foreground` | 12/16 |
| CTA principal | Button `default`, `--primary` + `--primary-foreground` | `#F97316` / `#0A0A0A` |
| Aprovar / confirmar ganha | Button `approve`, `--approve` + `--primary-foreground` | `#16A34A` / `#0A0A0A` |
| Reprovar / arquivar | `destructive-outline`, texto `--status-crit-foreground` | `#F87171` |
| "Aguarda você", borda de card pendente | texto e borda `--primary` | ≥ 4.5:1 sobre `--card` (A7) |
| Foco | `--ring` 2px, offset 2px | `#F97316` |
| Barras da cascata | Custo `--chart-muted`; markup `--chart-1`; desconto `--chart-2`; imposto `--chart-4`; contrato `--foreground` | como pág. 8 (desconto ≥ 3:1 nos dois temas; ver *Notas de design* 10) |
| Bolinhas das colunas do kanban | Rascunho `--chart-muted` · Em aprovação `--chart-4` · Aprovada `--status-ok-foreground` · Enviada `--chart-5` · Em negociação `--chart-3` | decorativas, `aria-hidden` |

Espaçamento: padding de card 24 · gap entre cards 16 (KPIs) / 24 (painéis) · linha de tabela 48 · inputs 40 (formulários) / 32 (sub-cards de ajuste e filtros).

### Responsividade

- **Desktop ≥ 1440px:** como descrito, com 4 ScenarioCards por linha.
- **1280–1439px (mínimo suportado):**
  - Kanban com 5 colunas de ≥ 176px.
  - T5 mantém 2:1.
  - PricingTable em `ScrollArea` com a 1ª coluna fixa.
  - 3 ScenarioCards por linha.
- **Abaixo de 1280px:**
  - Fora do suporte (`design-system.md`). Tabelas e kanban rolam na horizontal com fade.
  - T5 empilha a coluna lateral abaixo da principal.
- **Tablet e mobile:** não suportados neste produto.

### Acessibilidade por tela

| Tela | Pontos |
|---|---|
| T1 | Coluna = `section` com `aria-labelledby` ("Rascunho, 3 propostas, R$ 1,2 milhão"). Card = link com nome acessível completo: "Squad CRM Vendas, versão 1, Heineken, alocação mensal, margem 33% sobre o valor sem imposto, R$ 540 mil, editado hoje". `ScrollArea` focável. |
| T2 | `th scope`, `aria-sort` nas colunas ordenáveis; MarginBadge com texto (não só cor). |
| T3/D8 | Labels associados; unidade no label ("Duração (meses)", "Probabilidade de ganho (%)"); erros via `aria-describedby`; `mode: 'onTouched'`. |
| T4 | Stepper com `aria-current="step"`, sem foco nem cursor de botão (A6). KPIs com rótulo + valor + nota na ordem de leitura. Os botões Aprovar/Reprovar do cabeçalho são links para `#decisao` (role link, não button) e movem o foco para o Textarea. |
| T5 | ApprovalDecisionPanel como `section` "Sua decisão sobre a versão 1"; comentário obrigatório com `aria-required` dinâmico. |
| T6 | Tabs secundárias com setas. Inputs dos sub-cards com `aria-label` com unidade ("Markup do componente Squad, em porcentagem"). A região de KPIs é `aria-live="polite"` com debounce de 300ms durante a prévia (feedback-states). Coluna de alertas com texto, não só ícone. |
| T7 | `article` por cenário, `dl` para as linhas; a diferença para o principal é lida com sinal ("menos 2,1 pontos percentuais"). |
| T8 | Margem equivalente como texto; RevisionTag em `--subtle-foreground` (≥ 4.5:1). |
| Diálogos | Foco preso e retorno ao gatilho (Radix). Primeiro foco no primeiro campo; em AlertDialog, no botão "Cancelar". |

Validação: `@axe-core/playwright` em T1, T5, T6 e T7 nos E2E (dependência a instalar; já exigida no epic-002).

---

## Estados por tela

### T1/T2 — Propostas
- **Loading:** Skeleton dos 4 KPIs + 5 colunas com 2 cards cada (T1) ou 8 linhas da tabela (T2).
- **Empty (sem propostas na BU):**
  - Título "Nenhuma proposta ainda."
  - Frase "Crie uma proposta para montar custo, markup e imposto por componente."
  - CTA "Nova proposta" (só com `proposal.edit`).
  - Coluna vazia no kanban: texto `--subtle-foreground` "Nenhuma proposta".
- **Filtro sem resultado:** "Nenhuma proposta com esses filtros." + "Limpar filtros".
- **Error:** card bloqueante "Não foi possível carregar as propostas. Tente novamente." + "Tentar novamente".
- **Sem permissão:** rota 404 (layout).

### T3 — Nova proposta
- **Loading do Combobox de cliente:** spinner no popover.
- **Submit:** spinner + "Criando…".
- **Erro de validação:** inline.
- **Erro de ação:** toast persistente "Não foi possível criar a proposta. Tente novamente."
- **Sem clientes ativos:** Alert `info` "Nenhum cliente ativo. Cadastre o cliente em Cadastros › Clientes antes de criar a proposta." + link.
- **Success:** redireciona para T6 + toast "Proposta criada."

### T4/T5 — Cabeçalho e Resumo
- **Loading:** cabeçalho com Skeleton nos KPIs; Resumo com Skeleton de 3 cards + painel lateral.
- **Erro ao carregar:** card bloqueante "Não foi possível carregar a proposta. Tente novamente." + "Tentar novamente".
- **Proposta inexistente ou de outra BU:** 404.
- **Arquivada:** Alert `info` "Proposta arquivada em 02/12/2026. Ela não aparece nas listas nem no pipeline; o histórico e a auditoria continuam disponíveis." Saída: link "Voltar para Propostas". Sem ações; leitura.
- **Ação do funil:**
  - spinner no botão do diálogo, com o label de progresso: "Enviando…", "Aprovando…", "Reprovando…", "Criando versão 2…", "Registrando…";
  - sucesso: o diálogo fecha e o stepper e o status mudam na tela (`feedback-states.md`: mudança visível dispensa toast);
  - toast só quando há efeito que o stepper não mostra: "Proposta reprovada. A versão 2 está em rascunho." e "Versão 2 criada em rascunho.";
  - erro: toast persistente com causa e saída. Ex.: transição inválida porque outro usuário já mudou o status: "A proposta mudou de status enquanto você decidia. Recarregue para ver o estado atual."
- **Painel de decisão:**
  - "Aprovar" com comentário obrigatório vazio → erro inline "Escreva um comentário: a margem está abaixo da meta."
  - "Reprovar" sem comentário → "Escreva o motivo da reprovação."

### T6 — Precificação
- **Loading:** Skeleton da tabela (5 linhas) + 4 sub-cards + cascata.
- **Erro ao carregar:** card bloqueante "Não foi possível carregar o cenário. Tente novamente." + "Tentar novamente".
- **Prévia recalculando:** os KPIs mantêm o último valor; um caption discreto "Atualizando…" (`--subtle-foreground`) aparece ao lado da Linha 4 do cabeçalho. Números não animam; o KPI alterado recebe destaque de 1s `--muted`, desligado com `prefers-reduced-motion`.
- **Empty (componente sem itens):** ver T6 › custos diretos. Squad vazio: "Nenhuma pessoa neste componente. Adicione uma pessoa, um perfil genérico ou uma vaga."
- **Erros de validação** (na barra e inline no sub-card):
  - "Desconto maior que o valor sem imposto. Reduza o desconto."
  - "Informe um imposto menor que 100%."
  - "A pessoa termina depois do fim da proposta. Ajuste os meses."
- **Salvar:** spinner "Salvando…" → toast "Cenário salvo.". Conflito → D11.
- **Salvar com erro de servidor:** toast persistente "Não foi possível salvar o cenário. Suas alterações continuam na tela; tente novamente."
- **Congelado:** leitura + faixa de congelamento.

### T7 — Cenários
- **Loading:** Skeleton de 3 cards.
- **Erro ao carregar:** card bloqueante "Não foi possível carregar os cenários. Tente novamente." + "Tentar novamente".
- **Um único cenário:** card único + texto "Crie outro cenário para comparar, por exemplo um time enxuto ou um cenário com desconto." + "Adicionar cenário" (rascunho).
- **Usar como principal:** spinner no botão; sucesso → borda e badge mudam + toast "Enxuto é o cenário principal."

### T8 — Cadastros · Precificação
- Loading, vazio, conflito e histórico seguem os padrões do epic-002:
  - Skeleton do card;
  - erro ao carregar: "Não foi possível carregar os padrões de precificação. Tente novamente." + "Tentar novamente";
  - conflito: "Ana Souza salvou os padrões de 2027 às 10:14. Recarregue para ver a revisão atual."
- **Success:** "Padrões salvos." / "2028 criado a partir de 2027."

### Offline (todas)
Banner global de `feedback-states.md`; "Salvar", ações do funil e diálogos de escrita ficam desabilitados.

### Anúncios (todas)
Toasts de sucesso em `aria-live="polite"`; toasts de erro persistentes em `aria-live="assertive"`.

---

## Microcopy

### Nomenclatura obrigatória (P0-1, P0-2)

| Usar | Nunca |
|---|---|
| Valor do contrato | Preço final, preço |
| Valor sem imposto | Preço líquido, receita |
| Custo | Custo bruto (no protótipo; "bruto" confunde com lucro bruto) |
| Margem sobre o valor sem imposto (abreviado em badge: "Margem 33%" + tooltip com a base) | Margem bruta, margem sem base |
| Margem sobre o contrato | — |
| Markup | Margem para markup |
| Lucro bruto | Lucro |
| Preço de referência | Preço de tabela (como preço da proposta) |
| Pessoa (propostas) | Prestador, recurso, funcionário |
| Imposto (gross-up) | Taxa |

### Labels

| Campo | Label | Placeholder / helper |
|---|---|---|
| Título | "Título da proposta" | "MyBar 2027" |
| Cliente | "Cliente" | "Buscar cliente" |
| Modelo | "Modelo de contrato" | opções: Alocação mensal · Escopo fechado · Banco de horas |
| Início | "Início" | helper "Mês em que o contrato começa." |
| Duração | "Duração (meses)" | "12" |
| Probabilidade | "Probabilidade de ganho (%)" | "60" |
| Validade | "Validade da proposta" | helper "Até quando o cliente pode aceitar." |
| Links | "Link da documentação", "Link da proposta comercial" | "Opcional" |
| Renovação | "É renovação de um contrato anterior" · "Contrato anterior" · "Nome do contrato anterior" · "Valor do contrato anterior (R$)" | "MyBar 2026" |
| Motivo | "Motivo da redução" | helper "Ex.: time menor, escopo reduzido." |
| Item | "Pessoa" / "Cargo e nível" · "% de atuação" · "Início no mês" · "Meses" | "Buscar pessoa"; "Buscar cargo" |
| Custo direto | "Descrição" · "Recorrência" · "Valor (R$)" | "Servidores AWS" |
| Ajustes | "Markup (%)" · "Desconto" · "Imposto (%)" | — |
| Comentário | "Comentário" | — |
| Perda | "Motivo" · "Comentário" | "Opcional" |
| Cenário | "Nome do cenário" · "Começar de" | "Enxuto" |

### Botões

Nova proposta · Criar proposta · Editar dados · Salvar motivo · Enviar para aprovação · Aprovar proposta · Reprovar · Revisar proposta · Criar versão 2 · Marcar como enviada · Marcar em negociação · Marcar como ganha · Confirmar proposta ganha · Marcar como perdida · Arquivar rascunho · Adicionar componente · Adicionar pessoa · Adicionar perfil genérico · Adicionar vaga · Adicionar custo · Novo cenário · Adicionar cenário · Usar como principal · Duplicar · Renomear · Arquivar cenário · Ver cálculo · Comparar cenários · Editar padrões · Criar 2028 a partir de 2027 · Salvar · Descartar alterações · Cancelar · Recarregar.

### Validação (imperativo + objeto, content-guidelines 1.5.0)

- "Informe o título da proposta." · "Escolha o cliente." · "Informe o mês de início."
- "Informe a duração entre 1 e 60 meses." · "Informe a probabilidade entre 0% e 100%." · "Informe a validade para enviar."
- "Escolha o contrato anterior ou informe o valor." · "Informe o valor do contrato anterior."
- "Escreva o motivo da redução." · "Escreva um comentário: a margem está abaixo da meta." · "Escreva o motivo da reprovação."
- "Escolha o motivo da perda." · "Descreva o motivo."
- "Escolha a pessoa." · "Escolha o cargo e o nível." · "Informe a atuação entre 1% e 100%." · "Ajuste os meses para caber na proposta."
- "Informe a descrição." · "Informe o valor."
- "Desconto maior que o valor sem imposto. Reduza o desconto." · "Informe um imposto menor que 100%."
- "Informe o mês de início." (Select "Mês" ou "Ano" vazio)

### Tooltips e helpers

- MarginBadge: "33,3% sobre o valor sem imposto · meta da BU 35%".
- KPI Lucro bruto (ícone de informação, opcional): "Valor sem imposto − custo."
- Custo mensal "Varia por ano": "jan/27 a dez/27: R$ 11.600,00 · jan/28 a jun/28: R$ 11.600,00 (custo de 2027; 2028 ainda não cadastrado)".
- Overlines ("Cenário principal · Completo · 12 meses", "Margem sobre o valor sem imposto"): o texto fonte fica em caixa de sentença; a CAIXA ALTA vem do token `text-overline` (CSS).
- Badge "Abaixo da referência" (texto dado pelo servidor, conforme a permissão):
  - **com `person.salary.view`:** "Preço implícito R$ 17.400,00 por mês, 24% abaixo da referência de R$ 22.900,00 para Tech lead · Sênior em jan/27.";
  - **sem a permissão:** o alerta não é exibido nem serializado (context regra 11).
- Desconto: "Aplicado sobre o valor sem imposto, antes do imposto."
- Imposto: "Gross-up: o valor do contrato é o valor sem imposto ÷ (1 − alíquota)."

---

## Protótipo

N/A. Sem Figma; a referência visual é `screens.pdf` págs. 4–8, com os ajustes desta spec. A validação visual acontece no QA de design (Fase 7) sobre a implementação.

---

## Notas de design

1. **KPIs do cabeçalho seguem o cenário exibido.** Na Precificação de um cenário não principal, ver os números do principal confundiria. A Linha 4 diz de qual cenário são os números.
2. **Aprovação no painel + AlertDialog só abaixo da meta.** `feedback-states.md` pede AlertDialog **ou tela dedicada** para aprovar abaixo da meta. O painel é uma região, não uma tela; por isso a aprovação abaixo da meta (ou sem meta) confirma no D12. Acima da meta, o painel basta, porque o impacto já está à vista. O cabeçalho tem só "Ir para a decisão" (`outline`): verde fica restrito ao botão que de fato aprova.
3. **"Ganha" sem a tela "Registrar decisão".** A pág. 7 depende de projeto, alocações e parcelas (Fase 3). Neste épico, D4 deixa explícito o que ainda não acontece. A tela volta no épico de projetos.
4. **Kanban sem drag-and-drop.** Toda transição tem pré-condição ou comentário; arrastar criaria um caminho que precisaria abrir diálogo de qualquer forma.
5. **GridActionBar fora de uma MonthlyGrid (T6 e T8).** O componente está definido como barra da MonthlyGrid. Reusá-lo na edição do cenário (tabela) e no formulário de padrões mantém um só padrão de "editar → salvar" no produto. O rótulo muda de "N células alteradas" para "N alterações". Registrar no HANDOFF a ampliação: "barra de ações do modo edição de grades, tabelas e formulários com salvamento explícito".
6. **ScenarioCard sem descrição e riscos.** O protótipo tem esses campos, mas o modelo da arquitetura não. Incluí-los exige mudar `architecture.md` (campos `description` e `risks` no cenário). Fica como melhoria; os alertas de cálculo cobrem parte do "risco" visível.
7. **Tabs secundárias para componentes.** A pág. 8 usa underline laranja nos componentes, mas a regra de Tabs (`components.md`) reserva o laranja ao nível principal, que aqui é Resumo · Precificação · Cenários.
8. **"Custo bruto" → "Custo".** O mini-card da pág. 8 dizia "Custo bruto", que se confunde com "Lucro bruto".
9. **Valores do protótipo nos exemplos.** Os números da MyBar (pág. 8) são do caso de referência provisório. Quando a planilha chegar, os exemplos desta spec não mudam de forma, só de valor.
10. **Desconto na cascata usa `--chart-2`.** Não existe série de desconto no DS. `--status-crit-border` (proposto antes) é decorativo e fica abaixo de 3:1. `--chart-2` passa de 3:1 nos dois temas e não compete com o markup (`--chart-1`). A cor de "contratado a faturar" não aparece na mesma tela. Um token próprio (`--chart-discount`) fica como proposta para `/cortex:design-update`.
11. **Risco aceito — componente com uma pessoa.**
    - O problema: sem `person.salary.view`, o custo agregado de um componente com uma única pessoa equivale ao custo dela × meses. O mesmo vale para lucro bruto e margem, que permitem deduzir o custo.
    - Por que é aceito agora: hoje, quem vê propostas sem ver salário só seriam os perfis Gestor e Leitura, ainda não atribuíveis no MVP.
    - O que fazer: antes de habilitar esses perfis, definir uma regra de agregação mínima (ex.: ocultar custo, lucro e margem do componente com menos de 2 pessoas). Isso exige atualizar `architecture.md`; vai registrado como pendência no HANDOFF.
