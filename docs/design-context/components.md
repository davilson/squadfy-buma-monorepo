# Catálogo de componentes · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

> Componentes aprovados para uso. Base: **shadcn/ui** (código copiado para `src/components/ui`). Componentes de domínio estão em [custom-components.md](custom-components.md).
> Usar componente fora desta lista requer `/cortex:design-update`.

---

## Componentes base (shadcn/ui)

| Componente | Status | Variantes / uso no BU Manager |
|---|---|---|
| Button | ativo | `default` (laranja, 1 por tela, CTA principal) · `approve` (verde, **custom**: aprovar e confirmar ganho) · `outline` (secundário: Exportar, Comparar versões) · `ghost` (ações de linha: Detalhes, Desfazer) · `destructive-outline` (Reprovar, Revogar) · `link` (Ver projetos, Abrir funil) · tamanhos `sm`/`md` · `icon-sm` (24×24, só ícone, sempre com `aria-label` e Tooltip; ex.: "Preencher até dezembro" na MonthlyGrid) |
| Input | ativo | default, disabled, error; numéricos com sufixo/prefixo (R$, %, meses) e alinhamento à direita |
| Select | ativo | Filtros (modelo de contrato, margem), seletor de BU |
| Combobox (Command + Popover) | ativo | Buscar pessoa/cliente/cargo |
| Date Picker (Calendar + Popover) | ativo · **não instalado** | Datas `dd/mm/aaaa`, competência `mês/aaaa`. Até ser instalado (1.5.0): `<input type="date">` nativo com os tokens de Input; ao instalar, substituir (primeiro uso: datas de início/fim do prestador) |
| Textarea | ativo | Comentário de aprovação, motivo de renovação/perda |
| Tabs | ativo | `default`: underline laranja na aba ativa (Mês/Trimestre/Ano, Kanban/Lista, cenários, abas do projeto, cadastros) · `secondary`: underline neutro (`--muted-foreground`) para sub-abas dentro de uma aba (ex.: Resumo do mês / Grade anual); o laranja fica só no nível principal |
| Table + TanStack Table | ativo | Tabelas densas, ordenação, colunas numéricas à direita, cabeçalho fixo |
| Card | ativo | Container padrão (`--card`, borda, radius-lg, padding 24) |
| Badge | ativo | Variantes por status: `ok`, `warn`, `crit`, `info`, `neutral` (**custom**, ver tokens) |
| Alert | ativo | Callouts `ok`, `warn`, `crit`, `info` (faixa com título + descrição + saída) |
| Dialog | ativo | Confirmações e formulários curtos |
| AlertDialog | ativo | Confirmação de ação irreversível |
| Sheet | ativo | Edição lateral (pessoa, alocação, parcela) |
| Sonner (toast) | ativo | Sucesso/erro transitórios |
| Tooltip | ativo | Explicar fórmula ou base de número (nunca conteúdo essencial) |
| Skeleton | ativo | Loading de dados |
| Progress | ativo | Barras finas de progresso (meta, faturado %) |
| Separator | ativo | Divisórias |
| Avatar | ativo | Iniciais em círculo com borda (sem foto) |
| Breadcrumb | ativo | Navegação de detalhe (Propostas / Data Lake fase 2 / Comparar cenários) |
| Sidebar | ativo | Navegação principal com seletor de BU e usuário |
| Form (react-hook-form + Zod) | ativo | Todos os formulários |
| Checkbox / Switch | ativo | Opções ("Gerar todas as parcelas como previstas") |
| Dropdown Menu | ativo | Ações extras por linha |
| Charts (shadcn charts / Recharts) | ativo | Barras, barras horizontais, empilhadas; ver custom-components |
| ScrollArea | ativo | Scroll interno estilizado (substitui as scrollbars nativas vistas no protótipo). **Exceção (1.5.0):** MonthlyGrid usa overflow nativo com scrollbar estilizada (`.registry-scroll`), porque precisa de ref direta no contêiner para o fade e as colunas fixas |

---

## Componentes customizados do projeto

Ver [custom-components.md](custom-components.md): KpiCard, StatusBadge, MarginBadge, PageHeader, BuSelector, AllocationHeatmap, PricingWaterfall, ScenarioCard, InstallmentSchedule, ProposalStatusStepper, KanbanColumn/ProposalCard, FunnelBars, AgingBuckets, PendingActionCard, ImportStepper, AuditLogTable, PermissionMatrix.

---

## Regras de uso

- Nunca criar componente novo sem verificar se existe equivalente no shadcn/ui ou em custom-components.
- **Um** botão `default` (laranja) por tela; `approve` (verde) só para confirmar decisões financeiras.
- Customizações de componentes do shadcn (variantes novas) documentadas aqui.
- Componentes deprecated marcados `[deprecated]` com alternativa.
