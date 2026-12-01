import { Decimal } from '../money/decimal'
import { roundToCents, toDecimal, type Cents } from '../money/cents'

/**
 * Custo médio mensal de um cargo + nível: média do custo mensal diluído dos prestadores ATIVOS
 * (regras 10 e 22). Recebe os custos ANUAIS para arredondar uma vez só. `null` = sem base.
 */
export function positionAverageMonthlyCost(annualCosts: readonly Cents[]): Cents | null {
  if (annualCosts.length === 0) return null
  const total = annualCosts.reduce((acc, c) => acc.plus(toDecimal(c)), new Decimal(0))
  return roundToCents(total.div(annualCosts.length).div(12))
}
