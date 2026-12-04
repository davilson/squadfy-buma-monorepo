import { describe, expect, it } from 'vitest'
import { bp } from '../money/bp'
import { cents, type Cents } from '../money/cents'
import { NO_DISCOUNT, type ComponentInput } from '../pricing/components'
import { period, yearMonth } from '../pricing/period'
import { proposalPricing } from '../pricing/proposal-pricing'
import { yearCostResolver } from '../pricing/squad-cost'
import { renewalDelta } from './renewal'
import { assertSubmittable, submissionBlockers, type SubmissionInput } from './submission'

const priced = (components: ComponentInput[], costs: Record<string, number> = {}) =>
  proposalPricing(
    { components },
    {
      period: period(yearMonth(2027, 0), 12),
      resolveCost: yearCostResolver(new Map(Object.entries(costs).map(([k, v]) => [k, new Map<number, Cents>([[2027, cents(v)]])]))),
      marginTargetBp: bp(3_500),
    },
  )

const infra = (amount: number): ComponentInput => ({
  kind: 'infra',
  markupBp: bp(5_000),
  taxRateBp: bp(2_000),
  discount: NO_DISCOUNT,
  squadItems: [],
  directCosts: [{ id: 'd', description: 'Servidores', amountCents: cents(amount), recurrence: 'one_time' }],
})

const ok = (over: Partial<SubmissionInput> = {}): SubmissionInput => ({
  primary: priced([infra(100_000)]),
  clientActive: true,
  winProbabilityBp: bp(6_000),
  validUntil: new Date('2026-12-18T00:00:00Z'),
  renewal: null,
  decreaseReason: null,
  ...over,
})

describe('submissionBlockers', () => {
  it('proposta completa não tem bloqueios', () => {
    expect(submissionBlockers(ok())).toEqual([])
    expect(() => assertSubmittable(ok())).not.toThrow()
  })

  it('sem nenhum custo', () => {
    expect(submissionBlockers(ok({ primary: priced([infra(0)]) }))).toContainEqual({ code: 'no_cost' })
  })

  it('item sem custo bloqueia com a contagem', () => {
    const squad: ComponentInput = {
      ...infra(0),
      kind: 'squad',
      directCosts: [],
      squadItems: [
        { id: 'i1', kind: 'profile', providerId: null, positionId: 'pos', dedicationBp: bp(10_000), startOffset: 0, months: 12 },
        { id: 'i2', kind: 'hire', providerId: null, positionId: 'pos', dedicationBp: bp(10_000), startOffset: 0, months: 12 },
      ],
    }
    expect(submissionBlockers(ok({ primary: priced([squad]) }))).toContainEqual({ code: 'cost_not_available', itemCount: 2 })
  })

  it('cliente inativo, probabilidade e validade vazias', () => {
    const b = submissionBlockers(ok({ clientActive: false, winProbabilityBp: null, validUntil: null }))
    expect(b.map((x) => x.code)).toEqual(['client_inactive', 'probability_missing', 'validity_missing'])
  })

  it('renovação com valor menor exige motivo', () => {
    const renewal = renewalDelta(cents(100), cents(200))
    expect(submissionBlockers(ok({ renewal }))).toContainEqual({ code: 'decrease_reason_missing' })
    expect(submissionBlockers(ok({ renewal, decreaseReason: 'Time menor' }))).toEqual([])
  })

  it('assertSubmittable lança submission_blocked com os códigos', () => {
    expect(() => assertSubmittable(ok({ validUntil: null }))).toThrow(
      expect.objectContaining({ code: 'submission_blocked', details: { blockers: ['validity_missing'] } }),
    )
  })
})
