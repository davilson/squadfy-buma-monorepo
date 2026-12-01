# Design Spec: Cadastros base

**Status:** done
**Slug:** epic-002-cadastros-base
**Fase:** 4 — Design / UI (track STANDARD, modo A — markdown)
**Iniciado em:** 2026-12-01
**Fechado em:** 2026-12-01
**Responsável:** Tech Lead (sem designer dedicado)
**Link Figma (visão geral):** não existe (projeto sem Figma). Referência visual: `docs/assets/screens.pdf` p.13.

> Direção (concepts.md): **planilha com modo edição + atalhos**; vínculo de itens por **matriz itens × meses**.
> Regras de negócio: `../../context.md` (regras 1–23). Esta spec não repete fórmulas.

---

## Inventário de telas

| # | Tela | Rota | Quem edita | Ano fiscal |
|---|---|---|---|---|
| T0 | Shell da seção (cabeçalho, abas, ano) | `/cadastros` (layout) | — | sim |
| T1 | Tabela de referência | `/cadastros/tabela-referencia` | Diretoria geral | sim |
| T2 | Prestadores (lista) | `/cadastros/prestadores` | Diretoria geral, Diretor da BU (própria BU) | sim |
| T3 | Prestador (plano anual) | `/cadastros/prestadores/[id]` | idem T2 | sim |
| T4 | Cargos | `/cadastros/cargos` | Diretoria geral, Diretor da BU | não |
| T5 | Itens de custo | `/cadastros/itens` | Diretoria geral, Diretor da BU | sim |
| T6 | Clientes | `/cadastros/clientes` | Diretoria geral, Diretor da BU | não |
| T7 | BUs e metas | `/cadastros/bus` | Diretoria geral | sim (metas) |
| D1 | Criar ano N+1 a partir de N | Dialog (T1, T3, T5, T7) | conforme a aba | — |
| D2 | Histórico de revisões | Sheet (todas as grades) | leitura | — |

Ordem das abas = protótipo: **Tabela de referência · Prestadores · Cargos · Itens de custo · Clientes · BUs e metas**.

---

## Componentes novos (domínio) — registrar via `/cortex:design-update`

| Componente | Base do DS | Por que não basta o existente |
|---|---|---|
| **MonthlyGrid** (variantes de célula `number` e `checkbox`) | Table + Input numérico / Checkbox + ScrollArea + Tooltip + DropdownMenu | Não há data grid editável no catálogo (`InstallmentSchedule` e `AllocationHeatmap` só exibem). Grade 12 meses + total, primeira coluna e total fixos, modo leitura/edição. A variante `checkbox` é a matriz itens × meses do prestador (chamada abaixo de "ItemMonthMatrix" só para descrever o uso). |
| **GridActionBar** | Card + Button (default/outline) + Badge | Barra fixa no rodapé do conteúdo durante a edição (alterações, erros por célula, Salvar/Descartar). |

**Metadado de revisão** (não é componente): texto `text-caption` em `--subtle-foreground`, sem Badge — "Revisão 4 · Ana S. · 19/11/2026" ou "Revisão 4 · Agente · Claude a pedido de Ana S. · 19/11/2026". Nesta spec, "RevisionTag" se refere a esse texto.

**Variantes a registrar via `/cortex:design-update`:** Button tamanho `icon-sm` (24×24, só ícone); Tabs secundária (underline neutro `--muted-foreground`, sem laranja) para sub-abas dentro de uma aba; rótulos de StatusBadge "Ativo" (ok), "Em contratação" (info), "Desligado" (neutral), "Arquivado" (neutral); uso de `--muted-foreground` como marcador de mudança na grade.

Reutilizados de `custom-components.md`: **PageHeader**, **KpiCard**, **StatusBadge**, **MarginBadge**, **BuSelector** (shell).

---

## Wireframes

### T0 — Shell da seção
**Layout:** padrão das telas (sidebar 250px + conteúdo com padding 40/32).
- **Região 1 — PageHeader:** caption "Base usada em todos os cálculos de custo, preço e margem" (+ " · BU Heineken" nas abas escopadas por BU: Prestadores e BUs e metas) + título "Cadastros e metas" (caixa de sentença na fonte; CAIXA ALTA via CSS). Exceção registrada: abas globais (Tabela de referência, Cargos, Itens, Clientes) não citam BU porque o catálogo é global. À direita: **Select "Ano fiscal"** (ex.: `2027`) — só nas abas T1, T2/T3, T5, T7.
- **Região 2 — Tabs** (underline laranja na ativa). Cada aba é uma rota (link), não estado local.
- **Região 3 — conteúdo da aba.**
**Notas:** ano fiscal em `?ano=`; padrão = ano corrente. As opções do Select são os anos com dados + o próximo ano.

