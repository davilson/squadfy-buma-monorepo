import { describe, expect, it } from 'vitest'
import { bp } from '../money/bp'
import { cents, roundToCents } from '../money/cents'
import { Decimal } from '../money/decimal'
import { DomainError } from '../shared/errors'
import { componentCascade, directCostTotal, sumCascades } from './component-pricing'
import { NO_DISCOUNT } from './components'

const rates = { markupBp: bp(5_000), taxRateBp: bp(2_000), discount: NO_DISCOUNT }

describe('componentCascade', () => {
  it('custo → markup → sem imposto → gross-up (Squad MyBar)', () => {
    const c = componentCascade(new Decimal(86_192_750), rates)
    expect(c.grossBeforeDiscount.toString()).toBe('129289125')
    expect(c.net.toString()).toBe('129289125')
    expect(c.gross.toString()).toBe('161611406.25')
    expect(roundToCents(c.tax)).toBe(32_322_281)
    expect(c.profit.toString()).toBe('43096375')
  })

  it('D4: desconto em % incide antes do gross-up', () => {
    const c = componentCascade(new Decimal(1_000_000), { ...rates, discount: { kind: 'bp', value: bp(1_000) } })
    // bruto 1.500.000 − 10% = 1.350.000 sem imposto; contrato = 1.350.000 ÷ 0,8
    expect(c.discount.toString()).toBe('150000')
    expect(c.net.toString()).toBe('1350000')
    expect(c.gross.toString()).toBe('1687500')
    expect(c.profit.toString()).toBe('350000')
  })

  it('desconto em R$', () => {
    const c = componentCascade(new Decimal(1_000_000), { ...rates, discount: { kind: 'cents', value: cents(100_000) } })
    expect(c.net.toString()).toBe('1400000')
  })

  it('desconto maior que o valor sem imposto → discount_exceeds_value', () => {
    expect(() => componentCascade(new Decimal(100), { ...rates, discount: { kind: 'cents', value: cents(151) } })).toThrow(
      expect.objectContaining({ code: 'discount_exceeds_value' }),
    )
  })

  it('alíquota fora de [0, 100%) → invalid_tax_rate', () => {
    expect(() => componentCascade(new Decimal(100), { ...rates, taxRateBp: bp(10_000) })).toThrow(
      expect.objectContaining({ code: 'invalid_tax_rate' }),
    )
    expect(() => componentCascade(new Decimal(100), { ...rates, taxRateBp: bp(-1) })).toThrow(DomainError)
  })

  it('markup negativo é inválido', () => {
    expect(() => componentCascade(new Decimal(100), { ...rates, markupBp: bp(-1) })).toThrow(DomainError)
  })

  it('alíquota zero: contrato = sem imposto', () => {
    const c = componentCascade(new Decimal(1_000), { ...rates, taxRateBp: bp(0) })
    expect(c.gross.toString()).toBe('1500')
    expect(c.tax.isZero()).toBe(true)
  })

  it('custo zero não divide por zero', () => {
    const c = componentCascade(new Decimal(0), rates)
    expect(c.gross.isZero()).toBe(true)
  })
})

describe('directCostTotal', () => {
  it('mensal multiplica pela duração; único não', () => {
    const base = { id: 'd', description: 'Servidores', amountCents: cents(470_592) }
    expect(directCostTotal({ ...base, recurrence: 'monthly' }, 12).toString()).toBe('5647104')
    expect(directCostTotal({ ...base, recurrence: 'one_time' }, 12).toString()).toBe('470592')
  })
})

describe('sumCascades', () => {
  it('soma exata dos componentes', () => {
    const a = componentCascade(new Decimal(86_192_750), rates)
    const b = componentCascade(new Decimal(5_647_100), rates)
    const t = sumCascades([a, b])
    expect(t.gross.toString()).toBe('172199718.75')
    expect(t.net.toString()).toBe('137759775')
  })
})
