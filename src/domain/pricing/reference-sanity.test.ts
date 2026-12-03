import { describe, expect, it } from 'vitest'
import { fiscalYear } from '../fiscal/fiscal-year'
import { bp } from '../money/bp'
import { cents, type Cents } from '../money/cents'
import { referenceAlert } from './reference-sanity'
import type { ItemMonthCost } from './squad-cost'

const month = (m: number, monthlyCents: number | null): ItemMonthCost => ({
  year: fiscalYear(2027),
  month: m as ItemMonthCost['month'],
  monthlyCents: monthlyCents === null ? null : cents(monthlyCents),
  sourceYear: monthlyCents === null ? null : fiscalYear(2027),
})

describe('referenceAlert', () => {
  const ref = (value: number | null) => () => (value === null ? null : (value as Cents))

  it('alerta quando o preço implícito fica > 20% abaixo da referência', () => {
    // 11.600 × 1,5 = 17.400; referência 22.900 → 24% abaixo
    const a = referenceAlert('pos', [month(0, 1_160_000)], bp(5_000), ref(2_290_000))
    expect(a).toMatchObject({ impliedCents: 1_740_000, referenceCents: 2_290_000, deviationBp: 2_402 })
  })

  it('exatamente 20% abaixo não alerta', () => {
    expect(referenceAlert('pos', [month(0, 1_000_000)], bp(0), ref(1_250_000))).toBeNull()
  })

  it('sem referência ou sem custo não alerta', () => {
    expect(referenceAlert('pos', [month(0, 1_000_000)], bp(0), ref(null))).toBeNull()
    expect(referenceAlert('pos', [month(0, null)], bp(0), ref(9_999_999))).toBeNull()
  })

  it('devolve o pior mês', () => {
    const a = referenceAlert('pos', [month(0, 1_000_000), month(1, 500_000)], bp(0), ref(2_000_000))
    expect(a).toMatchObject({ month: 1, deviationBp: 7_500 })
  })
})
