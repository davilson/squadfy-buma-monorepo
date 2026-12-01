# Design System · BU Manager

**Status:** active
**Gerado em:** 2026-11-30
**Responsável:** [PENDENTE]

---

## DS adotado

**Nome:** shadcn/ui + tokens BU Manager
**Tipo:** [ ] Proprietário  [x] Open source (shadcn/ui, Radix UI, Tailwind CSS)  [x] Tokens criados neste projeto
**Versão:** versão estável atual do shadcn/ui CLI no início do projeto (registrar no `components.json`)
**Repositório/Link:** https://ui.shadcn.com

Tokens implementados como **CSS variables** no `globals.css` (convenção do shadcn), consumidas pelo Tailwind. Tema escuro é o padrão; tema claro em `:root[data-theme="light"]` / classe `.light` (via `next-themes`).

> ⚠️ **Valores aproximados**, extraídos visualmente do `screens.pdf`. Validar contraste (ver [accessibility.md](accessibility.md)) ao implementar e registrar os valores finais via `/cortex:design-update`.
>
> **Tema claro (1.5.0):** valores validados por cálculo de contraste WCAG; **ainda não implementado no código** (sem `next-themes` nem bloco `.light` no `globals.css`). Ao implementar, usar exatamente estes valores.

---

## Tokens base · Cores

### Neutros e superfícies

| Token (CSS var) | Escuro | Claro | Uso |
|---|---|---|---|
| `--background` | `#0A0A0A` | `#FAFAFA` | Fundo da página e da sidebar |
| `--card` | `#141414` | `#FFFFFF` | Cards, painéis |
| `--muted` | `#1C1C1C` | `#F4F4F5` | Inputs, células livres, sub-cards (ex.: blocos da projeção) |
| `--border` | `#2A2A2A` | `#E4E4E7` | Bordas de card, divisórias de tabela |
| `--input` | `#2E2E2E` (≈ 1,5:1 — dívida, ver CHANGELOG 1.5.0) | `#8A8A93` (≈ 3,4:1 sobre `--card`; 3,1:1 sobre `--muted`) | Borda de input |
| `--foreground` | `#FAFAFA` | `#0A0A0A` | Texto principal, números |
| `--muted-foreground` | `#A1A1AA` | `#52525B` | Texto secundário, labels de coluna, legendas |
| `--subtle-foreground` | `#8A8A93` | `#63636B` (≈ 5,4:1 sobre `--muted`; `#71717A` daria 4,4:1 e reprova) | Texto terciário (timestamps). **Nunca abaixo de 4.5:1** |
| `--ring` | `#F97316` | `#C2410C` (≈ 5,0:1 sobre `--background`) | Foco |

### Marca e ação

| Token | Escuro | Claro | Uso |
|---|---|---|---|
| `--primary` | `#F97316` | `#C2410C` (com branco ≈ 5,2:1; `#EA580C` com branco daria 3,6:1 e reprova) | CTA principal ("Nova proposta", "Enviar para aprovação"), barras de progresso, aba ativa, item ativo da nav (bolinha) |
| `--primary-foreground` | `#0A0A0A` (≈ 7,1:1; branco ≈ 2,8:1 reprova) | `#FFFFFF` (sobre `--primary` ≈ 5,2:1; sobre `--approve` ≈ 5,0:1) | Texto sobre laranja e sobre verde (`approve`) |
| `--primary-soft` | `#FDBA8C` | `#EA580C` (≈ 3,6:1 sobre `--card`, mínimo 3:1 para série de gráfico) | Série secundária (ex.: "Contratado a faturar") |
| `--approve` | `#16A34A` | `#15803D` | **Só** "Aprovar proposta", "Confirmar proposta ganha", "Confirmar" (ação crítica). Texto `--primary-foreground` (escuro: `#0A0A0A`, ≈ 6,0:1, branco ≈ 3,3:1 reprova; claro: `#FFFFFF`, ≈ 5,0:1) |
| `--destructive` | `#DC2626` | `#B91C1C` | Borda e fundo de ações destrutivas e de célula inválida. **Não usar como cor de texto** no escuro (≈ 4,1:1): texto de erro e do `destructive-outline` = `--status-crit-foreground` |

### Status (semáforo e badges)

Badge = fundo escurecido + borda + texto claro da mesma família.

| Token | Fundo (escuro) | Texto (escuro) `-foreground` | Borda (escuro) `-border` | Uso |
|---|---|---|---|---|
| `--status-ok` | `#052E16` | `#4ADE80` | `#166534` | "No alvo", "Disponível", "Recebida", margem ≥ meta |
| `--status-warn` | `#422006` | `#FACC15` | `#A16207` | "Atenção", margem pouco abaixo da meta, "A faturar", 1–30 dias |
| `--status-crit` | `#450A0A` | `#F87171` | `#7F1D1D` | "Crítico", "Em atraso", conflito, sobrealocação, 31+ dias |
| `--status-info` | `#172554` | `#93C5FD` | `#1E3A8A` | "Em andamento", "Em aprovação", "Contratar", callouts informativos |
| `--status-neutral` | `#262626` | `#D4D4D8` | `#404040` | "Rascunho", "Prevista", "Aguardando início", modelo de contrato |

**Tema claro (1.5.0):** fundo claro + texto escuro + borda média da mesma família.

