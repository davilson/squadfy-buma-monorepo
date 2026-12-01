import 'server-only'
import { annualRevenue, type GoalPlan } from '@/domain/goals/goals'
import type { YearPlan } from '@/server/repositories/year-plans'
import { toRevisionMeta, type RevisionMetaDTO } from './revision'

type Thr = { ok: number; warn: number }

export interface GoalPayloadDTO {
  revenue: number[]
  annualRevenue: number
  marginTargetBp: number
  thresholds: { margin: Thr; occupancy: Thr; revenue: Thr; overdue: Thr }
}

export interface GoalPlanDTO extends GoalPayloadDTO {
  buId: string
  fiscalYear: number
  meta: RevisionMetaDTO
}

export function toGoalPayloadDTO(p: GoalPlan): GoalPayloadDTO {
  return {
    revenue: [...p.revenue],
    annualRevenue: annualRevenue(p),
    marginTargetBp: p.marginTargetBp,
    thresholds: {
      margin: { ...p.thresholds.margin },
      occupancy: { ...p.thresholds.occupancy },
      revenue: { ...p.thresholds.revenue },
      overdue: { ...p.thresholds.overdue },
    },
  }
}

export function toGoalPlanDTO(
  plan: YearPlan<GoalPlan>,
  names: ReadonlyMap<string, string>,
): GoalPlanDTO {
  return {
    buId: plan.entityId,
    fiscalYear: plan.fiscalYear,
    meta: toRevisionMeta(plan, names),
    ...toGoalPayloadDTO(plan.payload),
  }
}
