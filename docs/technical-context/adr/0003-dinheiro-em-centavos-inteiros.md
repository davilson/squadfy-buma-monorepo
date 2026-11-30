# ADR 0003 · Dinheiro em centavos inteiros, percentuais em basis points

**Status:** Aceito · 30/11/2026

## Contexto
O sistema substitui uma planilha e precisa bater **ao centavo** com ela (ex.: MyBar 2027 = R$ 1.721.996). Ponto flutuante gera erros de arredondamento acumulados em somatórios de componentes, gross-up de imposto e rateios.

## Decisão
- **Persistência:** valores em R$ como **inteiros em centavos** (`amountCents: number`, sempre `Number.isSafeInteger`). Percentuais (markup, desconto %, imposto, dedicação, alocação, probabilidade, margem) em **basis points** (1% = 100 bp).
- **Cálculo:** dentro de `src/domain/money`, operações com `decimal.js` (precisão configurada globalmente) e **arredondamento só no resultado final** de cada grandeza exibida ou persistida (half-even ou half-up, **a confirmar contra a planilha**).
- **Tipos nominais:** `Cents` e `BasisPoints` como branded types para impedir misturar unidades.
- **Formatação:** só na borda da UI (`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`).

## Consequências
- ✅ Somatórios exatos; comparações seguras; testes determinísticos.
- ⚠️ Toda entrada de usuário precisa de conversão explícita (`parseBRL` → `Cents`).
- ⚠️ A regra de arredondamento precisa ser **descoberta na planilha** e coberta por casos de referência.

## Alternativas
`Decimal128` do MongoDB (conversões custosas no JS); `number` com float (rejeitado).