| Token | Fundo (claro) | Texto (claro) `-foreground` | Borda (claro) `-border` | Contraste do texto |
|---|---|---|---|---|
| `--status-ok` | `#DCFCE7` | `#166534` | `#86EFAC` | ≈ 6,5:1 |
| `--status-warn` | `#FEF9C3` | `#854D0E` | `#FDE047` | ≈ 6,4:1 |
| `--status-crit` | `#FEE2E2` | `#991B1B` | `#FCA5A5` | ≈ 6,8:1 (≈ 8,0:1 sobre `--background`, para erro de campo) |
| `--status-info` | `#DBEAFE` | `#1E40AF` | `#93C5FD` | ≈ 7,2:1 |
| `--status-neutral` | `#F4F4F5` | `#3F3F46` | `#D4D4D8` | ≈ 9,5:1 |

Badges e callouts (faixa de alerta acima do conteúdo) usam fundo + texto + borda `--status-*-border` da mesma família. A borda é decorativa (o texto carrega o significado).

### Marcador de mudança em grade (1.3.0)

`--muted-foreground` como barra de 2px à esquerda da célula de MonthlyGrid em leitura, indicando "valor diferente do mês anterior". **Não é status.** Legenda visível obrigatória ("▌ valor diferente do mês anterior", glifo `aria-hidden`) e texto oculto na célula. Não usar `--primary-soft` (compete com CTA e aba ativa).

### Gráficos e séries

| Token | Escuro | Claro (1.5.0, ≥ 3:1 sobre `--card`) | Uso |
|---|---|---|---|
| `--chart-1` | `#F97316` | `#C2410C` (≈ 5,2:1) | Realizado / faturado / confirmado |
| `--chart-2` | `#FDBA8C` | `#EA580C` (≈ 3,6:1) | Contratado a faturar |
| `--chart-3` | `#C026D3` | `#C026D3` (≈ 4,7:1) | Pipeline ponderado / em negociação |
| `--chart-4` | `#2563EB` | `#2563EB` (≈ 5,2:1) | Em aprovação |
| `--chart-5` | `#1E40AF` | `#1E40AF` (≈ 8,7:1) | Enviada |
| `--chart-muted` | `#525252` | `#8A8A93` (≈ 3,4:1) | Orçado, rascunho, perdida, "falta para a meta" |
| `--chart-partial` | `#9A3412` | `#9A3412` | Período parcial (mês corrente) |
| `--alloc-other-bu` | `#4A2A14` | `#FED7AA` (preenchimento; legenda obrigatória) | Alocação em outra BU / parcial (mapa de capacidade). Precisa de legenda (ver ux-audit) |

---

## Tipografia

| Família | Uso |
|---|---|
| **JetBrains Mono** (700) | Títulos de tela em CAIXA ALTA; números de KPI e de destaque; tokens técnicos (nome de ferramenta MCP, URL) |
| **Inter** (400/500/600/700) | Todo o resto: corpo, tabelas, labels, botões, navegação |

Carregar via `next/font` (self-hosted). Números em tabelas: `font-variant-numeric: tabular-nums`.

| Token | Família | Tamanho / altura | Peso | Uso |
|---|---|---|---|---|
| `text-page-title` | JetBrains Mono | 32/40, `tracking-wide`, UPPERCASE | 700 | "SAÚDE DA BU", "PROPOSTAS" |
| `text-kpi` | JetBrains Mono | 32/40 | 700 | Valor principal de KPI ("R$ 6,2 mi", "82%") |
| `text-kpi-lg` | JetBrains Mono | 44/52 | 700 | Destaque único (projeção, margem do resumo) |
| `text-section` | Inter | 18/28 | 600 | Título de card/seção |
| `text-body` | Inter | 14/20 | 400 | Corpo, células de tabela |
| `text-body-strong` | Inter | 14/20 | 600 | Nome de projeto/pessoa em tabela |
| `text-label` | Inter | 13/18 | 500 | Labels de formulário, cabeçalhos de coluna |
| `text-caption` | Inter | 12/16 | 400 | Subtítulos, notas, timestamps, breadcrumb |
| `text-overline` | Inter | 11/16, UPPERCASE, `tracking-wider` | 500 | "UNIDADE DE NEGÓCIO" |
| `text-badge` | Inter | 11/16 | 600 | Badges |

---

## Espaçamento

**Base:** 4px · **Escala (Tailwind):** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64

| Contexto | Valor |
|---|---|
| Padding de card | 24px |
| Gap entre cards | 16–24px |
| Altura de linha de tabela | 48–56px |
| Padding de página | 40px (horizontal) / 32px (topo) |
| Largura da sidebar | 250px |
| Altura de input e botão | 40px (md), 32px (sm) |

## Border radius

| Token | Valor | Uso |
|---|---|---|
| `--radius-sm` | 6px | Badges retangulares, células do mapa de alocação |
| `--radius` (md) | 8px | Botões, inputs, selects, sub-cards |
| `--radius-lg` | 12px | Cards, painéis, modais |
| `--radius-full` | 9999px | Badges pill, avatar, bolinha de nav |

## Elevação

Tema escuro **sem sombras**: separação por cor de superfície e borda de 1px. Modais/popovers: `--card` + borda + sombra sutil apenas no tema claro.

## Layout

- Desktop-first; mínimo suportado **1280px**. Abaixo disso: tabelas com scroll horizontal controlado (ver ux-audit).
- Grade de KPIs: 4 colunas; painéis: 2 colunas (1:1) ou 2:1 (conteúdo + resumo lateral).
- Sidebar fixa com seletor de BU no topo e usuário no rodapé.

---

## Figma

Não existe. Ver [figma-references.md](figma-references.md).
