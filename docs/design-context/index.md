# Design Context · BU Manager

**Gerado em:** 2026-11-30
**Responsável:** Davilson de Castro (Tech Lead, responsável pelo design desde 01/12/2026)
**Última atualização:** 2026-12-01 (v1.5.0)
**Atualizado via:** /cortex:design-update

> Fonte de verdade de design do projeto. Alterações requerem aprovação do designer responsável.
> **Origem:** 16 telas de protótipo em [`docs/assets/screens.pdf`](../assets/screens.pdf) + entrevista de 30/11/2026. **Não há Figma.** Os valores de cor foram extraídos visualmente do PDF e são **aproximados** até a validação no código.

---

## Arquivos

| Arquivo | Descrição |
|---------|-----------|
| [design-system.md](design-system.md) | shadcn/ui + tokens do projeto (cores escuro/claro, tipografia, espaçamento, raio) |
| [components.md](components.md) | Componentes do shadcn/ui aprovados e variantes |
| [custom-components.md](custom-components.md) | Componentes de domínio do BU Manager (KPI card, semáforo, mapa de alocação, cascata…) |
| [ux-principles.md](ux-principles.md) | Princípios de UX e anti-padrões |
| [content-guidelines.md](content-guidelines.md) | Tom de voz, nomenclatura, formatação de números, microcopy |
| [motion-principles.md](motion-principles.md) | Motion mínimo e funcional |
| [feedback-states.md](feedback-states.md) | Loading, erro, vazio, sucesso, alertas, confirmação |
| [accessibility.md](accessibility.md) | WCAG 2.2 AA e pontos de atenção das telas |
| [figma-references.md](figma-references.md) | Sem Figma; mapa das telas do PDF |
| [benchmarking.md](benchmarking.md) | PSAs e referências visuais |
| [ux-audit.md](ux-audit.md) | Avaliação heurística do protótipo |
| [moodboard.md](moodboard.md) | Direção visual |
| [handoff-rules.md](handoff-rules.md) | Protocolo Designer ↔ Dev |
| [icon-guidelines.md](icon-guidelines.md) | Lucide, uso mínimo |
| [CHANGELOG.md](CHANGELOG.md) | Histórico de alterações |

---

## Quick Reference

**DS adotado:** shadcn/ui (Radix + Tailwind) com tokens do BU Manager em CSS variables
**Figma principal:** não existe; referência visual = `docs/assets/screens.pdf`
**Temas:** escuro (canônico) + claro (derivado; tokens validados por contraste em 1.5.0, implementação pendente)
**Tipografia:** JetBrains Mono (títulos de tela em CAIXA ALTA, números de destaque) + Inter (corpo, tabelas, labels); números sempre `tabular-nums`

**Princípios de UX (resumo):**
- **Número sempre com contexto**: base, período, meta e drill-down até a origem
- **Densidade para quem decide**: desktop-first, muita informação, poucos cliques
- **Prevenção antes de correção**: mostrar o impacto antes de ações irreversíveis
- **Cor nunca sozinha**: todo status tem rótulo em texto

**Sistema de ícones:** Lucide, outline, 16px inline / 20px botões, uso mínimo; navegação só com texto. Ver [icon-guidelines.md](icon-guidelines.md)
**Ilustrações:** não usa
**Motion:** mínimo e funcional, ≤ 200ms, sem animar números. Ver [motion-principles.md](motion-principles.md)
**Acessibilidade:** WCAG 2.2 AA. Ver [accessibility.md](accessibility.md)
**Feedback states:** Skeleton para dados, Spinner em botão, toast Sonner (bottom-right), callout inline para alertas de negócio. Ver [feedback-states.md](feedback-states.md)

**Ativos protegidos globalmente (não alterar sem `/cortex:design-update`):**

| Ativo | Especificação resumida |
|-------|----------------------|
| Ícones | Lucide outline, `currentColor`, nunca como único indicador de status |
| Ilustrações | Não usa; vazios = texto + CTA |
| Motion | 100–200ms, ease-out; `prefers-reduced-motion` respeitado; números não animam |
| Paleta | `--primary` laranja (#F97316 aprox.) com texto `#0A0A0A`; neutros quase pretos; status ok/warn/crit/info/neutral com fundo escurecido + texto claro + borda `-border` |
| Botões | primary (laranja), approve (verde, só aprovar/confirmar ganho), outline, ghost, destructive-outline (reprovar/revogar) |
| Tipografia | Mono CAIXA ALTA só em títulos de tela e números de destaque; nunca em texto corrido |

---

## Governança

- Alterações neste diretório: apenas via `/cortex:design-update`
- Desvios detectados durante o desenvolvimento geram aviso do `design-compliance-checker`
- O projeto respeita este contexto, não o inverso
