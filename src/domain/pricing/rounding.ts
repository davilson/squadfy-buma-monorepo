import { roundToCents, type Cents } from '../money/cents'
import type { ExactCascade } from './component-pricing'

/**
 * Onde a cascata arredonda para centavos (ARCHITECTURE_CHALLENGES §3):
 * - `per_value`: cada valor exibido é arredondado do exato; totais vêm da soma **exata**
 *   (o total pode diferir em 1 centavo da soma dos componentes arredondados).
 * - `per_component`: cada componente é arredondado e os totais somam os arredondados.
 *
 * A política vigente é fixada pelo caso de referência MyBar 2027 quando os valores exatos das
 * células da planilha chegarem (decisão de 03/12/2026). Trocar a política não muda dado gravado:
 * o snapshot guarda insumos e resultado.
 */
export type RoundingPolicy = 'per_value' | 'per_component'

export const CURRENT_ROUNDING_POLICY: RoundingPolicy = 'per_value'

export interface RoundedCascade {
  readonly costCents: Cents
  readonly markupCents: Cents
  readonly discountCents: Cents
  readonly netCents: Cents
  readonly taxCents: Cents
  readonly grossCents: Cents
  readonly profitCents: Cents
}

export function roundCascade(c: ExactCascade): RoundedCascade {
  return {
    costCents: roundToCents(c.cost),
    markupCents: roundToCents(c.grossBeforeDiscount.minus(c.cost)),
    discountCents: roundToCents(c.discount),
    netCents: roundToCents(c.net),
    taxCents: roundToCents(c.tax),
    grossCents: roundToCents(c.gross),
    profitCents: roundToCents(c.profit),
  }
}

/** Totais da proposta conforme a política. */
export function roundTotals(
  components: readonly ExactCascade[],
  exactTotal: ExactCascade,
  policy: RoundingPolicy = CURRENT_ROUNDING_POLICY,
): RoundedCascade {
  if (policy === 'per_value') return roundCascade(exactTotal)
  const rounded = components.map(roundCascade)
  const sum = (pick: (c: RoundedCascade) => Cents) => rounded.reduce((acc, c) => acc + pick(c), 0) as Cents
  return {
    costCents: sum((c) => c.costCents),
    markupCents: sum((c) => c.markupCents),
    discountCents: sum((c) => c.discountCents),
    netCents: sum((c) => c.netCents),
    taxCents: sum((c) => c.taxCents),
    grossCents: sum((c) => c.grossCents),
    profitCents: sum((c) => c.profitCents),
  }
}
