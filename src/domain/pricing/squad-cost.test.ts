import { describe, expect, it } from 'vitest'
import { fiscalYear } from '../fiscal/fiscal-year'
import { bp } from '../money/bp'
import { cents, roundToCents, type Cents } from '../money/cents'
import type { SquadItemInput } from './components'
import { period, yearMonth } from './period'
import { nearestYearCost, squadItemCost, yearCostResolver } from './squad-cost'

const item = (over: Partial<SquadItemInput> = {}): SquadItemInput => ({
  id: 'i1',
  kind: 'provider',
  providerId: 'p1',
  positionId: 'pos1',
  dedicationBp: bp(10_000),
  startOffset: 0,
  months: 12,
  ...over,
})

const costs = (entries: Record<string, Record<number, number>>) =>
  new Map(
    Object.entries(entries).map(([k, byYear]) => [
      k,
      new Map(Object.entries(byYear).map(([y, v]) => [Number(y), cents(v)] as [number, Cents])),
    ]),
  )

describe('nearestYearCost', () => {
  const byYear = new Map<number, Cents>([
    [2026, cents(1_000_000)],
    [2027, cents(1_160_000)],
  ])

  it('usa o ano do mês quando existe', () => {
    expect(nearestYearCost(byYear, fiscalYear(2027))).toEqual({ monthlyCents: 1_160_000, sourceYear: 2027 })
  })

  it('sem o ano, usa o último ano anterior (regra 4)', () => {
    expect(nearestYearCost(byYear, fiscalYear(2029))).toEqual({ monthlyCents: 1_160_000, sourceYear: 2027 })
  })

  it('nunca usa ano posterior', () => {
    expect(nearestYearCost(byYear, fiscalYear(2025))).toBeNull()
  })
})

describe('squadItemCost', () => {
  it('pessoa 100% por 12 meses: 12 × custo mensal (caso do prestador: R$ 11.600,00)', () => {
    const r = squadItemCost(item(), period(yearMonth(2027, 0), 12), yearCostResolver(costs({ 'provider:p1': { 2027: 1_160_000 } })))
    expect(roundToCents(r.cost)).toBe(13_920_000)
    expect(r.missing).toBe(false)
    expect(r.fallbackYears).toEqual([])
  })

  it('dedicação parcial sem arredondar por mês (50% de R$ 7.506,25 × 12)', () => {
    const r = squadItemCost(
      item({ dedicationBp: bp(5_000) }),
      period(yearMonth(2027, 0), 12),
      yearCostResolver(costs({ 'provider:p1': { 2027: 750_625 } })),
    )
    // 750.625 × 0,5 × 12 = 4.503.750 (exato, sem arredondar 375.312,5 por mês)
    expect(r.cost.toString()).toBe('4503750')
  })

  it('período que cruza o ano usa o custo de cada ano', () => {
    const r = squadItemCost(
      item({ months: 12 }),
      period(yearMonth(2027, 6), 12),
      yearCostResolver(costs({ 'provider:p1': { 2027: 1_000_000, 2028: 1_100_000 } })),
    )
    expect(roundToCents(r.cost)).toBe(6 * 1_000_000 + 6 * 1_100_000)
    expect(r.fallbackYears).toEqual([])
  })

  it('ano sem custo usa o anterior e registra o fallback', () => {
    const r = squadItemCost(
      item(),
      period(yearMonth(2027, 6), 12),
      yearCostResolver(costs({ 'provider:p1': { 2027: 1_000_000 } })),
    )
    expect(roundToCents(r.cost)).toBe(12 * 1_000_000)
    expect(r.fallbackYears).toEqual([2028])
    expect(r.months[6]).toMatchObject({ year: 2028, sourceYear: 2027 })
  })

  it('sem custo em nenhum ano → missing (meses contam zero)', () => {
    const r = squadItemCost(item({ kind: 'profile', providerId: null, months: 3 }), period(yearMonth(2027, 0), 3), yearCostResolver(costs({})))
    expect(r.missing).toBe(true)
    expect(r.cost.isZero()).toBe(true)
    expect(r.months.every((m) => m.monthlyCents === null)).toBe(true)
  })

  it('perfil genérico e vaga usam a média do cargo', () => {
    const resolve = yearCostResolver(costs({ 'average:pos1': { 2027: 900_000 } }))
    const p = period(yearMonth(2027, 0), 2)
    expect(roundToCents(squadItemCost(item({ kind: 'profile', providerId: null, months: 2 }), p, resolve).cost)).toBe(1_800_000)
    expect(roundToCents(squadItemCost(item({ kind: 'hire', providerId: null, months: 2 }), p, resolve).cost)).toBe(1_800_000)
  })

  it('item começando no meio do período', () => {
    const r = squadItemCost(
      item({ startOffset: 3, months: 2 }),
      period(yearMonth(2027, 0), 6),
      yearCostResolver(costs({ 'provider:p1': { 2027: 100_000 } })),
    )
    expect(r.months.map((m) => m.month)).toEqual([3, 4])
    expect(roundToCents(r.cost)).toBe(200_000)
  })
})
