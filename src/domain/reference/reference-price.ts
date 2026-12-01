import { bp, ratioToBp, type Bp } from '../money/bp'
import { roundToCents, toDecimal, type Cents } from '../money/cents'
import { HOURS_PER_MONTH } from '../cost/constants'

/** Limite global de destaque da margem implícita: 35,0% (features/cadastros-base.md; DS A10). */
export const LOW_MARGIN_BP = bp(3500)
/** Faixa de atenção: até 5 pp abaixo do limite (design-spec, regra A10). */
export const MARGIN_WARN_BAND_BP = bp(500)

/** R$/h = preço mensal ÷ 160 h, arredondado ao centavo. */
export function hourlyFromMonthly(monthly: Cents): Cents {
  return roundToCents(toDecimal(monthly).div(HOURS_PER_MONTH))
}

/**
 * Margem implícita = (preço de referência − custo médio) ÷ preço de referência.
 * `null` quando não há base (sem prestador ativo no cargo) ou preço zero.
 */
export function implicitMargin(referencePrice: Cents, averageCost: Cents | null): Bp | null {
  if (averageCost === null || referencePrice === 0) return null
  return ratioToBp(toDecimal(referencePrice).minus(averageCost), toDecimal(referencePrice))
}

export type MarginTone = 'ok' | 'warn' | 'crit' | 'neutral'

/** Tom do MarginBadge: ≥ limite ok; até 5 pp abaixo warn; abaixo disso crit; sem base neutral. */
export function implicitMarginTone(margin: Bp | null, limit: Bp = LOW_MARGIN_BP): MarginTone {
  if (margin === null) return 'neutral'
  if (margin >= limit) return 'ok'
  if (margin >= limit - MARGIN_WARN_BAND_BP) return 'warn'
  return 'crit'
}
