# Motion Principles · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

---

## Filosofia

**Motion mínimo e funcional.** Animação só para explicar uma mudança de estado (algo abriu, entrou, foi salvo). Números e gráficos **não** animam: quem lê margem e recebíveis precisa do valor estável e imediato.

---

## Durações padrão

| Tipo | Duração | Uso |
|---|---|---|
| Micro-interação | 100ms | Hover, focus, pressionar botão |
| Transição de estado | 150–200ms | Dropdown, tooltip, tabs, toast, sheet, dialog |
| Página | 0ms | Navegação sem transição; skeleton no lugar |

**Máximo absoluto:** 200ms (exceto o skeleton shimmer, contínuo e sutil).

## Easing

| Tipo | Curva | Uso |
|---|---|---|
| Entrada | `ease-out` (cubic-bezier(0.16, 1, 0.3, 1)) | Sheet, dialog, toast entrando |
| Saída | `ease-in` | Elementos saindo |
| Estado | `ease-in-out` | Troca de aba, expand/collapse |

---

## Regras

- Respeitar `prefers-reduced-motion`: desligar transições não essenciais e o shimmer do skeleton.
- Nunca bloquear a interação esperando uma animação.
- **Não animar:** contagem de números (count-up), crescimento de barras na entrada, reordenação de tabelas, células do mapa de alocação.
- Permitido: fade de 150ms ao trocar dados de um gráfico por filtro; destaque de 1s (fundo `--muted`) na linha recém-criada ou alterada.
- Arrastar no kanban: só se o drag-and-drop for implementado; feedback imediato, sem "mola".
