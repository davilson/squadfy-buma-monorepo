import { describe, expect, it } from 'vitest'
import { formatAmount, formatBRL, parseBRL } from './brl'
import { cents } from './cents'

describe('parseBRL', () => {
  it.each([
    ['8.400,00', 840000],
    ['8400', 840000],
    ['8400,5', 840050],
    ['R$ 8.400,00', 840000],
    ['8.400', 840000],
    ['1.234.567,89', 123456789],
    ['8400.50', 840050],
    ['15,5', 1550],
    ['0', 0],
    ['-10,00', -1000],
    ['−10,00', -1000],
    ['  12,00 ', 1200],
  ])('%s → %d', (input, expected) => {
    expect(parseBRL(input)).toBe(expected)
  })

  it.each(['', 'abc', '1,234', '8.40,00', '1.2.3', '12,3,4', '-'])('%s → null', (input) => {
    expect(parseBRL(input)).toBeNull()
  })
})

describe('formatBRL / formatAmount', () => {
  it('formata pt-BR com centavos', () => {
    expect(formatBRL(cents(1160000))).toBe('R$ 11.600,00')
    expect(formatAmount(cents(840000))).toBe('8.400,00')
  })

  it('whole arredonda para reais', () => {
    expect(formatBRL(cents(172199606), { whole: true })).toBe('R$ 1.721.996')
  })

  it('negativo com sinal tipográfico', () => {
    expect(formatBRL(cents(-1050))).toBe('−R$ 10,50')
    expect(formatAmount(cents(-1050))).toBe('−10,50')
  })
})