### T1 — Tabela de referência
- **Cabeçalho da aba:** à esquerda, `Tabs` secundárias **"Resumo do mês" | "Grade anual"**; ao lado, RevisionTag. À direita: **outline** "Histórico" · **outline** "Criar 2028 a partir de 2027" · **default** "Editar grade" (só na Grade anual, só Diretoria geral).
- **Resumo do mês** (layout da tela 13 do protótipo): Select "Mês" (padrão = mês corrente se o ano for o corrente, senão janeiro). Tabela: Cargo · Nível · Preço/hora · Preço/mês · Custo médio/mês · Margem implícita (MarginBadge). Nota abaixo: "Preço/hora = preço/mês ÷ 160 h. Cargos abaixo de 35% de margem implícita aparecem em destaque."
- **Grade anual:** MonthlyGrid com linhas = cargo + nível, colunas jan–dez, coluna "Média" (não "Ano": preço é mensal, a soma não tem leitura). Uma linha por cargo ativo.
- **Callout info** quando o ano seguinte já existe e é diferente: "2028 criado a partir de 2027 com reajuste de 6%. Propostas já enviadas mantêm os valores congelados."

### T2 — Prestadores (lista)
- **Cabeçalho da aba:** filtros à esquerda: Select "Status" (Ativos e em contratação · Todos · Desligados) e Combobox "Cargo". À direita: **default** "Novo prestador".
- **Tabela:** Prestador (text-body-strong) + e-mail (caption) · Cargo · Nível · BU (só para Diretoria geral) · Status (StatusBadge) · Contrato no ano · Custo mensal · Custo/hora · ação de linha ghost "Abrir plano".
- **Rodapé da tabela:** "8 prestadores · custo mensal somado R$ 96.420,00 (diluído)".
- Clique na linha ou em "Abrir plano" → T3.

### T3 — Prestador (plano anual)
- **Breadcrumb:** Cadastros e metas / Prestadores / Ana Souza.
- **Cabeçalho:** nome (text-section) + StatusBadge + "Eng. de dados · Pleno · BU Heineken"; à direita **outline** "Editar dados" (Dialog), **outline** "Histórico", **outline** "Criar 2028 a partir de 2027", **default** "Editar plano".
- **Linha de KpiCards (4):**
  1. **Custo mensal (diluído)** — `R$ 11.600,00` · caption "(contrato + 13ª nota + itens) ÷ 12"
  2. **Custo/hora** — `R$ 72,50` · caption "custo mensal ÷ 160 h"
  3. **Custo anual** — `R$ 139.200,00` · caption "2027"
  4. **Contrato no ano** — `R$ 109.200,00` · caption "12 notas + 13ª de dezembro"
- **Card "Contrato"** — MonthlyGrid de 1 linha editável "Contrato" + linha calculada (leitura) "13ª nota" só em dez + coluna "Ano".
- **Card "Ferramentas e benefícios"** — ItemMonthMatrix + Combobox "Adicionar item" no rodapé do card.
- Sem permissão de salário: não renderiza os KPIs 1, 2, 3 e 4 nem o card Contrato; em seu lugar, Alert info (ver Estados).

### T4 — Cargos
- Tabela: Cargo · Nível · Prestadores ativos · Status · ações (DropdownMenu: Editar, Arquivar).
- **default** "Novo cargo" → Dialog (Cargo, Nível).

### T5 — Itens de custo
- **Cabeçalho da aba:** Tabs secundárias "Todos · Ferramentas · Benefícios"; RevisionTag não se aplica (cada item tem revisões próprias — o histórico abre por linha). À direita: outline "Criar 2028 a partir de 2027", outline "Editar preços", **default** "Novo item".
- **Grade:** MonthlyGrid multi-linha: Item (nome + fornecedor em caption) · Tipo (Badge neutral "Ferramenta"/"Benefício") · jan … dez · "Ano". Valores = **custo por pessoa**. Cabeçalho da grade: "Valores em R$ por pessoa e mês".
- Ação de linha (DropdownMenu): Editar dados · Histórico de preços · Arquivar.

### T6 — Clientes
- Tabela: Cliente (nome + razão social caption) · CNPJ (mono, `12.345.678/0001-90`) · Contatos (nome do primeiro + "+2") · ações.
- **default** "Novo cliente" → **Sheet** (formulário mais longo, contatos repetíveis).

### T7 — BUs e metas
- **Card "Unidades de negócio"** — tabela: BU · Diretor responsável · Prestadores ativos · Status · ações (Editar, Arquivar). **outline** "Nova BU" (só Diretoria geral; o default da tela é "Editar metas").
- **Card "Metas 2027"** — Select "BU" (padrão = BU do seletor do shell). Dentro:
  - Linha de inputs: **Meta de margem (%)** com helper "sobre o valor sem imposto" · **Meta de receita no ano** (leitura = soma da grade) · outline "Distribuir valor anual igualmente".
  - MonthlyGrid 1 linha "Receita (meta, sem imposto)" + "Total 2027".
  - **Subcard "Limites do semáforo"** — tabela com 4 linhas (indicador) × colunas "No alvo" / "Atenção" / "Crítico (automático)":
    - Margem real vs. orçada: ≥ x% · ≥ y% · abaixo de y%
    - Ocupação do time: ≥ x% · ≥ y% · abaixo de y%
    - Receita vs. meta anual: ≥ x% · ≥ y% · abaixo de y%
    - Recebimentos em atraso: ≤ R$ x · ≤ R$ y · acima de R$ y
  - Ações: RevisionTag, outline "Histórico", outline "Criar 2028 a partir de 2027", **default** "Editar metas".

### D1 — Criar ano N+1 a partir de N (Dialog)
Título: "Criar 2028 a partir de 2027". Corpo: resumo do impacto (o que será copiado, quantas linhas), campo **Reajuste (%)** opcional (só T1 e T5), nota "2027 não muda. Você poderá alterar 2028 depois." Botões: "Cancelar" · **default** "Criar 2028".

