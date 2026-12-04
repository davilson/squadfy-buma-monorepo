import { describe, expect, it } from 'vitest'
import { bp } from '../money/bp'
import { Decimal } from '../money/decimal'
import { componentCascade, sumCascades } from './component-pricing'
import { NO_DISCOUNT } from './components'
import { roundCascade, roundTotals } from './rounding'

const rates = { markupBp: bp(5_000), taxRateBp: bp(2_000), discount: NO_DISCOUNT }
const a = componentCascade(new Decimal(86_192_750), rates) // contrato 161.611.406,25
const b = componentCascade(new Decimal(5_647_100), rates) // contrato 10.588.312,5
const total = sumCascades([a, b]) // 172.199.718,75

describe('rounding', () => {
  it('meio para longe do zero, como o ROUND do Sheets', () => {
    expect(roundCascade(b).grossCents).toBe(10_588_313)
  })

  it('per_value: total vem do exato (pode diferir 1 centavo da soma dos arredondados)', () => {
    const t = roundTotals([a, b], total, 'per_value')
    expect(t.grossCents).toBe(172_199_719)
    expect(roundCascade(a).grossCents + roundCascade(b).grossCents).toBe(172_199_719)
  })

  it('per_component: total = soma dos arredondados', () => {
    const t = roundTotals([a, b], total, 'per_component')
    expect(t.grossCents).toBe(roundCascade(a).grossCents + roundCascade(b).grossCents)
    expect(t.taxCents).toBe(roundCascade(a).taxCents + roundCascade(b).taxCents)
  })

  it('markup arredondado = bruto − custo', () => {
    expect(roundCascade(a).markupCents).toBe(43_096_375)
  })
})
