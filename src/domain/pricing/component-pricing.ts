import { BP_PER_UNIT } from '../money/bp'
import { toDecimal } from '../money/cents'
import { Decimal } from '../money/decimal'
import { DomainError } from '../shared/errors'
import type { ComponentInput, DirectCostInput, Discount } from './components'

/** Cascata exata (sem arredondar) de um componente — context regra 6. */
export interface ExactCascade {
  readonly cost: Decimal
  /** custo × (1 + markup) */
  readonly grossBeforeDiscount: Decimal
  readonly discount: Decimal
  /** Valor sem imposto = bruto − desconto. */
  readonly net: Decimal
  /** Valor do contrato = sem imposto ÷ (1 − alíquota) (gross-up). */
  readonly gross: Decimal
  readonly tax: Decimal
  /** Lucro bruto = sem imposto − custo. */
  readonly profit: Decimal
}

/** Custo direto: mensal × meses da proposta; único = valor (context regra 5). */
export function directCostTotal(cost: DirectCostInput, durationMonths: number): Decimal {
  const amount = toDecimal(cost.amountCents)
  return cost.recurrence === 'monthly' ? amount.mul(durationMonths) : amount
}

export function validateComponentRates(c: Pick<ComponentInput, 'markupBp' | 'taxRateBp' | 'discount'>): void {
  if (c.taxRateBp < 0 || c.taxRateBp >= BP_PER_UNIT) {
    throw new DomainError('invalid_tax_rate', 'tax rate must be in [0, 100%)', { taxRateBp: c.taxRateBp })
  }
  if (c.markupBp < 0) throw new DomainError('validation_error', 'markup must be >= 0', { markupBp: c.markupBp })
  if (c.discount.value < 0) throw new DomainError('validation_error', 'discount must be >= 0')
}

function discountValue(discount: Discount, grossBeforeDiscount: Decimal): Decimal {
  return discount.kind === 'bp'
    ? grossBeforeDiscount.mul(discount.value).div(BP_PER_UNIT)
    : toDecimal(discount.value)
}

/**
 * D4 (01/12/2026): desconto **antes** do gross-up.
 *   bruto = custo × (1 + markup) · semImposto = bruto − desconto
 *   contrato = semImposto ÷ (1 − alíquota) · imposto = contrato − semImposto · lucro = semImposto − custo
 */
export function componentCascade(
  cost: Decimal,
  rates: Pick<ComponentInput, 'markupBp' | 'taxRateBp' | 'discount'>,
): ExactCascade {
  validateComponentRates(rates)
  const grossBeforeDiscount = cost.mul(BP_PER_UNIT + rates.markupBp).div(BP_PER_UNIT)
  const discount = discountValue(rates.discount, grossBeforeDiscount)
  if (discount.gt(grossBeforeDiscount)) {
    throw new DomainError('discount_exceeds_value', 'discount greater than value before tax')
  }
  const net = grossBeforeDiscount.minus(discount)
  const gross = net.mul(BP_PER_UNIT).div(BP_PER_UNIT - rates.taxRateBp)
  return { cost, grossBeforeDiscount, discount, net, gross, tax: gross.minus(net), profit: net.minus(cost) }
}

export function sumCascades(cascades: readonly ExactCascade[]): ExactCascade {
  const zero = new Decimal(0)
  const sum = (pick: (c: ExactCascade) => Decimal) => cascades.reduce((acc, c) => acc.plus(pick(c)), zero)
  return {
    cost: sum((c) => c.cost),
    grossBeforeDiscount: sum((c) => c.grossBeforeDiscount),
    discount: sum((c) => c.discount),
    net: sum((c) => c.net),
    gross: sum((c) => c.gross),
    tax: sum((c) => c.tax),
    profit: sum((c) => c.profit),
  }
}
