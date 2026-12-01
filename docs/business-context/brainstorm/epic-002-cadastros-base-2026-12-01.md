# Brainstorm · epic-002-cadastros-base · 01/12/2026

> Sessão de planejamento com o responsável pelo produto (Tech Lead). Resolve D2, D3, D7 e D8 e muda o modelo de custo da pessoa.

## Decisões tomadas

| # | Pergunta | Decisão |
|---|---|---|
| D2 | Benefícios, ferramentas e reajuste: fixos ou por pessoa? | **Itens de custo** (tabela única com `type`: ferramenta ou benefício) com **custo mensal por ano fiscal** (12 colunas). O vínculo item × prestador também é **mensal**: a lista de itens de janeiro pode diferir da de fevereiro. O **reajuste deixa de ser campo**: mudança de valor é feita na grade do mês. |
| D3 | Regra de custo do PJ | Todos são **prestadores PJ**. O contrato tem valor por mês (12 colunas por ano fiscal) e é pago em **13 notas**: uma por mês e uma extra em dezembro, **igual ao valor de dezembro**. |
| — | Custo mensal usado em precificação e rateio | **Diluído:** (Σ contrato 12 meses + 13ª nota + Σ itens do ano) ÷ 12. Mantém a paridade com a planilha (caso de referência R$ 11.600,00/mês). |
| — | Custo de um item | **Por pessoa (por licença):** cada prestador vinculado no mês recebe o custo inteiro do item. |
| D7 | Tabela de preço de referência | **Por ano fiscal, 12 meses** por cargo e nível, copiada do ano anterior (com reajuste % opcional na cópia). |
| D8 | Horas úteis do mês | **160 h fixas.** |
| — | Ano fiscal | Igual ao ano civil (jan–dez). Novo ano nasce como cópia do anterior; altera-se só o que mudou. |
| — | Catálogo | **Tudo global** na Squadfy: itens, cargos, tabela de referência e clientes. O prestador pertence a uma BU. |
| — | Quem edita cadastros | Diretoria geral (todas) e Diretor da BU (própria BU) → nova ação `registry.edit`. Tabela de referência, metas e BUs continuam só com a Diretoria geral (`pricing.edit`). |
| ADR-011 | Criptografia de valor de contrato | **Adiada.** O épico implementa o cadastro sem criptografia e **proíbe valores reais** em qualquer ambiente até a ADR-011 ser aceita. |
| — | Fatiamento | **Um épico, 5 fases**: dinheiro e ano fiscal → BUs e metas → cargos e tabela de referência → itens e prestadores → clientes. |

## Alternativas consideradas

**Modelo de custo da pessoa**
1. *Fórmula da planilha com campos por pessoa* (salário, reajuste %, benefícios R$, ferramentas R$): simples, mas não registra quais itens cada pessoa usa nem a variação mês a mês. Descartada.
2. *Política única por BU*: sem exceção individual. Descartada.
3. **Grade mensal por ano fiscal + catálogo de itens com vínculo mensal** (escolhida): espelha a operação real (licenças entram e saem), permite custo por item e mantém a paridade com a planilha via custo diluído.

**Versionamento das grades**
1. *Vigência por data (`validFrom`/`validTo`)*, como dizia a ADR 0008: natural para valores únicos, estranho para grades de 12 meses.
2. **Revisões por ano fiscal** (escolhida): cada gravação de uma grade cria uma revisão nova e imutável; a anterior recebe `supersededAt`. O histórico fica completo e a cópia de ano é trivial.
3. *Edição no lugar com auditoria*: viola a regra crítica 7. Descartada.

**Criptografia**
1. Aplicação + AWS KMS (recomendada pelo Tech Lead).
2. CSFLE/Queryable Encryption.
3. **Adiar** (escolhida pelo produto): reduz o escopo agora; cria o risco de a migração de janeiro esbarrar na ADR pendente.

## Riscos registrados
- **ADR-011 pendente bloqueia dado real.** Sem ela, a migração da planilha para produção não pode começar. Precisa ser aceita até meados de dezembro para cumprir janeiro/2027.
- **Grade mensal na UI** (12 colunas × N linhas) é a tela mais densa do produto até aqui; sem `design.md`, o Designer precisa ao menos validar o padrão de grade.
- **Média de custo por cargo** com uma pessoa só revela o contrato dela: restrita a quem vê salário.
