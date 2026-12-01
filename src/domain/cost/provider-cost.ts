import { MONTH_INDEXES, type MonthIndex } from '../fiscal/fiscal-year'
import { grid, type MonthlyGrid } from '../fiscal/monthly-grid'
import { Decimal } from '../money/decimal'
import { cents, roundToCents, sumCents, toDecimal, type Cents } from '../money/cents'
import { DomainError } from '../shared/errors'
import { HOURS_PER_MONTH } from './constants'

/** Plano anual do prestador (PJ): contrato por mês e itens vinculados em cada mês. */
export interface ProviderYearPlan {
  contract: MonthlyGrid<Cents>
  items: MonthlyGrid<readonly string[]>
}

/** Preço por pessoa de um item num mês; `null` = item sem preço naquele mês. */
export type ItemPriceLookup = (itemId: string, month: MonthIndex) => Cents | null

export interface ProviderYearCost {
  contractAnnual: Cents
  /** 13ª nota = contrato de dezembro (decisão D3). */
  thirteenth: Cents
  itemsByMonth: MonthlyGrid<Cents>
  itemsAnnual: Cents
  annual: Cents
  /** Custo mensal diluído = anual ÷ 12 (usado em precificação e rateio). */
  monthly: Cents
  /** Custo/hora = anual ÷ 12 ÷ 160, arredondado só no fim. */
  hourly: Cents
}

/**
 * Custo do prestador no ano fiscal (context.md regra 7; BUSINESS_LOGIC §1 revisado):
 *   anual = Σ contrato + contrato[dez] + Σ_m Σ_item preço[item][m]
 *   mensal = anual ÷ 12 · hora = mensal ÷ 160
 * Item vinculado sem preço no mês → `item_not_priced`.
 */
export function providerYearCost(plan: ProviderYearPlan, price: ItemPriceLookup): ProviderYearCost {
  const contractAnnual = sumCents(plan.contract)
  const thirteenth = plan.contract[11]
  const itemsByMonth = grid((m) =>
    sumCents(
      plan.items[m].map((itemId) => {
        const p = price(itemId, m)
        if (p === null) throw new DomainError('item_not_priced', 'item has no price in month', { itemId, month: m })
        return p
      }),
    ),
  )
  const itemsAnnual = sumCents(itemsByMonth)
  const annual = cents(contractAnnual + thirteenth + itemsAnnual)
  const monthlyExact = toDecimal(annual).div(MONTH_INDEXES.length)
  return {
    contractAnnual,
    thirteenth,
    itemsByMonth,
    itemsAnnual,
    annual,
    monthly: roundToCents(monthlyExact),
    hourly: roundToCents(monthlyExact.div(HOURS_PER_MONTH)),
  }
}

/** Custo mensal diluído sem arredondar (para médias). */
export function monthlyExact(annual: Cents): Decimal {
  return toDecimal(annual).div(MONTH_INDEXES.length)
}
