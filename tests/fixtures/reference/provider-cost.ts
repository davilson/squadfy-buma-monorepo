/**
 * Caso de referência da planilha (BUSINESS_LOGIC §1, revisado em 01/12/2026):
 * contrato R$ 8.400,00 × 12 meses + 13ª nota (dezembro) + itens R$ 2.500,00/mês
 *   = 100.800 + 8.400 + 30.000 = 139.200/ano → R$ 11.600,00/mês → R$ 72,50/h.
 * Dados fictícios (ADR-011 pendente: nada de valor real).
 */
export const PROVIDER_COST_REFERENCE = {
  contractMonthly: 840_000,
  items: [
    { id: 'tools', monthly: 200_000 },
    { id: 'benefits', monthly: 50_000 },
  ],
  expected: {
    contractAnnual: 10_080_000,
    thirteenth: 840_000,
    itemsAnnual: 3_000_000,
    annual: 13_920_000,
    monthly: 1_160_000,
    hourly: 7_250,
  },
} as const
