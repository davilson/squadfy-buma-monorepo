# Acessibilidade · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

---

## Nível de conformidade alvo

**WCAG 2.2 AA**, nos dois temas.

---

## Pontos de atenção identificados no protótipo

| # | Ponto | Risco | Ação |
|---|---|---|---|
| A1 | Texto terciário cinza sobre fundo quase preto (timestamps, "Sem acesso? Peça a…", legendas) | Contraste provavelmente < 4.5:1 | `--subtle-foreground` com ≥ 4.5:1 sobre `--background` e `--card` |
| A2 | Badges âmbar e vermelhos (texto claro sobre fundo escuro saturado) | Contraste do texto 11px | Validar cada par de status; usar peso 600 |
| A3 | Semáforo, mapa de alocação, funil e projeção usam cor como código | Daltonismo | Rótulo em texto sempre; legenda; tracejado para "reservada" já ajuda |
| A4 | Mês parcial no gráfico (barra mais escura) sem legenda | Entendimento | Legenda e aria-label "novembro, parcial" |
| A5 | Tabelas com scroll horizontal interno | Teclado e leitor de tela | `ScrollArea` focável, cabeçalho e primeira coluna fixos |
| A6 | Stepper de status parecido com botões | Affordance falsa | `aria-current="step"`, sem foco nem cursor de botão |
| A7 | Texto laranja sobre fundo escuro ("Aguarda você") e texto sobre botão laranja | Contraste | Validar `--primary` como texto; botão laranja com texto que atinja 4.5:1 |
| A8 | Gráficos (Recharts) | Sem alternativa textual | Tabela de dados acessível (toggle "Ver como tabela") ou `aria-describedby` com resumo |

---

## Checklist obrigatório por feature

- [ ] Contraste ≥ 4.5:1 (texto normal) e ≥ 3:1 (texto ≥ 18.66px bold / 24px, ícones e bordas de input) **nos dois temas**
- [ ] Todo interativo acessível por teclado, com ordem lógica (sidebar → header → conteúdo)
- [ ] Foco visível (`--ring` laranja, 2px, offset 2px), nunca removido
- [ ] Alvos de clique ≥ 24×24px (WCAG 2.2, 2.5.8)
- [ ] Status nunca comunicado só por cor
- [ ] Labels associados a inputs; erros via `aria-describedby`; campos numéricos com unidade no label ou `aria-label`
- [ ] Tabelas com `<th scope>`; ordenação anunciada (`aria-sort`)
- [ ] Células do mapa de alocação com descrição completa
- [ ] Dialog/Sheet com foco preso e retorno ao gatilho (Radix já garante; não quebrar)
- [ ] Toasts em região `aria-live="polite"`; erros críticos `assertive`
- [ ] `prefers-reduced-motion` respeitado
- [ ] Gráficos com alternativa textual ou tabela
- [ ] Títulos em CAIXA ALTA via CSS (`text-transform`), não digitados em maiúsculas (leitores de tela soletram)
- [ ] `lang="pt-BR"` no documento; números formatados em pt-BR

---

## Ferramentas de validação

- axe DevTools / `@axe-core/playwright` nos testes E2E das telas principais
- Lighthouse (acessibilidade ≥ 95)
- Verificador de contraste para os tokens (script ou WebAIM)
- Teste manual de teclado e NVDA / VoiceOver nas telas de proposta e alocação

---

## Responsabilidades

- **Designer:** tokens com contraste validado nos dois temas; estados de foco; legendas.
- **Dev:** semântica, ARIA, teclado; axe nos E2E.
- **QA de design:** axe + teclado antes do merge.
