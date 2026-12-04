'use server'

import { revalidatePath } from 'next/cache'
import { proposalScenariosService as svc } from '@/server/services/proposal-scenarios'
import type { AddScenarioInput, RenameScenarioInput, SaveScenarioInput, ScenarioRefInput, SimulateScenarioInput } from '@/server/services/schemas/proposal'
import { runAction } from '../../../../_lib/run-action'

const done = <T extends { ok: boolean }>(id: string, r: T) => {
  if (r.ok) {
    revalidatePath(`/propostas/${id}`, 'layout')
    revalidatePath('/propostas')
  }
  return r
}

export async function saveScenario(input: SaveScenarioInput) {
  return done(input.proposalId, await runAction(async (a) => ({ rev: (await svc.save(a, input)).rev })))
}
/** Prévia sem gravar: não revalida nada. */
export async function simulateScenario(input: SimulateScenarioInput) {
  return runAction((a) => svc.simulate(a, input))
}
export async function addScenario(input: AddScenarioInput) {
  return done(input.proposalId, await runAction((a) => svc.add(a, input)))
}
export async function renameScenario(input: RenameScenarioInput) {
  return done(input.proposalId, await runAction((a) => svc.rename(a, input)))
}
export async function setPrimaryScenario(input: ScenarioRefInput) {
  return done(input.proposalId, await runAction((a) => svc.setPrimary(a, input)))
}
export async function archiveScenario(input: ScenarioRefInput) {
  return done(input.proposalId, await runAction((a) => svc.archive(a, input)))
}
