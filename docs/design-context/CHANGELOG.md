# Design Context · Changelog

> Registro de todas as alterações intencionais no design context.
> Alterações fora deste registro não são autorizadas.
> Para alterar: `/cortex:design-update`

---

## [1.5.0] — 2026-12-01

**Tipo:** Atualização
**Arquivos alterados:** `design-system.md`, `index.md`, `feedback-states.md`, `content-guidelines.md`, `components.md`, `custom-components.md`
**Responsável:** Davilson de Castro (Tech Lead, responsável pelo design)
**Justificativa:** fecha os follow-ups do epic-002-cadastros-base (PR #2) e valida o tema claro. Os valores claros documentados antes reprovavam em contraste.

**O que mudou:**
- **Tema claro validado por contraste (não implementado no código):**
  - `--primary`/`--ring` `#EA580C` → `#C2410C`: branco sobre `#EA580C` daria 3,6:1 e reprova; sobre `#C2410C` dá 5,2:1. `--primary-foreground` `#FFFFFF` confirmado, também sobre `--approve` (5,0:1).
  - `--subtle-foreground` `#71717A` → `#63636B` (4,4:1 → 5,4:1 sobre `--muted`).
  - `--input` `#D4D4D8` → `#8A8A93` (1,5:1 → 3,4:1, mínimo 3:1 para borda de campo).
  - `--primary-soft` `#FED7AA` → `#EA580C`.
  - Status claros definidos: fundo `-100`, texto `-800` e borda `-300`, todos ≥ 6,3:1.
  - Gráficos com coluna clara, todos ≥ 3:1.
- **Validação de formulário:** `onTouched`. A primeira validação acontece ao sair do campo; depois de um erro, o campo revalida a cada digitação.
- **Debounce de 300ms:** só para resumo em região `aria-live`.
- **Microcopy:** padrões de campo obrigatório, legenda "quem edita" para leitura sem edição, toast de sucesso, texto de ajuda e callout de ano criado por cópia.
- **Exceções:**
  - Date Picker marcado como não instalado, com `<input type="date">` nativo até a instalação.
  - MonthlyGrid usa overflow nativo no lugar do ScrollArea e colunas de mês com mínimo de 128px.
  - Limitação do voltar/avançar do navegador registrada na GridActionBar.

**Dívidas registradas:**
- **Tema escuro:** `--input` `#2E2E2E` sobre `--background` fica em ≈ 1,5:1 e reprova o mínimo de 3:1 para borda de campo. Propor novo valor em próxima atualização.
- **MonthlyGrid:** valor com 7 ou mais dígitos corta 1 dígito na célula ativa.

**Fora deste registro:** ficam no `design.md` do épico, via `/cortex:design`:
- Cargo como Combobox único "Cargo · Nível";
- histórico do plano mostrando só o contrato;
- toast "Grade salva." em T5.

**Impacto em features futuras:**
- Formulários novos usam `mode: 'onTouched'`.
- Ao implementar o tema claro, copiar os valores desta versão.
- Nenhuma tela nova deve usar o input de data nativo depois que o Date Picker for instalado.

## [1.4.0] — 2026-12-01

**Tipo:** Atualização
**Arquivos alterados:** `design-system.md`, `feedback-states.md`, `index.md`
**Responsável:** Davilson de Castro (Tech Lead, responsável pelo design)
**Justificativa:** encerra a divergência 4 do epic-001-fundacao-plataforma. O código já usava estes valores; a documentação estava ambígua ou reprovava contraste.

**O que mudou:**
- `--primary-foreground` fixado em `#0A0A0A` (≈ 7,1:1 sobre laranja; branco ≈ 2,8:1 reprova).
- Botão `approve` com texto `#0A0A0A` (≈ 6,0:1; branco ≈ 3,3:1 reprova).
- Tabela de status ganha a coluna de borda `--status-*-border` (inclui `--status-neutral-border` `#404040`).
- `--destructive` não é cor de texto no escuro (≈ 4,1:1). Texto de erro de campo e do `destructive-outline` = `--status-crit-foreground` (≈ 7,2:1). Corrigida a referência ambígua "texto `--status-crit`" (que é o fundo).
- Exceção: rota ou recurso sem permissão responde 404, sem mensagem de perfil; a mensagem de perfil vale para dado dentro de tela permitida.
- `index.md`: responsável pelo design definido.

**Impacto em features futuras:** usar `--status-crit-foreground` para qualquer texto de erro; nunca branco sobre laranja ou verde; checar permissão de rota no `layout.tsx` e responder 404.

## [1.3.0] — 2026-12-01

**Tipo:** Atualização
**Arquivo alterado:** `design-system.md`
**Responsável:** Davilson de Castro
**Justificativa:** padrão novo do epic-002-cadastros-base (grades mensais); a revisão de conformidade rejeitou `--primary-soft` para esse fim.

**O que mudou:** `--muted-foreground` passa a ter o uso "marcador de mudança em grade" (barra de 2px, valor diferente do mês anterior), com legenda visível e texto oculto obrigatórios. Não é status.

**Impacto em features futuras:** grades de meses (alocação, faturamento) que destacarem mudança mês a mês usam este marcador, não cor de status nem `--primary-soft`.

## [1.2.0] — 2026-12-01

**Tipo:** Atualização
**Arquivos alterados:** `content-guidelines.md`, `custom-components.md`
**Responsável:** Davilson de Castro
**Justificativa:** decisões de produto de 01/12/2026 (todos os prestadores são PJ) e restrições de largura das grades de 12 meses.

**O que mudou:**
- Nomenclatura: "Prestador" (pessoa contratada como PJ, em Cadastros; "Pessoa" segue em alocação e propostas) e "Valores de contrato" (em Cadastros) × "salários individuais" (demais telas).
- Exceção de número: célula de MonthlyGrid sem "R$", com legenda "Valores em R$" sempre visível e `aria-label` com a unidade.
- PageHeader: abas de catálogo global sem BU; telas de cadastro por ano fiscal sem data de referência.

**Impacto em features futuras:** textos de Cadastros usam "Prestador"; mensagens de permissão citam "valores de contrato" em Cadastros. A exceção de "R$" vale só dentro de MonthlyGrid.

## [1.1.0] — 2026-12-01

**Tipo:** Atualização
**Arquivos alterados:** `custom-components.md`, `components.md`
**Responsável:** Davilson de Castro
**Justificativa:** componentes e variantes criados no handoff do epic-002-cadastros-base (GATE-D aprovado em 01/12/2026).

**O que mudou:**
- Componentes novos: **MonthlyGrid** (variantes de célula `number` e `checkbox`) e **GridActionBar**.
- StatusBadge: rótulos Ativo (ok), Em contratação (info), Desligado (neutral), Arquivado (neutral).
- Button: tamanho `icon-sm` (24×24, só ícone, `aria-label` + Tooltip).
- Tabs: variante `secondary` (underline neutro) para sub-abas.

**Impacto em features futuras:** qualquer grade editável de meses usa MonthlyGrid + GridActionBar; sub-abas usam Tabs `secondary`.

## [Inicial] · 2026-11-30

**Tipo:** Criação inicial
**Responsável:** [PENDENTE: designer responsável]
**Motivo:** Geração inicial via `/docs-commands:build-design-docs`, a partir de `docs/assets/screens.pdf` (16 telas) e da entrevista de 30/11/2026.

**Decisões registradas:**
- DS: shadcn/ui + tokens do projeto (sem Figma)
- Temas: escuro (canônico) + claro (derivado, pendente de validação visual)
- Tipografia: JetBrains Mono (títulos e números) + Inter (corpo)
- WCAG 2.2 AA
- Ícones: Lucide, uso mínimo; sem ilustrações
- Motion: mínimo e funcional (≤ 200ms)

**Arquivos criados:** index.md, design-system.md, components.md, custom-components.md, ux-principles.md, content-guidelines.md, motion-principles.md, feedback-states.md, accessibility.md, figma-references.md, benchmarking.md, ux-audit.md, moodboard.md, handoff-rules.md, icon-guidelines.md
