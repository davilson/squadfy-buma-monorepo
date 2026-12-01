import { describe, expect, it } from 'vitest'
import { cents, roundToCents, sumCents, toDecimal } from './cents'
import { Decimal } from './decimal'

describe('cents', () => {
  it('aceita só inteiros seguros', () => {
    expect(cents(840000)).toBe(840000)
    expect(() => cents(1.5)).toThrow(RangeError)
    expect(() => cents(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError)
  })

  it('soma sem float', () => {
    expect(sumCents([cents(10), cents(20), cents(-5)])).toBe(25)
  })

  it('arredonda meio para longe do zero (ROUND do Sheets)', () => {
    expect(roundToCents(new Decimal('2.5'))).toBe(3)
    expect(roundToCents(new Decimal('-2.5'))).toBe(-3)
    expect(roundToCents(new Decimal('2.4999'))).toBe(2)
  })

  it('compõe cálculo em Decimal e arredonda só no fim', () => {
    // 1/3 de R$ 100,00 três vezes: arredondar por passo daria 99,99
    const third = toDecimal(cents(10000)).div(3)
    expect(roundToCents(third.mul(3))).toBe(10000)
  })
})
