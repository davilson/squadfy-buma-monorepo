import { BP_PER_UNIT } from '../money/bp'
import { Decimal } from '../money/decimal'
import type { SquadItemInput } from './components'

/**
 * FTE do cenário = Σ (dedicação × meses) ÷ duração da proposta, em **centésimos** (3,25 FTE → 325),
 * arredondado no fim. Formatar com 2 casas na borda da UI (content-guidelines).
 */
export function scenarioFteHundredths(items: readonly Pick<SquadItemInput, 'dedicationBp' | 'months'>[], durationMonths: number): number {
  if (durationMonths <= 0) return 0
  const total = items.reduce((acc, i) => acc.plus(new Decimal(i.dedicationBp).mul(i.months)), new Decimal(0))
  return total.div(durationMonths).div(BP_PER_UNIT).mul(100).toDecimalPlaces(0).toNumber()
}
