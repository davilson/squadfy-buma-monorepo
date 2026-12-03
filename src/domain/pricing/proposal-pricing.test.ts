import { describe, expect, it } from 'vitest'
import { bp } from '../money/bp'
import { cents, type Cents } from '../money/cents'
import { NO_DISCOUNT, type ComponentInput, type SquadItemInput } from './components'
import { period, yearMonth } from './period'
import { proposalPricing, type PricingContext } from './proposal-pricing'
import { yearCostResolver } from './squad-cost'

const p12 = period(yearMonth(2027, 0), 12)

const squad = (items: SquadItemInput[], over: Partial<ComponentInput> = {}): ComponentInput => ({
  kind: 'squad',
  markupBp: bp(5_000),
  taxRateBp: bp(2_000),
  discount: NO_DISCOUNT,
  squadItems: items,
  directCosts: [],
  ...over,
})

const person = (id: string, providerId: string, over: Partial<SquadItemInput> = {}): SquadItemInput => ({
  id,
  kind: 'provider',
  providerId,
  positionId: 'pos-dev',
  dedicationBp: bp(10_000),
  startOffset: 0,
  months: 12,
  ...over,
})

const ctx = (costs: Record<string, number>, over: Partial<PricingContext> = {}): PricingContext => ({
  period: p12,
  resolveCost: yearCostResolver(
    new Map(Object.entries(costs).map(([k, v]) => [k, new Map<number, Cents>([[2027, cents(v)]])])),
  ),
  marginTargetBp: bp(3_500),
  ...over,
})

describe('proposalPricing', () => {
  it('três leituras de margem: markup 50% = 33,3% s/ sem imposto e 26,7% s/ contrato', () => {
    const r = proposalPricing({ components: [squad([person('i1', 'p1')])] }, ctx({ 'provider:p1': 1_160_000 }))
    expect(r.totals.costCents).toBe(13_920_000)
    expect(r.totals.netCents).toBe(20_880_000)
    expect(r.totals.grossCents).toBe(26_100_000)
    expect(r.marginOnNetBp).toBe(3_333)
    expect(r.marginOnGrossBp).toBe(2_667)
    expect(r.effectiveMarkupBp).toBe(5_000)
    expect(r.targetGapBp).toBe(-167)
    expect(r.alerts).toContainEqual({ code: 'below_target', gapBp: -167 })
  })

  it('meta atingida: sem alerta de meta', () => {
    const r = proposalPricing(
      { components: [squad([person('i1', 'p1')], { markupBp: bp(6_000) })] },
      ctx({ 'provider:p1': 1_000_000 }),
    )
    expect(r.marginOnNetBp).toBe(3_750)
    expect(r.alerts.some((a) => a.code === 'below_target')).toBe(false)
  })

  it('BU sem meta → alerta no_target e sem distância', () => {
    const r = proposalPricing({ components: [squad([person('i1', 'p1')])] }, ctx({ 'provider:p1': 1_000_000 }, { marginTargetBp: null }))
    expect(r.targetGapBp).toBeNull()
    expect(r.alerts).toContainEqual({ code: 'no_target' })
  })

  it('componentes com markups diferentes: markup efetivo e custos diretos', () => {
    const infra: ComponentInput = {
      kind: 'infra',
      markupBp: bp(2_000),
      taxRateBp: bp(2_000),
      discount: NO_DISCOUNT,
      squadItems: [],
      directCosts: [{ id: 'd1', description: 'Servidores', amountCents: cents(100_000), recurrence: 'monthly' }],
    }
    const r = proposalPricing({ components: [squad([person('i1', 'p1')]), infra] }, ctx({ 'provider:p1': 1_000_000 }))
    const i = r.components.find((c) => c.kind === 'infra')
    expect(i?.directCostCents).toBe(1_200_000)
    expect(i?.netCents).toBe(1_440_000)
    // lucro = 6.000.000 + 240.000 sobre custo 13.200.000
    expect(r.effectiveMarkupBp).toBe(4_727)
  })

  it('custo de pessoa ausente → alerta cost_not_available', () => {
    const r = proposalPricing({ components: [squad([person('i1', 'p1'), person('i2', 'p2')])] }, ctx({ 'provider:p1': 1_000_000 }))
    expect(r.alerts).toContainEqual({ code: 'cost_not_available', itemIds: ['i2'] })
    expect(r.components[0]?.items[1]?.missing).toBe(true)
  })

  it('fallback de ano → alerta cost_fallback com os anos', () => {
    const p = period(yearMonth(2027, 6), 12)
    const r = proposalPricing({ components: [squad([person('i1', 'p1')])] }, ctx({ 'provider:p1': 1_000_000 }, { period: p }))
    expect(r.alerts).toContainEqual({ code: 'cost_fallback', itemIds: ['i1'], years: [2028] })
  })

  it('alerta de referência só com lookup (actor com person.salary.view)', () => {
    const scenario = { components: [squad([person('i1', 'p1')])] }
    const without = proposalPricing(scenario, ctx({ 'provider:p1': 1_000_000 }))
    expect(without.components[0]?.items[0]?.referenceAlert).toBeNull()
    expect(without.alerts.some((a) => a.code === 'below_reference')).toBe(false)
    const withRef = proposalPricing(scenario, ctx({ 'provider:p1': 1_000_000 }, { referencePrice: () => cents(5_000_000) }))
    expect(withRef.alerts).toContainEqual({ code: 'below_reference', itemIds: ['i1'] })
  })

  it('FTE em centésimos', () => {
    const r = proposalPricing(
      { components: [squad([person('i1', 'p1'), person('i2', 'p1', { dedicationBp: bp(2_500) })])] },
      ctx({ 'provider:p1': 1_000_000 }),
    )
    expect(r.fteHundredths).toBe(125)
  })

  it('componente repetido é inválido', () => {
    expect(() => proposalPricing({ components: [squad([]), squad([])] }, ctx({}))).toThrow(
      expect.objectContaining({ code: 'validation_error' }),
    )
  })

  it('cenário vazio: tudo zero, margens nulas', () => {
    const r = proposalPricing({ components: [] }, ctx({}))
    expect(r.totals.grossCents).toBe(0)
    expect(r.marginOnNetBp).toBeNull()
  })
})