### D2 — Histórico de revisões (Sheet)
Lista: Revisão · Data/hora · Autor · Origem (Tela/Agente) · "N células alteradas". Selecionar uma revisão mostra a grade dela em leitura (MonthlyGrid read-only) com células diferentes da revisão anterior marcadas.

---

## UI de alta fidelidade

### MonthlyGrid (componente)
| Parte | Especificação |
|---|---|
| Container | Card (`--card`, borda `--border`, `--radius-lg`, padding 24) com `ScrollArea` horizontal focável; sombra lateral sutil não — usar borda `--border` na 1ª e última coluna fixas |
| Cabeçalho | `text-label`, `--muted-foreground`; meses no formato `jan/27`; alinhados à direita; `<th scope="col">` |
| 1ª coluna (fixa, `position: sticky; left:0`) | min 200px; `text-body-strong`; fundo `--card` |
| Células numéricas | 96px; `text-body` + `tabular-nums`; alinhadas à direita; formato `8.400,00` (sem "R$" por célula; unidade no título do card ou caption "Valores em R$") |
| Coluna "Ano"/"Média" (fixa à direita) | 120px; `text-body-strong`; fundo `--card`; borda esquerda `--border` |
| Altura de linha | 48px (densa; limite inferior da faixa do DS) |
| Linha de total (multi-linha) | `text-body-strong`, borda superior `--border` |
| Mudança vs. mês anterior | em leitura, célula cujo valor difere do mês anterior recebe marcador de 2px à esquerda em `--primary-soft` + texto oculto "alterado em relação a <mês>" (auxílio, não status) |
| **Modo edição** | células viram `Input` (40px, `--muted` de fundo, borda `--input`, foco `--ring` 2px offset 2px); célula alterada nesta edição: fundo `--status-info` (fundo) + ponto `--status-info` texto; célula inválida: borda `--destructive` + `aria-invalid` |
| Atalho "Preencher até dezembro" | botão ghost `sm` 24×24 com ícone Lucide `ArrowRightToLine` (16px) que aparece na célula focada (e em hover); `aria-label="Preencher Contrato de março a dezembro com R$ 9.000,00"`; Tooltip "Preencher até dezembro" |
| Colar | colar valores separados por tab/linha (copiados do Google Sheets) preenche a partir da célula focada, para a direita e para baixo; valores inválidos marcam erro na célula |
| Teclado | Tab/Shift+Tab percorrem células; Enter desce uma linha; Esc sai do input sem perder o valor já digitado |

### GridActionBar (modo edição)
Fixa no rodapé da área de conteúdo (sticky bottom, `--card`, borda superior `--border`, padding 16/24). Esquerda: Badge `info` "3 células alteradas" e, se houver, texto `--status-crit` "2 células com valor inválido". Direita: **outline** "Descartar" · **default** "Salvar" (desabilitado com inválidos). Fade de entrada 150ms ease-out.

### ItemMonthMatrix
| Parte | Especificação |
|---|---|
| Linhas | item (nome) + Badge neutral do tipo; ordenadas: ferramentas, depois benefícios, alfabético |
| 1ª coluna | checkbox tri-state "todo o ano" + nome; `aria-label="Figma em todos os meses de 2027"` |
| Células | Checkbox centralizado (alvo 24×24 mínimo); Tooltip no hover/foco: "Figma · abr/27 · R$ 20,00" |
| Célula indisponível | Checkbox disabled + Tooltip "Figma sem preço em abr/27. Cadastre o preço em Itens de custo." (item arquivado: "Item arquivado em 10/03/2027.") |
| Cabeçalho do mês | DropdownMenu (ghost, `text-label`): "Copiar de <mês anterior>" · "Desmarcar todos" |
| Coluna "Ano" | soma do custo do item no ano para este prestador (`tabular-nums`) |
| Linha de total | "Total de itens no mês" com valor por mês e no ano |
| Adicionar item | Combobox no rodapé do card: lista itens ativos com preço no ano; ao adicionar, marca todos os meses com preço |
| Leitura | checkbox vira ícone Lucide `Check` (16px, `--foreground`) ou célula vazia; `aria-label` em cada célula ("Figma, abril de 2027, vinculado") |

### Tokens aplicados (todas as telas)
| Elemento | Token |
|---|---|
| Fundo de página | `--background` |
| Cards, células fixas | `--card` |
| Inputs, células em edição | `--muted` fundo, `--input` borda |
| Texto principal / números | `--foreground` |
| Labels, cabeçalhos, captions | `--muted-foreground` |
| Timestamps, RevisionTag | `--subtle-foreground` |
| CTA único da tela | `--primary` (Button default) |
| Foco | `--ring` |
| Badges de status | `--status-*` (ok/warn/crit/info/neutral) |
| Célula alterada (edição) | `--status-info` (fundo/texto) |
| Marcador de mudança (leitura) | `--primary-soft` |
| Título da seção | `text-page-title` (CAIXA ALTA via CSS) |
| KPIs de custo | `text-kpi` |
| Tabelas | `text-body`, `text-body-strong`, `text-label`, `tabular-nums` |

### Componentes por tela

