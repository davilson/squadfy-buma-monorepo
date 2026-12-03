/**
 * Caso de referência MyBar 2027 (BUSINESS_LOGIC §2; context regra 10) — **PROVISÓRIO**.
 *
 * Só valores **agregados** por componente (nunca salário individual — ADR-011 pendente).
 * Os insumos abaixo são os documentados a partir da tela da planilha (`screens.pdf` pág. 8).
 * A tela mostra contrato R$ 1.721.996 e Servidores R$ 105.882; o cálculo com estes insumos dá
 * R$ 1.721.997,19 e R$ 105.883,13. A hipótese é que o custo de Servidores tem centavos ocultos
 * (105.882 ÷ 1,875 ≈ 56.470,40). Quando os valores exatos das células chegarem (decisão de
 * 03/12/2026), substituir `components` e `expected`, trocar `parity` para 'confirmed' e fixar
 * a `RoundingPolicy` em src/domain/pricing/rounding.ts.
 */
export const MYBAR_2027_REFERENCE = {
  parity: 'pending' as 'pending' | 'confirmed',
  durationMonths: 12,
  components: [
    { kind: 'squad', costCents: 86_192_750, markupBp: 5_000, taxRateBp: 2_000 },
    { kind: 'infra', costCents: 5_647_100, markupBp: 5_000, taxRateBp: 2_000 },
  ],
  /** Resultado com os insumos provisórios, política `per_value`. */
  expected: {
    components: {
      squad: { grossCents: 161_611_406, netCents: 129_289_125 },
      infra: { grossCents: 10_588_313, netCents: 8_470_650 },
    },
    totals: {
      costCents: 91_839_850,
      markupCents: 45_919_925,
      netCents: 137_759_775,
      taxCents: 34_439_944,
      grossCents: 172_199_719,
      profitCents: 45_919_925,
    },
    marginOnNetBp: 3_333,
    marginOnGrossBp: 2_667,
    effectiveMarkupBp: 5_000,
  },
  /** Valores exibidos na tela da planilha (pág. 8), em reais inteiros, para a paridade futura. */
  screen: { grossReais: 1_721_996, infraGrossReais: 105_882, squadGrossReais: 1_616_114, profitReais: 459_199 },
} as const
