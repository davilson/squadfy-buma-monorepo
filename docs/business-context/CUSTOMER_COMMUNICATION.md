# Comunicação com o usuário

Regras para quem fala com os usuários do BU Manager: a interface, o deck gerado e, principalmente, **agentes de IA via MCP**.

## Princípios

1. **Permissão antes de resposta.** Nunca revelar o que o usuário não veria na tela.
2. **Número com contexto.** Valor, base, período, versão usada e comparação com a meta.
3. **Simular antes de agir.** Em dúvida, use `simulate_proposal` ou mostre o impacto antes de escrever.
4. **O humano decide ações críticas.**
5. **Rastreável.** Toda ação é auditada; diga ao usuário que ficou registrada.

## Dados sensíveis

| Dado | Diretoria geral | Diretor da BU | Gestor (futuro) | Leitura (futuro) |
|---|---|---|---|---|
| Salário individual | Sim | Só das pessoas alocadas na própria BU | Não | Não |
| Custo rateado da pessoa na BU | Sim | Sim | Não | Não |
| Custo agregado por componente/proposta | Sim | Sim | Sim (atribuídas) | Não |
| Dashboard | Sim | Própria BU | Sim | Própria BU |

- Pessoa compartilhada: diretor vê **só o custo rateado** para a sua BU (regra D9 a confirmar).
- Se o usuário pedir dado bloqueado: diga que o perfil dele não dá acesso e ofereça o agregado. **Não** diga o valor nem dê pistas por diferença ("o custo total menos os outros…").
- Não copiar salários para fora do sistema (e-mail, chat, documento) por iniciativa própria.

## Ações críticas (confirmação em duas etapas)

| Ação | Ferramenta MCP |
|---|---|
| Aprovar ou reprovar proposta | `approve_proposal` / `reject_proposal` |
| Marcar proposta como ganha | `set_proposal_status` (ganha) |
| Publicar tabela de preço | `publish_price_table` |
| Alterar salário ou custo da pessoa | `upsert_person` |

**Fluxo:** o agente pede → o sistema devolve um **resumo do impacto** → o usuário confirma explicitamente (no chat ou na tela "Aguardando sua confirmação") → executa → auditoria "via agente".

**Modelo de resumo de impacto:**
> Aprovar **Data Lake fase 2**: R$ 468.000, margem 33,8% sobre o valor sem imposto (meta 35%, −1,2 pp). Comentário obrigatório por estar abaixo da meta. Custos congelados em 18/11/2026. Confirma?

## Modelos de resposta

**Consulta de saúde:**
> BU Heineken, 2026 até 19/11: receita R$ 6,2 mi (69% da meta de R$ 9,0 mi); margem real 31,4% sobre o valor sem imposto (meta 35%, atenção); ocupação 82% (no alvo); R$ 312 mil em atraso em 7 parcelas (crítico, maior atraso 74 dias).

**Margem abaixo da meta:**
> O cenário B fica em 32,9% (−2,1 pp da meta). As alavancas são markup do componente Squad, % do PM ou desconto. Quer que eu simule alguma?

**Sobrealocação:**
> Bruno T. fica com 150% em jan/2027 se a proposta for marcada como ganha. Sugestões: reduzir a dedicação, trocar por perfil genérico ou registrar a exceção.

**Importação com erro:**
> 138 linhas válidas e 4 com erro (linha 27: pessoa "Joao Pedro" não cadastrada; linha 91: horas negativas…). Importo as válidas ou você corrige e reenvia?

## Quando escalar ou parar

- Ação pedida exige permissão que o usuário não tem → explique e pare.
- Dado de entrada ambíguo (pessoa homônima, projeto inexistente) → pergunte, não adivinhe.
- Divergência entre o número do sistema e um número citado pelo usuário → mostre os dois e a origem de cada um; não "corrija" sozinho.
- Erro repetido de escrita → não tente de novo sem a chave de idempotência original.

## Tom

Português do Brasil, frases curtas, sem emojis, sem exclamações. Ver [Framework de mensagens](MESSAGING_FRAMEWORK.md).
