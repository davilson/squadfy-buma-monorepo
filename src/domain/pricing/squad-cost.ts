import type { FiscalYear } from '../fiscal/fiscal-year'
import { BP_PER_UNIT } from '../money/bp'
import { toDecimal, type Cents } from '../money/cents'
import { Decimal } from '../money/decimal'
import { costKeyOf, type SquadItemInput } from './components'
import { itemMonths, type YearMonth } from './period'

/** Custo mensal diluído usado num mês e o ano fiscal de onde ele veio (fallback quando difere). */
export interface MonthCost {
  readonly monthlyCents: Cents
  readonly sourceYear: FiscalYear
}

/** Resolve o custo mensal de um item num mês; `null` = sem custo (`cost_not_available`). */
export type ItemCostResolver = (item: SquadItemInput, ym: YearMonth) => MonthCost | null

/**
 * Regra 4: usa o custo do ano do mês; sem custo nesse ano, o do último ano **anterior** com custo.
 * Anos posteriores nunca são usados.
 */
export function nearestYearCost(byYear: ReadonlyMap<number, Cents>, year: FiscalYear): MonthCost | null {
  let best: number | null = null
  for (const y of byYear.keys()) if (y <= year && (best === null || y > best)) best = y
  if (best === null) return null
  return { monthlyCents: byYear.get(best) as Cents, sourceYear: best as FiscalYear }
}

/** Resolver a partir dos custos por ano de cada chave (`costKeyOf`), carregados no servidor. */
export function yearCostResolver(costsByKey: ReadonlyMap<string, ReadonlyMap<number, Cents>>): ItemCostResolver {
  return (item, ym) => {
    const byYear = costsByKey.get(costKeyOf(item))
    return byYear ? nearestYearCost(byYear, ym.year) : null
  }
}

export interface ItemMonthCost extends YearMonth {
  /** `null` quando o mês não tem custo. */
  readonly monthlyCents: Cents | null
  readonly sourceYear: FiscalYear | null
}

export interface SquadItemCost {
  readonly itemId: string
  /** Σ custo mensal × dedicação, sem arredondar. Meses sem custo contam zero. */
  readonly cost: Decimal
  readonly months: readonly ItemMonthCost[]
  /** Anos do período que usaram o custo de um ano anterior. */
  readonly fallbackYears: readonly FiscalYear[]
  /** Algum mês sem custo → envio bloqueado (regra 4). */
  readonly missing: boolean
}

/** Custo de um item do Squad (context regra 3): Σ_meses custoMensal(ano do mês) × dedicação. */
export function squadItemCost(item: SquadItemInput, proposalPeriod: readonly YearMonth[], resolve: ItemCostResolver): SquadItemCost {
  const covered = itemMonths(proposalPeriod, item.startOffset, item.months)
  const dedication = new Decimal(item.dedicationBp).div(BP_PER_UNIT)
  let cost = new Decimal(0)
  const fallback = new Set<FiscalYear>()
  let missing = false
  const months = covered.map((ym): ItemMonthCost => {
    const c = resolve(item, ym)
    if (!c) {
      missing = true
      return { ...ym, monthlyCents: null, sourceYear: null }
    }
    if (c.sourceYear !== ym.year) fallback.add(ym.year)
    cost = cost.plus(toDecimal(c.monthlyCents).mul(dedication))
    return { ...ym, monthlyCents: c.monthlyCents, sourceYear: c.sourceYear }
  })
  return { itemId: item.id, cost, months, fallbackYears: [...fallback].sort((a, b) => a - b), missing }
}
