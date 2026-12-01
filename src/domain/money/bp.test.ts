import { describe, expect, it } from 'vitest'
import { adjustByBp, bp, formatBp, parsePercent, ratioToBp } from './bp'
import { cents } from './cents'
import { Decimal } from './decimal'

describe('bp', () => {
  it('reajuste de 6% sobre R$ 8.400,00 = R$ 8.904,00', () => {
    expect(adjustByBp(cents(840000), bp(600))).toBe(890400)
  })

  it('reajuste arredonda a célula', () => {
    // 15,55 × 1,06 = 16,483 → 16,48
    expect(adjustByBp(cents(1555), bp(600))).toBe(1648)
  })

  it('ratioToBp: 1/3 = 3333 bp; denominador zero = null', () => {
    expect(ratioToBp(new Decimal(1), new Decimal(3))).toBe(3333)
    expect(ratioToBp(new Decimal(1), new Decimal(0))).toBeNull()
  })

  it('parsePercent aceita vírgula, ponto e %', () => {
    expect(parsePercent('35')).toBe(3500)
    expect(parsePercent('35,5')).toBe(3550)
    expect(parsePercent('35.25%')).toBe(3525)
    expect(parsePercent('−12,5')).toBe(-1250)
    expect(parsePercent('1,234')).toBeNull()
    expect(parsePercent('abc')).toBeNull()
  })

  it('formatBp usa 1 casa e sinal de menos tipográfico', () => {
    expect(formatBp(bp(3500))).toBe('35,0%')
    expect(formatBp(bp(-1200))).toBe('−12,0%')
    expect(formatBp(bp(3333), { decimals: 0 })).toBe('33%')
  })
})
