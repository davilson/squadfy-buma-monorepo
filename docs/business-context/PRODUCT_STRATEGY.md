# Estratégia de produto

## Visão

Cada BU da Squadfy sabe, a qualquer momento e numa única tela, se está no caminho da meta anual. Cada proposta nasce com o custo real e a margem calculados antes de qualquer apresentação ser criada.

## Missão (12 meses)

Substituir as planilhas da BU Heineken por um sistema que leve a proposta do rascunho ao recebimento sem retrabalho, com salários protegidos e operável por agentes de IA com as mesmas permissões do usuário.

## Objetivos

1. Montar propostas com custo real, markup, desconto e imposto calculados automaticamente, e margem comparada à meta.
2. Controlar o funil comercial com aprovação obrigatória do diretor da BU.
3. Transformar proposta ganha em projeto, alocação e cronograma de faturamento numa única ação.
4. Mostrar a saúde da BU em um dashboard comparado às metas anuais.
5. Permitir que agentes de IA consultem e operem o sistema via servidor MCP.

## Posicionamento

| | |
|---|---|
| Para | Diretores de BU e diretoria geral da Squadfy |
| Que | Hoje precificam e controlam a BU em planilhas |
| O BU Manager é | O sistema financeiro e comercial interno de cada BU |
| Que | Calcula a margem real de cada proposta e projeto e mostra a saúde da BU contra a meta |
| Diferente de | Planilha (frágil, sem histórico) e PSAs de mercado (genéricos, sem o modelo de markup por componente, sem MCP nativo) |
| Nosso diferencial | Regras de custo e precificação da Squadfy embutidas, histórico versionado e agentes de IA como cidadãos de primeira classe |

## Modelo de precificação (decisão de 30/11/2026)

**A precificação real é custo + markup − desconto + imposto, por componente.** Isso substitui o "preço de tabela por cargo" do `product.md`.

```
Custo do componente       = Σ (custo mensal da pessoa × % dedicação × meses) + custos diretos
Valor sem imposto         = Custo × (1 + markup) − desconto
Valor do contrato         = Valor sem imposto ÷ (1 − alíquota de imposto)
Margem s/ valor s/ imposto = (Valor sem imposto − Custo) ÷ Valor sem imposto   ← comparada à meta
```

**Exemplo verificado (MyBar 2027):** custo R$ 918.398 (Squad 861.928 + Servidores 56.471) × 1,5 = R$ 1.377.597 sem imposto; ÷ 0,8 = **R$ 1.721.996** de contrato. Margem: 33,3% sobre o valor sem imposto e 26,7% sobre o contrato. A meta da BU é 35%.

**Custo mensal da pessoa (regra da planilha atual):**

```
Custo anual  = (salário reajustado + benefícios + ferramentas) × 12 + salário reajustado
Custo mensal = Custo anual ÷ 12
```

Exemplo: R$ 8.000 + 5% = R$ 8.400; (8.400 + 500 + 2.000) × 12 + 8.400 = R$ 139.200/ano = **R$ 11.600/mês**.

**Tabela de preço por cargo:** vira **referência/sanidade**. Mostra o preço de mercado de cada cargo e sinaliza quando o valor por markup se afasta dela. Continua versionada (v2026.2, v2027.1).

## Princípios de produto

1. **Número do passado nunca muda.** Custo, markup, imposto e tabela são versionados; a proposta congela tudo no envio para aprovação.
2. **Nada financeiro é apagado**, apenas arquivado ou versionado.
3. **Custo nunca some.** A parte não alocada de uma pessoa vira ociosidade da BU de origem.
4. **Toda margem diz sua base.** O sistema sempre mostra as três leituras e indica qual é comparada à meta.
5. **Ganhar uma proposta não é opcional pela metade.** Projeto, alocações e parcelas nascem juntos.
6. **Mesma permissão na tela e no agente.** Quem não vê salário na tela não vê pelo agente.
7. **O agente propõe, o humano confirma** as ações críticas.
8. **Drill-down até a origem.** Todo número do dashboard leva ao registro que o gerou.

## Trade-offs

