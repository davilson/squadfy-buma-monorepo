# Guidelines de ícones · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

---

## Biblioteca

**Nome:** Lucide (`lucide-react`)
**Versão:** fixada no `package.json` no início do projeto
**Link:** https://lucide.dev
**Figma Library:** N/A

---

## Filosofia: uso mínimo

A interface é **tipográfica**. O protótipo praticamente não usa ícones, e isso é intencional. Ícone só entra quando acelera o reconhecimento de uma ação recorrente ou reforça um alerta. **A navegação lateral continua só com texto** e bolinha de estado.

**Onde usar:**
- Ações de linha em tabelas (mais ações `MoreHorizontal`, editar `Pencil`, abrir `ArrowUpRight`)
- Prefixo de callouts (`AlertTriangle` warn/crit, `Info` info, `CheckCircle2` ok), sempre com título em texto
- Controles: select (`ChevronDown`), fechar (`X`), copiar (`Copy`), busca (`Search`), upload/download (`Upload`, `Download`)
- Login: ícone do Google no botão

**Onde não usar:** itens da navegação, cards de KPI, títulos de seção, badges de status.

---

## Regras

| Contexto | Tamanho | Stroke |
|---|---|---|
| Inline com texto 12–14px | 16px | 2 |
| Botões | 16–20px | 2 |
| Standalone (ação de linha) | 20px, alvo de clique ≥ 24px | 2 |

- Estilo **outline** apenas; não misturar com filled.
- Cor `currentColor`, herdando do texto; nunca hardcoded.
- Decorativo: `aria-hidden="true"`. Botão só com ícone: `aria-label` + Tooltip.
- Ícone nunca é o único indicador de status nem de ação crítica (aprovar, ganhar, revogar sempre com texto).

---

## Ícones customizados do projeto

| Ícone | Uso | Fonte |
|---|---|---|
| Logo Squadfy (símbolo + palavra) | Sidebar, login | [PENDENTE: SVG oficial da marca] |
| Google "G" | Botão de login | SVG oficial do Google (guidelines de marca) |

---

## Anti-padrões

- Ícones na navegação lateral
- Ícone sem texto em ações críticas
- Ícones de outras bibliotecas sem `/cortex:design-update`
