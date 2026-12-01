import 'server-only'
import type { GoalPlan } from '@/domain/goals/goals'
import { toMonthlyGrid } from '@/domain/fiscal/monthly-grid'
import { bp } from '@/domain/money/bp'
import { cents } from '@/domain/money/cents'
import { getConnection } from '@/server/db/connection'
import { buGoalPlanModel, type BuGoalPlanDoc } from '@/server/db/models/bu-goal-plan'
import { createYearPlanRepo } from './year-plans'

const thr = (t: { ok: number; warn: number }) => ({ ok: bp(t.ok), warn: bp(t.warn) })

export const buGoalsRepo = createYearPlanRepo<BuGoalPlanDoc, GoalPlan>({
  model: async () => buGoalPlanModel(await getConnection()),
  entityField: 'buId',
  toPayload: (d) => ({
    revenue: toMonthlyGrid(d.revenue.map(cents)),
    marginTargetBp: bp(d.marginTargetBp),
    thresholds: {
      margin: thr(d.thresholds.margin),
      occupancy: thr(d.thresholds.occupancy),
      revenue: thr(d.thresholds.revenue),
      overdue: { ok: cents(d.thresholds.overdue.ok), warn: cents(d.thresholds.overdue.warn) },
    },
  }),
  fromPayload: (p) => ({
    revenue: [...p.revenue],
    marginTargetBp: p.marginTargetBp,
    thresholds: p.thresholds,
  }),
})
