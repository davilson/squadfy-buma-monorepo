# ADR 0010 · Precificação por markup sobre custo, por componente

**Status:** Aceito · 30/11/2026 (decisão de negócio; ver [Estratégia](../../business-context/PRODUCT_STRATEGY.md#modelo-de-precificação-decisão-de-30112026))

## Contexto
O `product.md` original previa preço = tabela por cargo. A entrevista de 30/11/2026 confirmou que a Squadfy precifica por **custo + markup − desconto + imposto, por componente** (como as abas da planilha). A tabela por cargo fica como referência.

## Decisão
- Proposta (versão/cenário) = lista de **componentes** (`squad`, `infra`, `licenses`, `vendors`, `media_other`), cada um com `markupBp`, desconto (`discountBp` ou `discountCents`) e `taxRateBp` próprios.
- Fórmulas em `src/domain/pricing` (ver [BUSINESS_LOGIC.md](../BUSINESS_LOGIC.md#2-precificação-da-proposta)).
- Imposto por **gross-up**: `contrato = semImposto ÷ (1 − alíquota)`.
- Margem comparada à meta = **margem sobre o valor sem imposto**. O DTO sempre traz as três leituras.
- Tabela de referência: cálculo paralelo de "preço de referência" por item, apenas para alerta.

## Consequências
- ✅ Paridade com a planilha atual.
- ⚠️ Decisões em aberto afetam fórmulas: D4 (desconto antes do gross-up), D5 (alíquota versionada / reforma tributária), D6 (markup padrão e piso). O domínio deve ser parametrizado para absorvê-las sem migração.

## Emenda 03/12/2026 · D4, D5 e D6 resolvidas (epic-003)

- **D4 (01/12/2026):** o desconto incide **antes do gross-up**, sobre o valor sem imposto: `semImposto = custo × (1 + markup) − desconto`; `contrato = semImposto ÷ (1 − alíquota)`. O desconto é em % (`{ kind: 'bp' }`) ou em R$ (`{ kind: 'cents' }`) e não pode passar do valor antes do desconto.
- **D5:** alíquota padrão de 20%, por ano fiscal, numa grade com revisão (`pricing_default_plans`, plugin `year-plan`, ver emenda da [ADR 0008](0008-versionamento-e-congelamento.md)). Editável por componente na proposta. Ano sem padrões herda do último ano anterior com padrões; sem nenhum, usa 20% / 50%. Regime tributário, CBS/IBS e alíquota por cliente ficam fora.
- **D6:** markup padrão por tipo de componente, por ano fiscal, na mesma grade; editável na proposta e **sem piso**. O controle é o alerta de margem abaixo da meta mais o comentário obrigatório na aprovação.
- O componente copia os padrões do ano fiscal do mês de início ao ser criado; mudar o padrão depois não altera propostas existentes.
- **Arredondamento isolado** em `src/domain/pricing/rounding.ts` (`RoundingPolicy`). Política vigente `per_value`: cada valor exibido é arredondado do exato e o total vem da soma exata. A política final é fixada pelo caso MyBar 2027 (`tests/fixtures/reference/mybar-2027.ts`, provisório até os valores exatos da planilha). O snapshot grava a política usada; trocá-la não muda dado gravado.
- **Referência:** o alerta dispara quando o preço implícito do item do Squad fica mais de 20% abaixo da tabela (`REFERENCE_DEVIATION_BP = 2000`). Só alerta; visível só com `person.salary.view` na BU.

Fórmulas completas em [BUSINESS_LOGIC §2](../BUSINESS_LOGIC.md#2-precificação-da-proposta-domainpricing).
