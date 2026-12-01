import { describe, expect, it } from 'vitest'
import { bp } from '../money/bp'
import { cents, type Cents } from '../money/cents'
import { fiscalYear, monthLabel, monthLongLabel } from './fiscal-year'
import { changedFromPrevious, copyGrid, fillEvenly, fillToEnd, grid, sumGrid, toMonthlyGrid } from './monthly-grid'

const g = (...v: number[]) => toMonthlyGrid(v.map((x) => cents(x)))

describe('fiscal year', () => {
  it('valida faixa', () => {
    expect(fiscalYear(2027)).toBe(2027)
    expect(() => fiscalYear(1999)).toThrow(RangeError)
    expect(() => fiscalYear(2027.5)).toThrow(RangeError)
  })

  it('rótulos de mês', () => {
    expect(monthLabel(0, 2027)).toBe('jan/27')
    expect(monthLongLabel(2, 2027)).toBe('março de 2027')
  })
})

describe('monthly grid', () => {
  it('exige 12 posições', () => {
    expect(() => toMonthlyGrid([1, 2, 3])).toThrow(RangeError)
  })

  it('soma o ano', () => {
    expect(sumGrid(grid(() => cents(840000)))).toBe(10080000)
  })

  it('copia com reajuste por célula', () => {
    const copied = copyGrid(grid(() => cents(1555)), bp(600))
    expect(copied.every((v) => v === 1648)).toBe(true)
  })

  it('copia sem reajuste mantém valores', () => {
    const src = g(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12)
    expect(copyGrid(src)).toEqual(src)
  })

  it('fillEvenly distribui o resto nos primeiros meses e soma exato', () => {
    const filled = fillEvenly(cents(100005))
    expect(sumGrid(filled)).toBe(100005)
    // 100.005 = 12 × 8.333 + 9 → os 9 primeiros meses recebem 8.334
    expect(filled[0]).toBe(8334)
    expect(filled[8]).toBe(8334)
    expect(filled[9]).toBe(8333)
  })

  it('fillToEnd copia o mês para os seguintes', () => {
    const src = g(840000, 840000, 900000, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    const out = fillToEnd<Cents>(src, 2)
    expect(out.slice(2).every((v) => v === 900000)).toBe(true)
    expect(out[1]).toBe(840000)
  })

  it('changedFromPrevious marca só mudanças (jan nunca)', () => {
    const src = g(1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 1)
    expect(changedFromPrevious(src)).toEqual([false, false, true, false, false, true, false, false, false, false, false, true])
  })
})