**T0:** PageHeader · Tabs · Select (ano).
**T1:** Tabs (secundárias) · Select (mês) · Table + TanStack · MarginBadge · MonthlyGrid · GridActionBar · RevisionTag · Button (default/outline) · Alert info · Dialog (D1) · Sheet (D2).
**T2:** Select · Combobox · Table + TanStack (ordenação por nome, custo) · StatusBadge · Button default · Button ghost.
**T3:** Breadcrumb · StatusBadge · KpiCard ×4 · MonthlyGrid · ItemMonthMatrix · GridActionBar · Dialog (Editar dados: Form com Input, Combobox Cargo, Select Nível/Status/BU, Date Picker início/fim) · Alert info · Sheet (D2) · Dialog (D1).
**T4:** Table · StatusBadge · DropdownMenu · Dialog (Form: Input, Select) · AlertDialog (arquivar).
**T5:** Tabs · MonthlyGrid multi-linha · Badge neutral · DropdownMenu · Dialog (Form: Input nome, Select tipo, Input fornecedor, Textarea observação) · AlertDialog · Dialog (D1) · Sheet (D2).
**T6:** Table · DropdownMenu · Sheet (Form: Input nome, razão social, CNPJ com máscara; contatos repetíveis: Input nome, e-mail, telefone, papel; Button ghost "Adicionar contato" / "Remover") · AlertDialog.
**T7:** Card ×2 · Table · StatusBadge · Select (BU) · Input numérico (%, R$) · MonthlyGrid · Table (limites) com Inputs · GridActionBar · Dialog (BU: Input nome, Input slug só na criação, Combobox diretor) · AlertDialog · Dialog (D1) · Sheet (D2).

**Formulários:** todos com **Form (react-hook-form + Zod)**, validação **on blur + on submit** (feedback-states). Corrige o padrão divergente do epic-001 (A18).

### Responsividade
- **Desktop ≥ 1440px:** grades com scroll horizontal mínimo (12 × 96 + 200 + 120 ≈ 1.470px ainda rola; esperado).
- **1280–1439px (mínimo suportado):** ScrollArea horizontal com 1ª coluna e "Ano" fixas; indicador visual de "mais colunas" (fade na borda direita da área rolável + scrollbar estilizada do ScrollArea).
- **Tablet/mobile:** fora do escopo (desktop-first, mínimo 1280px). Abaixo disso a tela continua funcional com scroll, sem layout dedicado.

### Acessibilidade (todas as telas)
- [x] Contraste: só tokens do DS; RevisionTag em `--subtle-foreground` (≥ 4.5:1 exigido pelo DS — validar A1).
- [x] Foco visível (`--ring` 2px offset 2px) em células, checkboxes e botões de atalho.
- [x] Ordem de Tab: cabeçalho → abas → ações → grade (linha a linha) → barra de ações.
- [x] ARIA: grade como `<table>` semântica (não `role="grid"` custom); `<th scope="col|row">`; inputs com `aria-label` "Contrato, março de 2027, em reais"; `aria-invalid` + `aria-describedby` apontando para a mensagem da GridActionBar; ScrollArea com `tabIndex=0` e `aria-label="Grade de 2027, role horizontalmente"`.
- [x] Alvos ≥ 24×24 (checkbox e botão de atalho).
- [x] Status sempre com texto (StatusBadge, MarginBadge com %).
- [x] Toasts em `aria-live`.

---

## Estados por tela

### Padrões comuns
- **Loading:** `loading.tsx` do segmento com Skeleton na forma final (KpiCards, linhas de tabela/grade). Ações: spinner no botão + label ("Salvando…", "Criando 2028…"), botão desabilitado. Timeout 15s → toast erro com "Tentar novamente".
- **Sucesso:** toast Sonner bottom-right 4s. Grade: "Grade salva · revisão 4." Cópia de ano: "2028 criado a partir de 2027." Cadastro: "Prestador cadastrado." / "Cliente atualizado." / "Cargo arquivado."
- **Erro de ação:** toast persistente "o que aconteceu + o que fazer".
- **Conflito (revisão desatualizada):** toast persistente "Esta grade foi alterada por Ana S. às 10:14. Recarregue para ver a revisão atual. Suas alterações não foram salvas." + ação "Recarregar". As alterações locais permanecem na tela até recarregar (o usuário pode copiá-las).
- **Erro bloqueante:** card no lugar do conteúdo "Não foi possível carregar os cadastros. Tente novamente em instantes." + "Tentar novamente".
- **Sair com alterações não salvas:** AlertDialog "Descartar alterações? Você alterou 3 células e não salvou." · "Continuar editando" · destructive-outline "Descartar alterações" (também no `beforeunload`).
- **Somente leitura (perfil sem edição):** botões de edição não renderizam; caption sob o título da aba: "Somente a Diretoria geral edita metas e a tabela de referência."

### T1 — Tabela de referência
- **Empty (ano sem tabela):** "Nenhum preço de referência para 2028. Crie 2028 a partir de 2027 ou preencha a grade." CTA default "Criar 2028 a partir de 2027" (outline "Preencher grade").
- **Empty (sem cargos):** "Nenhum cargo cadastrado. Cadastre os cargos para montar a tabela de referência." CTA "Ir para Cargos".
- **Sem permissão de salário:** colunas Custo médio/mês e Margem implícita **não existem** no DTO; nota: "Seu perfil não dá acesso a custos individuais. A margem implícita não é exibida."
- **Sem base:** cargo sem prestador ativo → Custo médio "—" e MarginBadge neutral "Sem base" (Tooltip: "Nenhum prestador ativo neste cargo e nível em 2027.").
- **Alerta:** MarginBadge warn/crit abaixo de 35% (com %).

