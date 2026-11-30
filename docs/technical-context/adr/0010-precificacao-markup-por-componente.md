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