| Quando houver conflito entre… | Priorize… | Porque |
|---|---|---|
| Flexibilidade de planilha × consistência de regra | Consistência, com campo de exceção justificada | A volta à planilha é risco, mas número inconsistente destrói a confiança |
| Velocidade × controle de aprovação | Controle | Margem sob controle é objetivo explícito |
| Visibilidade × privacidade de salário | Privacidade | Vazamento de salário é o risco nº 1 |
| Autonomia do agente × segurança | Segurança (confirmação em duas etapas) | Agente agir errado é risco declarado |
| Multi-BU completo × entrega para a Heineken | Heineken primeiro, sem quebrar o modelo multi-BU | Escopo de 12 meses é só a BU Heineken |

## Fora de escopo inicial

- Apontamento de horas dentro do sistema (o realizado vem de planilha)
- Integração com ERP
- Notificações por Slack ou e-mail
- Rollout para outras BUs (o modelo suporta; o uso fica para depois de validar)
- Acesso de clientes ou colaboradores
- Comercialização externa

## Roadmap

Prazo âncora: **início do ano fiscal 2027**. As propostas e metas de 2027 precisam operar no sistema em janeiro.

| Fase | Conteúdo | Meta de prazo |
|---|---|---|
| 1 · Fundação | Cadastros, custo da pessoa versionado, tabela de referência, alocação, permissões, SSO Google, auditoria | Até dez/2026 |
| 2 · Propostas | Componentes, markup/desconto/imposto, cenários, renovação vs. contrato anterior, funil, aprovação, deck no Slides | Até jan/2027 (MyBar 2027) |
| 3 · Projetos | Criação automática, cronograma por modelo de contrato, NF, recebimentos, importação do realizado | 1º tri/2027 |
| 4 · Dashboard | Quatro indicadores, metas, semáforos, projeção anual, visão consolidada | 1º–2º tri/2027 |
| 5 · MCP | Leitura primeiro; depois escrita com confirmação em duas etapas e auditoria | 2º tri/2027 |

> **Tensão de prazo:** se as metas 2027 precisam estar no sistema em janeiro, o cadastro de metas (Fase 4 no `product.md`) precisa vir na Fase 1. Já foi refletido acima.

## Decisões em aberto

| # | Decisão | Origem |
|---|---|---|
| D1 | Layout da planilha de realizado: só horas por pessoa e projeto, ou também custos? | `product.md` |
| ~~D2~~ | **Resolvida 01/12/2026:** itens de custo (ferramenta/benefício) com preço por pessoa por mês e vínculo mensal por prestador; sem campo de reajuste (muda-se a grade). Ver [brainstorm](brainstorm/epic-002-cadastros-base-2026-12-01.md) | Entrevista |
| ~~D3~~ | **Resolvida 01/12/2026:** todos são PJ; contrato mensal + 13ª nota em dezembro igual ao contrato de dezembro; custo mensal diluído (anual ÷ 12) | Entrevista |
| ~~D4~~ | **Resolvida 01/12/2026:** o desconto incide antes do gross-up, sobre o valor sem imposto; pode ser em % ou em R$. Ver [BUSINESS_LOGIC §2](../technical-context/BUSINESS_LOGIC.md) | Tela MyBar |
| ~~D5~~ | **Resolvida 01/12/2026:** alíquota padrão de 20% por ano fiscal, em grade com revisão, editável por componente na proposta; ano sem padrão herda do último ano anterior. Regime tributário, CBS/IBS e alíquota por cliente ficam fora por ora | Tela MyBar + [Tendências](INDUSTRY_TRENDS.md) |
| ~~D6~~ | **Resolvida 01/12/2026:** markup padrão por tipo de componente e por ano fiscal, editável na proposta; sem piso. O controle é o alerta de margem abaixo da meta e o comentário obrigatório na aprovação | Entrevista |
| ~~D7~~ | **Resolvida 01/12/2026:** tabela de referência por ano fiscal, 12 meses por cargo e nível; o ano novo nasce de uma cópia com reajuste % opcional | `product.md` |
| ~~D8~~ | **Resolvida 01/12/2026:** 160 h fixas | `product.md` |
| D9 | Diretor de uma BU vê salário completo de pessoa compartilhada com outra BU? | `product.md` |
| D10 | Banco de horas: faturamento antecipado ou por consumo? | `product.md` |
| D11 | Modelo do deck no Google Slides: quais slides são gerados automaticamente | `product.md` |
| D12 | Quem emite a NF (diretor ou financeiro) e se o financeiro precisa de acesso | Entrevista |