### T2 — Prestadores
- **Empty:** "Nenhum prestador cadastrado em BU Heineken. Cadastre o primeiro prestador para calcular custos." CTA "Novo prestador".
- **Filtro vazio:** "Nenhum prestador com esses filtros." + "Limpar filtros".
- **Sem plano no ano:** colunas de custo "—" + Badge neutral "Sem plano em 2028".
- **Sem permissão de salário:** Contrato no ano, Custo mensal e Custo/hora **não existem no DTO** (filtrados no servidor por `serializeProvider`); as colunas não aparecem e o **rodapé de custo somado também não** (com filtro, a soma poderia revelar um valor individual). Nota: "Seu perfil não dá acesso a valores de contrato."

### T3 — Prestador
- **Sem plano no ano:** card único: "Ana Souza não tem plano em 2028. Crie a partir de 2027 ou preencha o contrato." CTA default "Criar 2028 a partir de 2027", outline "Preencher plano".
- **Edição:** KpiCards recalculam on change (debounce 300ms) com Badge neutral "Prévia, não salva" ao lado do título dos KPIs.
- **Sem itens:** dentro do card: "Nenhuma ferramenta ou benefício em 2027." + Combobox "Adicionar item".
- **Prestador desligado:** Alert info "Desligado em 31/08/2027. O plano de 2027 continua no histórico; anos seguintes não são criados." e edição do plano permitida só até o mês do desligamento (meses posteriores desabilitados).
- **Sem permissão de salário:** contrato, 13ª nota e custos **não existem no DTO** (filtrados no servidor); KPIs, card Contrato, "Ver histórico" do contrato e a cópia de ano não aparecem. Alert info "Seu perfil não dá acesso a valores de contrato. Mostrando apenas ferramentas e benefícios."
- **Não encontrado / outra BU:** página 404 padrão (não revela existência).

### T4 — Cargos
- **Empty:** "Nenhum cargo cadastrado. Cadastre cargos e níveis para usar na tabela de referência e nos prestadores." CTA "Novo cargo".
- **Arquivar bloqueado:** AlertDialog sem confirmação: "Não é possível arquivar Eng. de dados · Pleno: 3 prestadores ativos ou em contratação usam este cargo. Altere o cargo deles primeiro."
- **Duplicado:** erro inline em Nível: "Já existe Eng. de dados · Pleno."

### T5 — Itens de custo
- **Empty:** "Nenhuma ferramenta ou benefício cadastrado. Cadastre itens como Slack, Google Workspace ou Caju." CTA "Novo item".
- **Item sem preço no ano:** linha com células "—" e Badge warn "Sem preço em 2028" (texto + cor).
- **Arquivar:** AlertDialog "Arquivar Figma? Ele deixa de aparecer para novos meses. Os vínculos e custos já registrados continuam." · "Arquivar item".

### T6 — Clientes
- **Empty:** "Nenhum cliente cadastrado. Cadastre o cliente da BU para usar nas propostas." CTA "Novo cliente".
- **CNPJ inválido:** inline "CNPJ inválido. Confira os 14 dígitos."
- **CNPJ duplicado:** inline "Já existe um cliente com este CNPJ: Heineken Brasil."

### T7 — BUs e metas
- **Empty metas:** "Nenhuma meta para BU Heineken em 2027. Defina a meta de receita e de margem." CTA "Editar metas" (outline "Criar 2027 a partir de 2026" se 2026 existir).
- **Limites inválidos:** inline na linha: "O limite de Atenção precisa ser menor ou igual ao de No alvo." (recebimentos: "maior ou igual").
- **Arquivar BU bloqueado:** "Não é possível arquivar BU Heineken: 8 prestadores ativos ou em contratação. Transfira ou desligue os prestadores primeiro."
- **Arquivar BU:** AlertDialog "Arquivar BU Varejo? Ela deixa de aparecer no seletor de BU. Metas e histórico continuam consultáveis." · "Arquivar BU".

---

## Microcopy

### T0
- Caption: "Base usada em todos os cálculos de custo, preço e margem"
- Título: "Cadastros e metas" (CAIXA ALTA via CSS)
- Select: label "Ano fiscal"

### Grades (comum)
- Botões: "Editar grade" (T1) · "Editar preços" (T5) · "Editar plano" (T3) · "Editar metas" (T7) · "Salvar" · "Descartar" · "Histórico" · "Criar 2028 a partir de 2027"
- Caption de unidade: "Valores em R$" · T5: "Valores em R$ por pessoa e mês"
- Tooltip atalho: "Preencher até dezembro"
- RevisionTag: "Revisão 4 · Ana S. · 19/11/2026"

### T1
- Colunas: "Cargo", "Nível", "Preço/hora", "Preço/mês", "Custo médio/mês", "Margem implícita"; grade: "Média"
- Nota: "Preço/hora = preço/mês ÷ 160 h. Cargos abaixo de 35% de margem implícita aparecem em destaque."
- Tooltip Margem implícita: "(preço de referência − custo médio) ÷ preço de referência. Custo médio = custo mensal diluído dos prestadores ativos no cargo."

