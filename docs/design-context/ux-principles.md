# Princípios de UX · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

---

## Princípios fundamentais

1. **Número sempre com contexto.** Nenhum número aparece sozinho: ele traz base (ex.: "sobre o valor sem imposto"), período, comparação (meta, proposta, ano anterior) e, quando clicável, leva ao registro de origem. *Ex.: "31,4% · Orçada nas propostas: 35,2% · meta da BU: 35%".*

2. **Densidade para quem decide.** Usuários são diretores que leem números o dia inteiro. Desktop-first, muita informação por tela, tabelas densas, poucos cliques. Não esconder números em modais ou acordeões só por estética.

3. **Prevenção antes de correção.** Antes de qualquer ação irreversível ou financeira, mostrar o que vai acontecer: "Ao confirmar, o sistema cria projeto, alocações reservadas e cronograma de faturamento". Validar antes de gravar (importação com prévia, conflito de alocação antes de marcar ganha, comentário obrigatório abaixo da meta).

4. **Cor nunca sozinha.** Semáforo, status e alertas sempre com rótulo em texto. A interface precisa funcionar em escala de cinza.

5. **Mesma verdade na tela e no agente.** O que o agente fez aparece na tela (origem "Agente · Claude"), e as ações críticas pedidas por agentes esperam confirmação visível.

---

## Anti-padrões proibidos

- Mostrar markup e chamar de margem, ou mostrar margem sem dizer a base.
- Número sem unidade ou período ("6,2", "82").
- Status comunicado só por cor ou ícone.
- Mais de um CTA laranja por tela.
- Usar verde (`approve`) para ações não financeiras.
- Esconder salário com CSS/blur: o dado **não chega** ao client se o perfil não pode ver.
- Ação irreversível sem resumo de impacto.
- Gráfico decorativo sem pergunta de negócio clara.
- Tabela cortada sem indicação de que há mais colunas.
- Edição inline de valores congelados (proposta enviada, parcela faturada).

---

## Personas e contexto de uso

Ver [personas](../business-context/CUSTOMER_PERSONAS.md). Resumo: **Diretor da BU** (usuário principal, monta e aprova propostas, desktop, usa Claude) e **Diretoria geral** (visão consolidada, metas, tabela de referência). Uso em sessões curtas e frequentes (checar saúde, aprovar) e longas e pontuais (montar proposta, importar realizado mensal).
