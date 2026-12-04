# Brainstorm · epic-003-propostas-precificacao

> 01/12/2026 · Strategy (Tech Lead) · Fase 2 do roadmap (prazo: MyBar 2027 em jan/2027)

## Decisões tomadas nesta sessão

| # | Decisão | Escolha |
|---|---|---|
| Escopo | Até onde vai o épico | Montagem + cálculo + cenários/versões + renovação + funil completo com aprovação e congelamento. Ganha/Perdida só registram status e motivo. Projeto, alocações, parcelas e deck ficam fora. |
| D4 | Onde incide o desconto | **Antes do gross-up**: sem imposto = custo × (1 + markup) − desconto; contrato = sem imposto ÷ (1 − alíquota). |
| D5 | Alíquota | **Padrão 20% editável**: padrão global por ano fiscal (com revisão), copiado para cada componente e editável na proposta. |
| D6 | Markup | **Padrão por tipo de componente, sem piso**: configurável por ano fiscal, editável na proposta; controle = alerta de margem abaixo da meta + comentário obrigatório na aprovação. |
| Cenários | Versões × cenários | **Versão contém cenários**; um cenário é o principal. O envio congela a versão inteira; a aprovação vale para o cenário principal. Editar depois do envio cria a versão N+1. |
| Custo/ano | Squad atravessando anos fiscais | **Custo do ano fiscal de cada mês**; se o ano não tem custo cadastrado, usa o último ano disponível e mostra alerta. |
| Renovação | Vínculo ao contrato anterior | **Proposta ganha da mesma BU e cliente, ou valor manual** (nome + valor). Δ em R$/% e motivo obrigatório quando o valor cai. |
| Paridade | Planilha MyBar 2027 | O responsável fornece a planilha com os valores exatos **antes da execução**; o caso de referência precisa bater centavo a centavo. |

## Alternativas consideradas

### 1. Granularidade do cálculo do Squad
- **A) Custo mensal × % × meses, um custo por ano (escolhida, com variação por mês/ano).** É a fórmula da planilha e reaproveita `providerYearCost` (custo mensal diluído).
- B) Custo mês a mês do plano do prestador (contrato real do mês + itens). Mais "exato", mas diverge da planilha (que usa o custo diluído) e quebra a paridade.
- C) Preço por cargo da tabela de referência. Descartada pela ADR-0010 (a tabela é só referência).

### 2. Onde guardar os padrões de alíquota e markup (D5/D6)
- **A) Grade anual com revisão (`pricing_defaults`, plugin `year-plan`) (escolhida).** Mesmo padrão das metas e da tabela de referência; "vigente em data X" já resolvido pela emenda da ADR-0008.
- B) Coleção com `validFrom/validTo`. Introduz um segundo modelo de vigência sem necessidade.
- C) Constante no código. Não atende a reforma tributária (CBS/IBS) sem deploy.

### 3. Mudança de valor depois da aprovação
- **A) "Revisar" cria a versão N+1 em rascunho e a proposta volta a `draft`; o envio leva de novo a `in_approval` (escolhida).** Atende a regra "mudança de valor → nova aprovação" sem estado intermediário.
- B) Ir direto para `in_approval` ao editar. Força aprovação de uma versão ainda em edição.

### 4. Reprovação
- **A) A versão reprovada continua congelada (histórico) e a proposta volta a `draft` com uma versão N+1 copiada (escolhida).** Respeita "versão enviada é imutável".
- B) Descongelar a mesma versão. Viola ADR-0008.

## Riscos
- **Paridade de arredondamento:** a diferença de R$ 1 na tela MyBar parece vir de centavos ocultos no custo de Servidores (105.882 ÷ 1,875 ≈ 56.470,40, não 56.471). Só a planilha confirma. O ponto de arredondamento fica isolado em `domain/pricing/rounding.ts`.
- **Redaction:** `src/server/redact.ts` mascara chaves com `contract`. O valor do contrato da proposta usa `grossCents`, não `contractCents`.
- **Salário no snapshot:** o snapshot congelado guarda o custo mensal de pessoas nomeadas. Não pode ir para auditoria, logs nem DTO sem `person.salary.view`.
- **Prazo:** janeiro/2027. Cortes possíveis se apertar: comparação de cenários (manter só 1 cenário) e kanban (manter só lista).
