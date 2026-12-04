import { describe, expect, it } from 'vitest'
import { DomainError } from '../shared/errors'
import { addMonths, clampItemToPeriod, itemMonths, period, periodLabel, yearMonth, yearsOf } from './period'

describe('period', () => {
  it('12 meses a partir de jan/27', () => {
    const p = period(yearMonth(2027, 0), 12)
    expect(p).toHaveLength(12)
    expect(p[11]).toEqual({ year: 2027, month: 11 })
    expect(periodLabel(p)).toBe('jan/27 a dez/27')
  })

  it('atravessa o ano fiscal (jul/27 a jun/28)', () => {
    const p = period(yearMonth(2027, 6), 12)
    expect(p[6]).toEqual({ year: 2028, month: 0 })
    expect(yearsOf(p)).toEqual([2027, 2028])
    expect(periodLabel(p)).toBe('jul/27 a jun/28')
  })

  it('rejeita duração fora de 1–60', () => {
    expect(() => period(yearMonth(2027, 0), 0)).toThrow(DomainError)
    expect(() => period(yearMonth(2027, 0), 61)).toThrow(DomainError)
  })

  it('addMonths volta para trás', () => {
    expect(addMonths(yearMonth(2027, 0), -1)).toEqual({ year: 2026, month: 11 })
  })
})

describe('itemMonths', () => {
  const p = period(yearMonth(2027, 0), 6)

  it('recorta o período do item', () => {
    expect(itemMonths(p, 2, 3).map((m) => m.month)).toEqual([2, 3, 4])
  })

  it('item que passa do fim → item_outside_period', () => {
    expect(() => itemMonths(p, 4, 3)).toThrow(expect.objectContaining({ code: 'item_outside_period' }))
  })

  it('rejeita meses < 1 ou início negativo', () => {
    expect(() => itemMonths(p, -1, 2)).toThrow(DomainError)
    expect(() => itemMonths(p, 0, 0)).toThrow(DomainError)
  })

  it('clampItemToPeriod corta para caber (D8)', () => {
    expect(clampItemToPeriod(2, 10, 6)).toEqual({ startOffset: 2, months: 4 })
    expect(clampItemToPeriod(8, 3, 6)).toEqual({ startOffset: 5, months: 1 })
    expect(clampItemToPeriod(0, 12, 12)).toEqual({ startOffset: 0, months: 12 })
  })
})
