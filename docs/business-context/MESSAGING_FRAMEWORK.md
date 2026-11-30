# Framework de mensagens

Define como o BU Manager "fala" na interface, nos decks gerados e nas respostas de agentes.

## Personalidade

| Atributo | É | Não é |
|---|---|---|
| Preciso | Número com unidade, base e período | Arredondamento que esconde a base |
| Direto | "Margem 33,3%, abaixo da meta de 35% (−1,7 pp)" | "A margem está um pouco baixa" |
| Sóbrio | Linguagem de diretoria financeira | Entusiasmo, emojis, exclamações |
| Transparente | Mostra fórmula, versão e data de congelamento | Caixa-preta |
| Protetor | Lembra o que é sensível e o que exige confirmação | Alarmista |

## Mensagem central

**"Cada proposta nasce com a margem certa, e cada BU sabe se vai bater a meta."**

Apoios:
- Custo real, markup e imposto calculados antes de qualquer apresentação.
- Da proposta ganha ao recebimento, sem retrabalho.
- Uma tela para a saúde da BU, com drill-down até a origem.
- Agentes de IA com as mesmas permissões do usuário.

## Mensagem por audiência

| Audiência | Ênfase |
|---|---|
| Diretor da BU | Velocidade para precificar, margem sob controle, nenhuma parcela esquecida |
| Diretoria geral | Visão consolidada, projeção de fechamento, política de preço e metas |
| Usuário de agente | O que o agente pode fazer, o que exige confirmação, onde ver a auditoria |

## Regras de redação na interface

1. **Toda margem diz sua base:** "33,3% sobre o valor sem imposto". Quando houver espaço, mostrar as três leituras.
2. **Markup nunca é chamado de margem.**
3. **Valores em R$** no formato brasileiro: `R$ 1.721.996`, `R$ 6,2 mi`, `R$ 312 mil`. Percentuais com vírgula: `33,8%`. Diferenças de margem em **pp**.
4. **Datas** `dd/mm/aaaa`; competência `mês/aaaa` (ex.: "outubro/2026").
5. **Status sempre com os mesmos nomes** (ver [Processo comercial](SALES_PROCESS.md)).
6. **Alertas dizem o problema e a saída:** "Bruno T. soma 120% em nov e dez. Ajuste a alocação ou registre a exceção."
7. **Ações irreversíveis dizem o que vão criar:** "Ao confirmar, o sistema cria projeto, alocações reservadas e cronograma de faturamento."
8. **Títulos de tela** em caixa alta e curtos (SAÚDE DA BU, PROPOSTAS); rótulos em sentença.

## Semáforo

| Cor | Rótulo | Uso |
|---|---|---|
| Verde | No alvo | Dentro do limite definido pela BU |
| Amarelo | Atenção | Entre o limite de atenção e o crítico |
| Vermelho | Crítico | Abaixo do limite crítico ou atraso relevante |

Os limites são configuráveis por BU. Nunca usar cor sem rótulo.

## Glossário canônico

Ver [index.md](index.md#glossário-rápido). Termos proibidos ou a evitar:

| Evitar | Usar |
|---|---|
| "lucro" sem qualificação | "lucro bruto" |
| "margem" para markup | "markup" |
| "faturamento" para recebimento | "faturado" (NF emitida) vs. "recebido" (dinheiro entrou) |
| "funcionário" | "pessoa" |
| "preço da tabela" como preço final | "preço de referência" |
