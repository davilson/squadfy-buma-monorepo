'use server'

import { revalidatePath } from 'next/cache'
import {
  businessUnitsService,
  type ArchiveBusinessUnitInput,
  type CreateBusinessUnitInput,
  type UpdateBusinessUnitInput,
} from '@/server/services/business-units'
import { goalsService, type GoalPlanRef, type SaveGoalPlanInput } from '@/server/services/goals'
import { runAction } from '../../_lib/run-action'

const done = <T extends { ok: boolean }>(r: T) => {
  if (r.ok) {
    revalidatePath('/cadastros/bus')
    revalidatePath('/', 'layout')
  }
  return r
}

export async function createBusinessUnit(input: CreateBusinessUnitInput) {
  return done(
    await runAction(async (actor) => (await businessUnitsService.create(actor, input)).id),
  )
}

export async function updateBusinessUnit(input: UpdateBusinessUnitInput) {
  return done(await runAction((actor) => businessUnitsService.update(actor, input)))
}

export async function archiveBusinessUnit(input: ArchiveBusinessUnitInput) {
  return done(await runAction((actor) => businessUnitsService.archive(actor, input)))
}

export async function saveGoalPlan(input: SaveGoalPlanInput) {
  return done(
    await runAction(async (actor) => ({
      revision: (await goalsService.save(actor, input)).meta.revision,
    })),
  )
}

export async function copyGoalYear(input: GoalPlanRef) {
  return done(await runAction((actor) => goalsService.copyYear(actor, input)))
}

export async function loadGoalHistory(input: GoalPlanRef) {
  return runAction((actor) => goalsService.history(actor, input))
}
