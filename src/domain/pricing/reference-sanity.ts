import { bp, BP_PER_UNIT, ratioToBp, type Bp } from '../money/bp'
import { roundToCents, toDecimal, type Cents } from '../money/cents'
import type { YearMonth } from './period'
import type { ItemMonthCost } from './squad-cost'

/** Limite do alerta de sanidade: preço implícito mais de 20% abaixo da referência (context regra 11). */
export const REFERENCE_DEVIATION_BP = bp(2000)

/** Preço de referência (R$/mês) do cargo + nível num mês; `null` = sem referência. */
export type ReferencePriceLookup = (positionId: string, ym: YearMonth) => Cents | null

export interface ReferenceAlert extends YearMonth {
  /** custo mensal × (1 + markup do Squad), arredondado. */
  readonly impliedCents: Cents
  readonly referenceCents: Cents
  /** Quanto o preço implícito fica abaixo da referência, em bp (positivo). */
  readonly deviationBp: Bp
}

/**
 * Alerta do item: o pior mês em que o preço implícito ficou mais de 20% abaixo da referência.
 * Só alerta, nunca bloqueia. **Dado derivado de salário**: o servidor só o serializa para quem tem
 * `person.salary.view` na BU (context regra 11; design.md).
 */
export function referenceAlert(
  positionId: string,
  months: readonly ItemMonthCost[],
  squadMarkupBp: Bp,
  lookup: ReferencePriceLookup,
): ReferenceAlert | null {
  let worst: ReferenceAlert | null = null
  for (const m of months) {
    if (m.monthlyCents === null) continue
    const reference = lookup(positionId, m)
    if (reference === null || reference <= 0) continue
    const implied = toDecimal(m.monthlyCents).mul(BP_PER_UNIT + squadMarkupBp).div(BP_PER_UNIT)
    const deviation = ratioToBp(toDecimal(reference).minus(implied), toDecimal(reference))
    if (deviation === null || deviation <= REFERENCE_DEVIATION_BP) continue
    if (!worst || deviation > worst.deviationBp) {
      worst = { year: m.year, month: m.month, impliedCents: roundToCents(implied), referenceCents: reference, deviationBp: deviation }
    }
  }
  return worst
}
