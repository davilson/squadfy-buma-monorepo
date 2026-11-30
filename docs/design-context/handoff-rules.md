# Regras de handoff Designer ↔ Dev · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

> Sem Figma: o handoff acontece via `design.md` da feature (gerado por `/cortex:design`, fase HANDOFF), protótipo HTML ou imagem anexada, e referência às telas do `screens.pdf`.

---

## O que o Dev pode esperar do Designer antes de implementar

- [ ] `design.md` gerado via `/cortex:design`, fase HANDOFF
- [ ] Referência visual (página do `screens.pdf`, mockup HTML ou imagem), nos **dois temas** quando houver diferença relevante
- [ ] Todos os estados documentados: normal, loading, vazio, erro, sucesso, **sem permissão** (perfil que não vê salário)
- [ ] Edge cases: valores grandes (R$ 10+ mi), margem negativa, 0 itens, sobrealocação, textos longos
- [ ] Componentes identificados pelo nome do shadcn/ui ou de [custom-components.md](custom-components.md)
- [ ] Textos finais em pt-BR conforme [content-guidelines.md](content-guidelines.md)
- [ ] Interações descritas em texto (o que recalcula, o que exige confirmação)

## O que o Designer deve esperar do Dev

- [ ] Comentário no PR ou na issue se algo não for implementável como especificado
- [ ] Nenhum componente visual novo sem consultar o designer
- [ ] Tokens, nunca cores ou tamanhos hardcoded
- [ ] Screenshot dos dois temas no PR para telas novas
- [ ] axe sem violações nas telas tocadas

---

## QA de design

- [ ] Layout confere com a referência (espaçamento na escala de 4px)
- [ ] Cores por token; tema escuro e claro corretos
- [ ] Tipografia: mono só em títulos e números; `tabular-nums` nas tabelas
- [ ] Números formatados conforme as guidelines (R$, %, pp, datas)
- [ ] Todos os estados implementados (inclui sem permissão)
- [ ] Largura mínima de 1280px sem quebra; tabelas largas com scroll controlado
- [ ] Contraste, foco visível, teclado

---

## Canal de comunicação

[PENDENTE: definir canal (comentários no PR do GitHub + Linear/Slack)]