### T2/T3
- Colunas: "Prestador", "Cargo", "Nível", "BU", "Status", "Contrato no ano", "Custo mensal", "Custo/hora"
- Status: "Ativo" (ok), "Em contratação" (info), "Desligado" (neutral)
- Dialog "Novo prestador"/"Editar dados": labels "Nome", "E-mail" (placeholder "Opcional"), "Cargo", "Nível", "BU", "Status", "Início", "Fim" (placeholder "Opcional"); botões "Cadastrar prestador" / "Salvar"
- Validação: "Informe o nome do prestador." · "Escolha um cargo." · "A data de fim precisa ser depois do início." · "E-mail inválido."
- KPI captions: ver wireframe T3.
- Card: "Contrato" · linha calculada "13ª nota" (Tooltip "Igual ao contrato de dezembro") · "Ferramentas e benefícios"
- Combobox: placeholder "Buscar ferramenta ou benefício"

### T4
- Dialog: "Novo cargo"; labels "Cargo" (placeholder "Eng. de dados"), "Nível"; níveis "Júnior", "Pleno", "Sênior"; botão "Cadastrar cargo"

### T5
- Dialog: "Novo item"; labels "Nome" (placeholder "Google Workspace"), "Tipo" ("Ferramenta"/"Benefício"), "Fornecedor" (placeholder "Opcional"), "Observação" (placeholder "Opcional"); botão "Cadastrar item"
- Helper após criar: toast "Figma cadastrado. Preencha o preço mensal na grade." com ação "Editar preços"

### T6
- Sheet: "Novo cliente"; labels "Nome", "Razão social", "CNPJ" (placeholder "12.345.678/0001-90"), contatos: "Nome", "E-mail", "Telefone", "Papel" (placeholder "Compras, financeiro…"); "Adicionar contato"; botão "Cadastrar cliente"

### T7
- Labels: "Meta de margem (%)" helper "Sobre o valor sem imposto", "Meta de receita no ano", "Distribuir valor anual igualmente" (abre input "Valor anual" + botão "Distribuir")
- Limites: indicadores "Margem real vs. orçada", "Ocupação do time", "Receita vs. meta anual", "Recebimentos em atraso"; colunas "No alvo", "Atenção", "Crítico"; Crítico mostra texto derivado "abaixo de 30%"/"acima de R$ 200.000"
- Dialog BU: "Nova BU"; labels "Nome", "Identificador" (helper "Usado em links. Não pode ser alterado depois."), "Diretor responsável" (placeholder "Opcional"); botão "Cadastrar BU"

### D1
- Título "Criar 2028 a partir de 2027"
- Corpo T3: "Ao confirmar, o sistema cria o plano de 2028 de Ana Souza com o mesmo contrato e os mesmos itens mês a mês de 2027. 2027 não muda."
- Corpo T1: "Ao confirmar, o sistema cria a tabela de 2028 para 9 cargos, copiando 2027 mês a mês com o reajuste informado. 2027 não muda."
- Corpo T5: "Ao confirmar, o sistema cria os preços de 2028 para 14 itens ativos, com o reajuste informado. 2027 não muda."
- Corpo T7: "Ao confirmar, o sistema cria as metas de 2028 de BU Heineken iguais às de 2027. 2027 não muda."
- Campo: "Reajuste (%)" placeholder "0" helper "Aplicado a cada mês e arredondado ao centavo."
- Erro já existe: "2028 já existe. Abra 2028 para alterar os valores."
- Botão: "Criar 2028"

### D2
- Título "Histórico de revisões · Contrato de Ana Souza · 2027"
- Linha: "Revisão 3 · Ana S. · 19/11/2026 10:14 · Tela · 2 células alteradas"
- Vazio: "Apenas a revisão inicial."

---

## Protótipo

N/A — sem Figma. Referência visual: tela 13 do `screens.pdf` (aplicada em T0 e T1 · Resumo do mês). Demais telas especificadas em texto; validação visual no QA de design (fase 7).

---

## Notas de design

1. **"Resumo do mês" + "Grade anual" na Tabela de referência:** preserva a tela 13 (margem implícita legível, uma por linha) e acomoda a grade anual sem 12 badges por linha.
2. **KpiCards no topo do prestador, não painel lateral 2:1:** o painel lateral roubaria ~300px da grade de 12 meses.
3. **Coluna "Média" (não "Ano") na tabela de referência:** preço é mensal; soma anual de preço não tem leitura de negócio.
4. **Sem "R$" por célula:** unidade no título/caption da grade para caber 12 colunas de 96px.
5. **Termo "Prestador":** decisão de produto (01/12/2026, todos PJ). `content-guidelines.md` define "Pessoa" como termo de produto e não lista "Prestador" → **divergência a registrar** via `/cortex:design-update` (glossário: "Prestador = pessoa contratada como PJ; usar em Cadastros; 'Pessoa' segue em alocação e propostas").
6. **Aba "Itens de custo"** substitui "Ferramentas" do protótipo (inclui benefícios); "Tabela de referência" substitui "Tabela de preço" (nomenclatura: "preço de referência").
7. **Componentes novos** (MonthlyGrid, ItemMonthMatrix, GridActionBar, RevisionTag) a registrar em `custom-components.md` via `/cortex:design-update`.
8. **Prévia de custo no client (T3):** o cálculo deve usar a mesma função de domínio (`providerYearCost`). Se a fronteira de lint impedir `components → domain`, a prévia vem de uma Server Action de leitura; nunca reimplementar a fórmula no componente.

