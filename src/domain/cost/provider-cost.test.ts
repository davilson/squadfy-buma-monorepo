import { describe, expect, it } from 'vitest'
import { PROVIDER_COST_REFERENCE as REF } from '../../../tests/fixtures/reference/provider-cost'
import { grid } from '../fiscal/monthly-grid'
import { cents } from '../money/cents'
import { providerYearCost } from './provider-cost'

const priceOf = (id: string) => REF.items.find((i) => i.id === id)?.monthly ?? null

describe('providerYearCost', () => {
  it('caso de referência da planilha: R$ 11.600,00/mês e R$ 72,50/h', () => {
    const cost = providerYearCost(
      { contract: grid(() => cents(REF.contractMonthly)), items: grid(() => REF.items.map((i) => i.id)) },
      (id) => {
        const p = priceOf(id)
        return p === null ? null : cents(p)
      },
    )
    expect(cost).toMatchObject(REF.expected)
  })

  it('13ª nota = contrato de dezembro (aumento a partir de março)', () => {
    const contract = grid((m) => cents(m >= 2 ? 900_000 : 840_000))
    const cost = providerYearCost({ contract, items: grid(() => []) }, () => null)
    expect(cost.contractAnnual).toBe(2 * 840_000 + 10 * 900_000)
    expect(cost.thirteenth).toBe(900_000)
  })

  it('itens mudam mês a mês e custam por pessoa (Figma só em jan e fev)', () => {
    const items = grid((m) => (m < 2 ? ['figma', 'slack'] : ['slack']))
    const price = (id: string) => cents(id === 'figma' ? 1_500 : 4_500)
    const cost = providerYearCost({ contract: grid(() => cents(0)), items }, price)
    expect(cost.itemsByMonth[0]).toBe(6_000)
    expect(cost.itemsByMonth[5]).toBe(4_500)
    expect(cost.itemsAnnual).toBe(2 * 1_500 + 12 * 4_500)
  })

  it('arredonda só no fim (anual não divisível por 12)', () => {
    // anual = 13 × 100,01 = 1.300,13 → mensal 108,344… → 108,34; hora 0,677… → 0,68
    const cost = providerYearCost({ contract: grid(() => cents(10_001)), items: grid(() => []) }, () => null)
    expect(cost.annual).toBe(130_013)
    expect(cost.monthly).toBe(10_834)
    expect(cost.hourly).toBe(68)
  })

  it('item vinculado sem preço no mês → item_not_priced', () => {
    const items = grid((m) => (m === 3 ? ['figma'] : []))
    expect(() => providerYearCost({ contract: grid(() => cents(0)), items }, () => null)).toThrow(
      expect.objectContaining({ code: 'item_not_priced', details: { itemId: 'figma', month: 3 } }),
    )
  })
})
