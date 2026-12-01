import { sumGrid, type MonthlyGrid } from '../fiscal/monthly-grid'
import { bp, type Bp } from '../money/bp'
import { cents, type Cents } from '../money/cents'
import { DomainError } from '../shared/errors'

/** Indicadores do semáforo da Saúde da BU (dashboard-saude-bu.md). */
export const BP_INDICATORS = ['margin', 'occupancy', 'revenue'] as const
export type BpIndicator = (typeof BP_INDICATORS)[number]

/** "No alvo" e "Atenção"; "Crítico" é derivado (abaixo/acima de Atenção). */
export interface BpThreshold {
  ok: Bp
  warn: Bp
}
export interface CentsThreshold {
  ok: Cents
  warn: Cents
}

export interface GoalThresholds {
  margin: BpThreshold
  occupancy: BpThreshold
  revenue: BpThreshold
  /** Recebimentos em atraso: quanto MENOR, melhor. */
  overdue: CentsThreshold
}

/**
 * Meta da BU no ano fiscal. Receita medida sobre o **valor sem imposto** (decisão 01/12/2026);
 * margem comparada à margem sobre o valor sem imposto.
 */
export interface GoalPlan {
  revenue: MonthlyGrid<Cents>
  marginTargetBp: Bp
  thresholds: GoalThresholds
}

/** Ponto de partida de um ano sem metas; o usuário ajusta antes de salvar. */
export const DEFAULT_THRESHOLDS: GoalThresholds = {
  margin: { ok: bp(3500), warn: bp(3000) },
  occupancy: { ok: bp(8000), warn: bp(7000) },
  revenue: { ok: bp(9000), warn: bp(7500) },
  overdue: { ok: cents(5_000_000), warn: cents(20_000_000) },
}

export function annualRevenue(plan: Pick<GoalPlan, 'revenue'>): Cents {
  return sumGrid(plan.revenue)
}

/**
 * Regras dos limites (context.md regra 14):
 * - margem, ocupação e receita: Atenção ≤ No alvo (quanto maior, melhor);
 * - recebimentos em atraso: Atenção ≥ No alvo (quanto menor, melhor);
 * - nada negativo; percentuais até 100% (ocupação pode passar de 100%: até 200%).
 */
export function validateThresholds(t: GoalThresholds): void {
  const invalid: string[] = []
  for (const key of BP_INDICATORS) {
    const { ok, warn } = t[key]
    const max = key === 'occupancy' ? 20_000 : 10_000
    if (ok < 0 || warn < 0 || ok > max || warn > max || warn > ok) invalid.push(key)
  }
  if (t.overdue.ok < 0 || t.overdue.warn < 0 || t.overdue.warn < t.overdue.ok) invalid.push('overdue')
  if (invalid.length > 0) throw new DomainError('invalid_thresholds', 'invalid thresholds', { indicators: invalid })
}

export function validateGoalPlan(plan: GoalPlan): void {
  if (plan.revenue.some((v) => v < 0)) throw new DomainError('validation_error', 'negative revenue')
  if (plan.marginTargetBp < -10_000 || plan.marginTargetBp > 10_000) throw new DomainError('validation_error', 'margin out of range')
  validateThresholds(plan.thresholds)
}
