import { describe, expect, it } from 'vitest'
import { bp } from '../money/bp'
import { cents, type Cents } from '../money/cents'
import { NO_DISCOUNT, type ScenarioInput } from '../pricing/components'
import { period, yearMonth } from '../pricing/period'
import { proposalPricing } from '../pricing/proposal-pricing'
import { CURRENT_ROUNDING_POLICY } from '../pricing/rounding'
import { yearCostResolver } from '../pricing/squad-cost'
import { recalculateFromSnapshot, snapshotCostsOf, type VersionSnapshot } from './snapshot'

const p = period(yearMonth(2027, 6), 12) // cruza 2027 → 2028 (com fallback em 2028)

const scenario: ScenarioInput = {
  components: [
    {
      kind: 'squad',
      markupBp: bp(5_000),
      taxRateBp: bp(2_000),
      discount: { kind: 'bp', value: bp(500) },
      squadItems: [
        { id: 'i1', kind: 'provider', providerId: 'p1', positionId: 'pos-tl', dedicationBp: bp(10_000), startOffset: 0, months: 12 },
        { id: 'i2', kind: 'profile', providerId: null, positionId: 'pos-dev', dedicationBp: bp(5_000), startOffset: 2, months: 6 },
      ],
      directCosts: [],
    },
    {
      kind: 'infra',
      markupBp: bp(3_000),
      taxRateBp: bp(2_000),
      discount: NO_DISCOUNT,
      squadItems: [],
      directCosts: [{ id: 'd1', description: 'AWS', amountCents: cents(470_592), recurrence: 'monthly' }],
    },
  ],
}

const liveCosts = new Map<string, Map<number, Cents>>([
  ['provider:p1', new Map([[2027, cents(1_160_000)]])],
  ['average:pos-dev', new Map([[2027, cents(912_345)], [2028, cents(950_001)]])],
])
const reference = () => cents(9_000_000)

describe('snapshot da versão', () => {
  const live = proposalPricing(scenario, {
    period: p,
    resolveCost: yearCostResolver(liveCosts),
    marginTargetBp: bp(3_500),
    referencePrice: reference,
  })

  const snapshot: VersionSnapshot = {
    referenceDate: '2026-12-03',
    rounding: CURRENT_ROUNDING_POLICY,
    marginTarget: { buId: 'bu', fiscalYear: 2027, revision: 1, bp: bp(3_500) },
    defaults: { fiscalYear: 2027, revision: 1 },
    referenceTable: [{ fiscalYear: 2027, revision: 2 }],
    referencePrices: p.flatMap((ym) =>
      ['pos-tl', 'pos-dev'].map((positionId) => ({ ...ym, positionId, cents: reference() })),
    ),
    scenarios: [
      {
        scenarioId: 's1',
        costs: snapshotCostsOf(scenario, live, (item) =>
          item.kind === 'provider'
            ? { kind: 'provider', providerId: item.providerId ?? '', planRevision: 3 }
            : { kind: 'average', positionId: item.positionId, providerCount: 2 },
        ),
        result: live,
      },
    ],
  }

  it('recalcular do snapshot dá exatamente o resultado gravado (regra crítica 8)', () => {
    expect(recalculateFromSnapshot(scenario, snapshot, 's1', p, true)).toEqual(live)
  })

  it('mesmo resultado depois que o cadastro muda (custo congelado)', () => {
    liveCosts.set('provider:p1', new Map([[2027, cents(2_000_000)]]))
    expect(recalculateFromSnapshot(scenario, snapshot, 's1', p, true)).toEqual(live)
  })

  it('guarda origem e ano de cada mês (fallback 2028 → 2027 da pessoa nomeada)', () => {
    const c = snapshot.scenarios[0]?.costs.find((x) => x.itemId === 'i1')
    expect(c?.source).toEqual({ kind: 'provider', providerId: 'p1', planRevision: 3 })
    expect(c?.months.find((m) => m.year === 2028)).toMatchObject({ sourceYear: 2027, monthlyCents: 1_160_000 })
  })

  it('sem referência (actor sem person.salary.view): mesmo valor, sem alerta de referência', () => {
    const r = recalculateFromSnapshot(scenario, snapshot, 's1', p, false)
    expect(r.totals).toEqual(live.totals)
    expect(r.alerts.some((a) => a.code === 'below_reference')).toBe(false)
  })
})
