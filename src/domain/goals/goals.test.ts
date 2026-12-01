import { describe, expect, it } from 'vitest'
import { fillEvenly } from '../fiscal/monthly-grid'
import { bp } from '../money/bp'
import { cents } from '../money/cents'
import { annualRevenue, DEFAULT_THRESHOLDS, validateGoalPlan, validateThresholds, type GoalThresholds } from './goals'

const t = (patch: Partial<GoalThresholds>): GoalThresholds => ({ ...DEFAULT_THRESHOLDS, ...patch })

describe('metas', () => {
  it('receita anual = soma da grade (R$ 9 mi distribuídos)', () => {
    expect(annualRevenue({ revenue: fillEvenly(cents(900_000_000)) })).toBe(900_000_000)
  })

  it('limites padrão são válidos', () => {
    expect(() => validateThresholds(DEFAULT_THRESHOLDS)).not.toThrow()
  })

  it('Atenção acima de No alvo (margem) → invalid_thresholds', () => {
    expect(() => validateThresholds(t({ margin: { ok: bp(3000), warn: bp(3500) } }))).toThrow(
      expect.objectContaining({ code: 'invalid_thresholds', details: { indicators: ['margin'] } }),
    )
  })

  it('recebimentos: Atenção abaixo de No alvo → inválido', () => {
    expect(() => validateThresholds(t({ overdue: { ok: cents(20_000_000), warn: cents(5_000_000) } }))).toThrow(
      expect.objectContaining({ details: { indicators: ['overdue'] } }),
    )
  })

  it('ocupação aceita até 200%; margem não passa de 100%', () => {
    expect(() => validateThresholds(t({ occupancy: { ok: bp(12_000), warn: bp(9_000) } }))).not.toThrow()
    expect(() => validateThresholds(t({ margin: { ok: bp(12_000), warn: bp(9_000) } }))).toThrow()
  })

  it('receita negativa → validation_error', () => {
    const revenue = fillEvenly(cents(0)).map((v, i) => (i === 3 ? cents(-1) : v)) as unknown as ReturnType<typeof fillEvenly>
    expect(() => validateGoalPlan({ revenue, marginTargetBp: bp(3500), thresholds: DEFAULT_THRESHOLDS })).toThrow(
      expect.objectContaining({ code: 'validation_error' }),
    )
  })
})
