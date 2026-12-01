# Content Guidelines · BU Manager

**Status:** active
**Gerado em:** 2026-11-30

> Complementa o [framework de mensagens](../business-context/MESSAGING_FRAMEWORK.md) do contexto de negócio.

---

## Tom de voz

**Personalidade:** preciso, direto, sóbrio, transparente
**Tom:** profissional e financeiro; português do Brasil; sem emojis e sem exclamações

| Situação | Fazer | Não fazer |
|---|---|---|
| Erro | "Não foi possível registrar a NF. Verifique o número e tente novamente." | "Erro 500" / "Ops!" |
| Sucesso | "Proposta enviada para aprovação." | "Sucesso!!" |
| Vazio | "Nenhuma proposta em negociação. Crie uma proposta para começar." | "Não há dados" |
| Alerta de negócio | "Margem abaixo da meta da BU. Este cenário tem 33,8%, abaixo da meta de 35%. Para aprovar, deixe um comentário justificando." | "Atenção: margem baixa" |
| Ação irreversível | "Ao confirmar, o sistema cria projeto, alocações reservadas e cronograma de faturamento." | "Tem certeza?" |

---

## Nomenclatura do produto

| Termo correto | Termos proibidos |
|---|---|
| Margem (sobre o valor sem imposto) | "lucro %" ou margem sem base |
| Markup | "margem" para markup |
| Lucro bruto | "lucro" sem qualificação |
| Valor do contrato | "preço final" (com imposto) |
| Valor sem imposto | "preço líquido", "receita" |
| Preço de referência (tabela) | "preço da tabela" como preço da proposta |
| Faturado (NF emitida) / Recebido (dinheiro entrou) | "faturamento" para recebimento |
| Pessoa | "funcionário", "recurso" |
| Prestador (pessoa contratada como PJ; usado em Cadastros. Em alocação e propostas, "Pessoa") | "fornecedor" para pessoa, "terceiro" |
| Valores de contrato (em Cadastros) / salários individuais (demais telas, mensagens de permissão) | "remuneração", "pagamento" |
| Proposta ganha / perdida | "fechada", "convertida" |
| Parcela | "boleto", "fatura" |
| Realizado | "timesheet", "apontamento" |
| BU | "unidade", "área" (fora do overline) |

> ⚠️ O protótipo usa "Preço final" e "Preço de tabela" em Detalhe da proposta e Comparar cenários. Substituir por "Valor do contrato" / "Valor sem imposto" (ver [ux-audit](ux-audit.md)).

---

## Números, datas e unidades

| Tipo | Formato |
|---|---|
| Moeda (detalhe) | `R$ 1.721.996` (sem centavos em painéis); `R$ 11.600,00` em custo unitário e NF |
| Moeda (resumo) | `R$ 312 mil`, `R$ 6,2 mi`; **mesmo número de casas** em um mesmo grupo de cards |
| Percentual | `33,8%` (1 casa); badges podem usar inteiro (`35%`) |
| Diferença de margem | `−1,2 pp` (sinal de menos tipográfico `−`) |
| Variação | `+18%`, `−17,8%` |
| FTE | `3,25 FTE` (2 casas) |
| Horas | `412 h` |
| Data | `19/11/2026`; curta `19/11`; competência `outubro/2026` ou `out/26` em grade |
| Período | `jul/26 a fev/27` |
| Relativo | "há 4 min", "Editado hoje", "Vence em 3 dias" |

**Exceção (1.2.0) · Grade mensal:** células numéricas da MonthlyGrid dispensam "R$" por célula (`8.400,00`) desde que a legenda "Valores em R$" (ou "Valores em R$ por pessoa e mês") esteja sempre visível junto da grade e cada célula tenha `aria-label` com a unidade ("em reais").

---

## Microcopy

### Labels de ação
- Salvar: "Salvar" · cancelar: "Cancelar"
- CTAs específicos com verbo + objeto: "Nova proposta", "Enviar para aprovação", "Aprovar proposta", "Reprovar", "Confirmar proposta ganha", "Registrar NF", "Registrar recebimento", "Registrar aditivo", "Importar 138 linhas válidas", "Gerar deck no Google Slides"
- Destrutivos dizem o objeto: "Revogar acesso do Claude", "Desfazer importação de setembro/2026"

### Mensagens de erro
- Formato: **o que aconteceu + o que fazer**. "Pessoa não cadastrada. Cadastre a pessoa ou corrija o nome na linha 27."
- Permissão: "Seu perfil não dá acesso a salários individuais. Mostrando o custo agregado." (nunca revelar o valor)
- Campo obrigatório (1.5.0): imperativo + objeto, sem "é obrigatório": "Preencha o contrato.", "Informe a data de fim do desligamento."

### Telas que o perfil vê mas não edita (1.5.0)
- Legenda (`text-caption`, `--muted-foreground`) abaixo do título dizendo **quem edita**, sem citar o perfil do usuário nem pedir acesso: "Somente a Diretoria geral e o Diretor da BU editam cargos.", "Somente a Diretoria geral edita metas e a tabela de referência."

### Confirmações (1.5.0)
- Toast de sucesso: objeto + particípio, ponto final, sem exclamação: "Grade salva.", "2028 criado a partir de 2027."

### Textos de ajuda (1.5.0)
- Dizem o que a pessoa faz, não o que o sistema faz: "Deixe a linha inteira vazia para um item sem preço em 2027."

### Títulos
- Títulos de tela: mono, CAIXA ALTA, curtos (SAÚDE DA BU, REGISTRAR DECISÃO)
- Títulos de seção: sentença ("Receita faturada vs. meta mensal")

### Placeholders
- Exemplos reais ou o propósito: "Nome da proposta, área ou responsável"; campo opcional: "Opcional"
- Nunca repetir o label

### Origem e autoria
- "Pedido por você via Claude · há 4 min"; "Agente (via MCP) criou o cenário B a pedido de Ana S."
- Ano fiscal criado por cópia (1.5.0): callout `info` na página do **ano criado**: "2028 criado a partir de 2027 com reajuste de 5%" ou "… sem reajuste".