---

## Regras de conformidade (revisão de 01/12/2026)

> Resultado do `design-compliance-checker` sobre esta spec. **Estas regras prevalecem** sobre o texto das seções acima em caso de conflito. Bloqueantes B1–B3 e ajustes A1–A25 resolvidos aqui.

### Bloqueantes
- **B1 · Um CTA laranja por tela.**
  - Em **modo edição**, o cabeçalho da aba esconde as ações de edição, cópia e criação, e "Salvar" (GridActionBar) passa a ser o único `default`.
  - Em T7, "Nova BU" é `outline`.
  - Em **empty state**, o CTA do vazio é o único `default`, e o `default` do cabeçalho não é renderizado enquanto não há dados.
- **B2 · Salvar grade financeira pede confirmação com impacto.**
  - Em T1 (tabela de referência) e T3 (contrato e itens do prestador), "Salvar" abre um `AlertDialog`.
  - Exemplo T1: "Ao confirmar, a tabela de referência de 2027 passa a valer com 5 células alteradas em 3 cargos. Propostas já enviadas mantêm os valores congelados." Botão: "Salvar revisão 5".
  - Exemplo T3: "Ao confirmar, o custo mensal de Ana Souza em 2027 passa de R$ 11.600,00 para R$ 12.103,75. Propostas em rascunho que usam Ana Souza serão recalculadas quando existirem; propostas enviadas não mudam." Botão: "Salvar revisão 4".
  - Em T5 (preço de item) e T7 (metas), salva direto com toast, porque são ações não críticas pela lista de feedback-states.
- **B3 · Salário nunca chega ao client.**
  - Contrato, 13ª nota, custos individuais, custo médio, margem implícita e o histórico do contrato são filtrados no servidor (`serializeProvider`), e não apenas escondidos na UI.
  - Para quem não tem `person.salary.view`, também ficam de fora:
    - o rodapé de custo somado em T2;
    - o histórico (D2) do contrato;
    - a cópia de ano do plano.

### Componentes e tokens
- **A1:** a matriz itens × meses é a MonthlyGrid com a variante de célula `checkbox`, não um componente próprio.
- **A2:** "RevisionTag" é texto `text-caption` em `--subtle-foreground`, sem Badge (ver "Componentes novos").
- **A3:**
  - Alert do prestador desligado = `info`.
  - Atalho de célula = Button `icon-sm` (24×24), a registrar.
  - Sub-abas de T1 e T5 = Tabs secundária (underline neutro), a registrar.
- **A4 · Estados da MonthlyGrid:**
  - Default.
  - Hover: linha em `--muted`.
  - Focus: anel `--ring`.
  - Disabled: célula `--muted`, texto `--muted-foreground`, motivo no Tooltip e em texto oculto.
  - Loading: Skeleton de 6 linhas com a mesma grade de colunas.
  - Empty: ver estados por tela.
- **A4 · Estados da GridActionBar:** Salvar fica desabilitado quando há inválidos, quando está offline ou quando nada foi alterado; Spinner + "Salvando…" enquanto salva.
- **A5 · Rótulos de StatusBadge:**
  - Prestador: "Ativo" (ok), "Em contratação" (info), "Desligado" (neutral).
  - Cargo, item, cliente e BU: "Ativo" (ok), "Arquivado" (neutral).
- **A6 · Marcador de mudança vs. mês anterior:**
  - Usa `--muted-foreground` (barra de 2px à esquerda), não `--primary-soft`.
  - Legenda **visível** abaixo da grade: "▌ valor diferente do mês anterior".
- **A7:** célula alterada na edição leva o texto oculto "alterado nesta edição", além da cor.
- **A8:** o fade de overflow da ScrollArea é um gradiente de `transparent` para `--card`, com 24px de largura, na borda que tem conteúdo escondido.

### UX e números
- **A9:** contexto de BU no PageHeader, conforme o wireframe T0. A exceção das abas globais está registrada.
- **A10 · Limite de 35% da margem implícita:**
  - É um **parâmetro global** da tabela de referência. A fonte é features/cadastros-base.md ("destaque abaixo de 35%"); não vem de meta de BU, porque a tabela é global.
  - A nota mostra o valor vindo do servidor: "abaixo de 35,0%".
  - O MarginBadge usa warn quando o valor está entre o limite e 5 pp abaixo dele, e crit abaixo disso.
- **A11 · Tooltip da margem implícita:** "Margem implícita = (preço de referência − custo médio) ÷ preço de referência. Preço de referência sem imposto. Custo médio = custo mensal diluído dos prestadores ativos no cargo e nível."
- **A12 · Rótulos com base explícita:**
  - Coluna "Custo mensal" → "Custo mensal (diluído)", com Tooltip da fórmula.
  - Coluna "Ano" → "Total 2027".
  - Meta de receita: base = **valor sem imposto** (decisão de produto 01/12/2026). Rótulos: "Meta de receita no ano (valor sem imposto)" e linha da grade "Receita (meta, sem imposto)". Mesma base da meta de margem.
