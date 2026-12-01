import 'server-only'
import { z } from 'zod'
import { fiscalYear } from '@/domain/fiscal/fiscal-year'
import { copyGrid, toMonthlyGrid } from '@/domain/fiscal/monthly-grid'
import { DEFAULT_THRESHOLDS, validateGoalPlan, type GoalPlan } from '@/domain/goals/goals'
import { bp } from '@/domain/money/bp'
import { cents } from '@/domain/money/cents'
import { DomainError } from '@/domain/shared/errors'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan, can } from '@/server/authz/can'
import { withTransaction } from '@/server/db/transaction'
import { buGoalsRepo } from '@/server/repositories/bu-goals'
import { businessUnitsRepo } from '@/server/repositories/business-units'
import type { YearPlan } from '@/server/repositories/year-plans'
import { profileNames } from './authors'
import { withConflictDetails } from './conflict'
import {
  toGoalPayloadDTO,
  toGoalPlanDTO,
  type GoalPayloadDTO,
  type GoalPlanDTO,
} from './dto/goal-plan'
import { toRevisionDTO, type RevisionDTO } from './dto/revision'
import {
  bpSchema,
  centsSchema,
  fiscalYearSchema,
  monthlyCentsSchema,
  objectId,
  revisionSchema,
} from './schemas/registry'

const bpThreshold = z.object({ ok: bpSchema, warn: bpSchema })

export const GoalPlanRef = z.object({ buId: objectId, fiscalYear: fiscalYearSchema })
export type GoalPlanRef = z.input<typeof GoalPlanRef>

export const SaveGoalPlanInput = GoalPlanRef.extend({
  expectedRevision: revisionSchema,
  revenue: monthlyCentsSchema,
  marginTargetBp: bpSchema,
  thresholds: z.object({
    margin: bpThreshold,
    occupancy: bpThreshold,
    revenue: bpThreshold,
    overdue: z.object({ ok: centsSchema, warn: centsSchema }),
  }),
})
export type SaveGoalPlanInput = z.input<typeof SaveGoalPlanInput>

const toPlan = (i: z.output<typeof SaveGoalPlanInput>): GoalPlan => ({
  revenue: toMonthlyGrid(i.revenue.map(cents)),
  marginTargetBp: bp(i.marginTargetBp),
  thresholds: {
    margin: { ok: bp(i.thresholds.margin.ok), warn: bp(i.thresholds.margin.warn) },
    occupancy: { ok: bp(i.thresholds.occupancy.ok), warn: bp(i.thresholds.occupancy.warn) },
    revenue: { ok: bp(i.thresholds.revenue.ok), warn: bp(i.thresholds.revenue.warn) },
    overdue: { ok: cents(i.thresholds.overdue.ok), warn: cents(i.thresholds.overdue.warn) },
  },
})

/** Snapshot auditável (metas não são sensíveis). */
const snapshot = (plan: YearPlan<GoalPlan> | null) =>
  plan
    ? { fiscalYear: plan.fiscalYear, revision: plan.revision, ...toGoalPayloadDTO(plan.payload) }
    : null

async function assertActiveBu(buId: string) {
  const bu = await businessUnitsRepo.findById(buId)
  if (!bu || bu.archivedAt) throw new DomainError('not_found', 'business unit not found')
  return bu
}

export interface GoalsView {
  plan: GoalPlanDTO | null
  /** Anos com metas desta BU (para o seletor e a cópia). */
  years: number[]
  /** Limites sugeridos para um ano ainda sem metas. */
  defaults: GoalPayloadDTO['thresholds']
  canEdit: boolean
}

export const goalsService = {
  async get(actor: Actor, raw: GoalPlanRef): Promise<GoalsView> {
    const ref = GoalPlanRef.parse(raw)
    assertCan(actor, 'registry.view', { buId: ref.buId })
    await assertActiveBu(ref.buId)
    const [plan, years, names] = await Promise.all([
      buGoalsRepo.current(ref.buId, ref.fiscalYear),
      buGoalsRepo.years(ref.buId),
      profileNames(),
    ])
    return {
      plan: plan ? toGoalPlanDTO(plan, names) : null,
      years,
      defaults: toGoalPayloadDTO({
        revenue: toMonthlyGrid(Array(12).fill(cents(0))),
        marginTargetBp: bp(0),
        thresholds: DEFAULT_THRESHOLDS,
      }).thresholds,
      canEdit: can(actor, 'pricing.edit', { buId: ref.buId }),
    }
  },

  async save(actor: Actor, raw: SaveGoalPlanInput): Promise<GoalPlanDTO> {
    const input = SaveGoalPlanInput.parse(raw)
    assertCan(actor, 'pricing.edit', { buId: input.buId })
    const plan = toPlan(input)
    validateGoalPlan(plan)
    await assertActiveBu(input.buId)
    const { after } = await withConflictDetails(
      () =>
        withTransaction(async (session) => {
          const result = await buGoalsRepo.save(
            input.buId,
            input.fiscalYear,
            input.expectedRevision,
            plan,
            { createdBy: actor.profileId, origin: actor.origin },
            { session },
          )
          await record(
            actor,
            {
              action: 'goal_plan.save',
              entity: 'bu_goal_plan',
              entityId: `${input.buId}:${input.fiscalYear}`,
              buIds: [input.buId],
              before: snapshot(result.before),
              after: snapshot(result.after),
            },
            { session },
          )
          return result
        }),
      () => buGoalsRepo.current(input.buId, input.fiscalYear),
    )
    return toGoalPlanDTO(after, await profileNames())
  },

  /** Cria as metas de N+1 iguais às de N (D1). Não sobrescreve ano existente. */
  async copyYear(actor: Actor, raw: GoalPlanRef): Promise<void> {
    const ref = GoalPlanRef.parse(raw)
    assertCan(actor, 'pricing.edit', { buId: ref.buId })
    await assertActiveBu(ref.buId)
    const target = fiscalYear(ref.fiscalYear + 1)
    await withTransaction(async (session) => {
      const source = await buGoalsRepo.current(ref.buId, ref.fiscalYear, { session })
      if (!source) throw new DomainError('not_found', 'source year has no goals')
      const created = await buGoalsRepo.createYear(
        ref.buId,
        target,
        { ...source.payload, revenue: copyGrid(source.payload.revenue) },
        { createdBy: actor.profileId, origin: actor.origin, reason: `Cópia de ${ref.fiscalYear}` },
        { session },
      )
      await record(
        actor,
        {
          action: 'goal_plan.copy_year',
          entity: 'bu_goal_plan',
          entityId: `${ref.buId}:${target}`,
          buIds: [ref.buId],
          before: null,
          after: { ...snapshot(created), copiedFrom: ref.fiscalYear },
        },
        { session },
      )
    })
  },

  async history(actor: Actor, raw: GoalPlanRef): Promise<RevisionDTO<GoalPayloadDTO>[]> {
    const ref = GoalPlanRef.parse(raw)
    assertCan(actor, 'registry.view', { buId: ref.buId })
    await assertActiveBu(ref.buId)
    const [plans, names] = await Promise.all([
      buGoalsRepo.history(ref.buId, ref.fiscalYear),
      profileNames(),
    ])
    return plans.map((p) => toRevisionDTO(p, names, toGoalPayloadDTO))
  },
}
