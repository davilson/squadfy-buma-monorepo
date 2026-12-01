# Conceitos e Ideação: Cadastros base

**Status:** done
**Slug:** epic-002-cadastros-base
**Fase:** 3 — Ideate (track STANDARD)
**Iniciado em:** 2026-12-01T08:52:48-03:00
**Fechado em:** 2026-12-01T08:52:48-03:00
**Responsável:** Tech Lead (perfil techlead; sem designer dedicado)

---

## Problema central

"A Diretoria geral e o Diretor da BU precisam registrar e revisar valores que mudam mês a mês (contrato do prestador, preço de item, preço de referência, meta de receita) e quais itens cada prestador usa em cada mês, **mas** hoje isso vive em planilhas largas e o sistema precisa manter a visão anual densa sem virar 12 campos soltos por formulário."

**Critérios de sucesso**
- O custo diluído do prestador aparece imediatamente, com a fórmula visível.
- Registrar um aumento de contrato "a partir de março" leva poucos cliques.
- Criar 2027 a partir de 2026 e alterar só o que mudou.
- Quem não vê salário não vê a coluna de contrato nem o custo (o dado não chega ao client).

**Restrições**
- 12 colunas + total em ~1.200px de conteúdo (desktop-first).
- Não existe data grid editável no catálogo: a grade é Table + Input (componente de domínio novo).
- Toda gravação gera revisão → salvar explícito, sem autosave.
- Referência visual existente: tela 13 do protótipo (Cadastros · Tabela de preço).

---

## Alternativas exploradas

### Alternativa 1 — Planilha com modo edição
**Conceito:** a tabela mostra os 12 meses + total. "Editar grade" transforma as células em inputs; "Salvar" cria uma revisão e "Descartar" volta.
**Lógica:** reproduz o mental model da planilha que o usuário já usa; comparação entre linhas e meses num olhar.
**Fluxo:** 1. Abre a aba no ano → 2. "Editar grade" → 3. Altera células (ou cola da planilha) → 4. "Salvar" → toast + nova revisão.
**Sketch:** primeira coluna fixa (nome), meses jan–dez em colunas numéricas à direita, coluna "Ano" fixa à direita, ScrollArea horizontal abaixo de ~1.280px.
**Componentes:** Table, Input (numérico, R$ à direita), ScrollArea, Button outline/default, Tooltip, Sonner.
**Fortes:** densidade máxima; comparação; colar da planilha. **Fracos:** rolagem horizontal; componente novo (MonthlyGrid).
**Esforço:** Médio.

### Alternativa 2 — Lista + Sheet lateral
**Conceito:** tabela de resumo (jan, anual, custo/mês); a edição dos 12 meses acontece num Sheet com inputs em coluna.
**Fortes:** simples; sem rolagem horizontal. **Fracos:** perde a visão do ano; contraria "Densidade para quem decide"; comparar linhas exige abrir uma a uma.
**Esforço:** Baixo.

### Alternativa 3 — Valor base + mudanças
**Conceito:** cada linha tem "valor do ano" e uma lista "a partir de <mês>: R$ X"; a grade é derivada e só leitura.
**Fortes:** pouca digitação; espelha como aumentos acontecem. **Fracos:** valor diferente num único mês (Figma R$ 20 em abril, exemplo do usuário) fica confuso; dois modelos mentais (regra vs. grade).
**Esforço:** Médio.

### Vínculo itens × meses
- (a) **Matriz** itens × meses com checkbox, atalho "todo o ano" por item e "copiar mês anterior" por coluna.
- (b) **Lista com período** "de/até", vários períodos quando o item sai e volta.

---

## Comparativo

| Critério | Alt. 1 | Alt. 2 | Alt. 3 |
|---|---|---|---|
| Resolve o problema central | sim | parcial | parcial |
| Alinhamento com UX principles | alto | baixo (densidade) | médio |
| Complexidade para o usuário | baixa (é a planilha) | média | média |
| Esforço de implementação | médio | baixo | médio |
| Risco de regressão | baixo | baixo | baixo |
| Uso de componentes do DS | alto (+1 de domínio) | alto | médio |

**Mais forte:** Alt. 1 — mantém a densidade e o mental model da planilha.
**Segunda:** Alt. 3 — seria preferível se os valores nunca variassem num mês isolado.

---

## Decisão

**Alternativa escolhida:** Alt. 1 — Planilha com modo edição, **com atalhos da Alt. 3**; vínculo de itens pela **matriz (a)**.

**Por que:** é a única que mostra o ano inteiro de todas as linhas, aceita exceção num mês isolado e cola da planilha atual.

**Descartado:** Sheet de 12 inputs (Alt. 2); regra "a partir de" como modelo de dado (Alt. 3); lista com período para itens.

**Aproveitado:**
- Da Alt. 3: ação por célula **"Preencher até dezembro"** (cobre o aumento a partir de um mês) e destaque visual da célula onde o valor muda em relação ao mês anterior.
- Da Alt. 2: o resumo (anual, custo/mês) fica numa coluna/painel fixo, legível sem abrir edição.

**Próximo passo:** Fase 4 — DESIGN com a direção "Planilha + atalhos".

---

## Materiais de ideação

| Formato | Referência | Descrição |
|---|---|---|
| Protótipo | `docs/assets/screens.pdf` p.13 | Cadastros · Tabela de preço (abas, versão vigente, callout de rascunho, margem implícita) |
| ASCII | esta conversa (01/12/2026) | Mockups das 3 alternativas e das 2 formas de vínculo de itens |

---

## Motion Conceitual

- **Entrar/sair do modo edição:** células trocam de texto para input sem animação de layout (números não animam). Apenas a barra de ações (Salvar/Descartar) aparece com fade 150ms ease-out — padrão de motion-principles.md.
- **Salvar:** Spinner no botão + toast Sonner "Grade salva · revisão 4". Sem animação nos valores recalculados.
- **Copiar ano / descartar alterações:** Dialog/AlertDialog padrão.