- **A13 · Largura:**
  - Conteúdo útil: 1280 − 250 (sidebar) − 80 (padding da página) − 48 (padding do card) ≈ 900px; em 1440px, ≈ 1.060px.
  - Células de **88px**: 200 + 12 × 88 + 120 = 1.376px, ou seja, sempre há overflow.
  - Fade, scrollbar visível e as colunas fixas (1ª e total) valem **em qualquer largura** em que houver overflow.
- **A14 · Offline e descarte:**
  - Offline: "Salvar" fica desabilitado, com Tooltip "Sem conexão. Alterações não serão salvas até reconectar."
  - "Descartar alterações" abre o mesmo AlertDialog da saída da tela.
- **A15 · Loading:**
  - `loading.tsx` do segmento cobre só o cabeçalho e as abas.
  - KPIs, grade e matriz ficam em `Suspense` separados, cada um com Skeleton próprio.
- **A16 · Erros na grade:**
  - Cada célula inválida tem mensagem própria, ligada por `aria-describedby` (ex.: "Contrato · mar/27: informe um valor maior ou igual a zero.").
  - A GridActionBar lista os erros como links que levam o foco à célula.
- **A17 · Bloqueios de arquivamento:**
  - O item "Arquivar" do DropdownMenu fica **desabilitado**, com o motivo no Tooltip e em texto oculto (ex.: "3 prestadores ativos usam este cargo").
  - Não se usa AlertDialog para bloqueio.
- **A18 · Microcopy que faltava:**
  - Arquivar cargo: "Arquivar Eng. de dados · Pleno? Ele deixa de aparecer em novos cadastros. Prestadores e preços já registrados continuam." Botão: "Arquivar cargo".
  - Arquivar cliente: "Arquivar Heineken Brasil? Ele deixa de aparecer em novas propostas. O histórico continua." Botão: "Arquivar cliente".
  - D2 com uma revisão só: título "Sem alterações desde a criação", frase "Esta grade tem apenas a revisão inicial (Ana S., 19/11/2026).", CTA "Fechar histórico".

### Microcopy
- **A19 · Rótulos de ação com objeto:**
  - "Descartar" → "Descartar alterações"
  - "Remover" → "Remover contato"
  - "Distribuir" → "Distribuir valor"
  - "Histórico" → "Ver histórico"
- **A20 · Origem da revisão:** D2 usa os badges do AuditLogTable, "Tela" (neutral) e "Agente · Claude" (info). O metadado de revisão cita a origem quando ela é um agente.
- **A21 · Caixa de texto:**
  - Strings de título em caixa de sentença na fonte.
  - Helper de T7 unificado como "Sobre o valor sem imposto".

### Acessibilidade
- **A22 · Teclado na grade:**
  - Tab entra na grade e para **uma vez**, na célula ativa (roving tabindex). Setas movem entre células; Home e End vão ao início e ao fim da linha.
  - Enter começa a editar a célula ativa (em modo edição) e confirma o valor. Esc cancela o valor digitado na célula e volta ao valor anterior.
  - Ctrl+Shift+→ executa "Preencher até dezembro" (`aria-keyshortcuts="Control+Shift+ArrowRight"`). O botão do atalho fica com `tabIndex=-1`.
  - Antes da grade há um link "Ir para ações da grade", visível no foco.
- **A23 · Foco não encoberto:**
  - `scroll-padding-left` = largura da 1ª coluna fixa; `scroll-padding-right` = largura da coluna de total; `scroll-padding-bottom` = altura da GridActionBar.
  - As células têm 4px de espaço interno para o anel de foco não ser cortado pelo overflow.
- **A24 · ARIA:**
  - `aria-sort` nas colunas ordenáveis de T2.
  - Matriz em leitura: texto oculto "vinculado" ou "não vinculado" em cada célula.
  - Checkbox "todo o ano" com `aria-checked="mixed"` quando parcial.
  - Inputs de limites com `aria-label` (ex.: "Margem real vs. orçada, limite No alvo, em %").
  - Toasts de erro e de conflito em `aria-live="assertive"`.
  - Meses desabilitados do prestador desligado com o motivo em texto oculto ("após o desligamento em 31/08/2027").

### Motion
- **A25 · Movimento reduzido:**
  - Com `prefers-reduced-motion`, o fade da GridActionBar é desligado.
  - Os KPIs da prévia trocam de valor sem animação de número.

### Exceções a registrar via `/cortex:design-update` (sessão separada)
1. Registrar os componentes **MonthlyGrid** (variantes `number` e `checkbox`) e **GridActionBar**.
2. Registrar o Button `icon-sm`, a variante de Tabs secundária e os rótulos de StatusBadge (A5).
3. Registrar o uso de `--muted-foreground` como marcador de mudança na grade.
4. No glossário, registrar "Prestador" (pessoa contratada como PJ, usada em Cadastros) e o par "valores de contrato" × "salários individuais" nas mensagens de permissão.
5. Registrar a exceção "célula numérica sem R$", com a legenda "Valores em R$" sempre visível junto da grade.
6. Registrar a exceção do PageHeader sem BU nas abas globais.
