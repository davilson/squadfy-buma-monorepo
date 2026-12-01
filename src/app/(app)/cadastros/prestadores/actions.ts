'use server'

import { revalidatePath } from 'next/cache'
import {
  providersService,
  type CreateProviderInput,
  type ProviderRef,
  type SaveProviderPlanInput,
  type UpdateProviderInput,
} from '@/server/services/providers'
import { runAction } from '../../_lib/run-action'

const done = <T extends { ok: boolean }>(r: T) => {
  if (r.ok) revalidatePath('/cadastros', 'layout')
  return r
}

export async function createProvider(input: CreateProviderInput) {
  return done(await runAction((actor) => providersService.create(actor, input)))
}

export async function updateProvider(input: UpdateProviderInput) {
  return done(await runAction((actor) => providersService.update(actor, input)))
}

export async function saveProviderPlan(input: SaveProviderPlanInput) {
  return done(
    await runAction(async (actor) => ({
      revision: (await providersService.savePlan(actor, input)).revision,
    })),
  )
}

export async function copyProviderYear(input: ProviderRef) {
  return done(await runAction((actor) => providersService.copyYear(actor, input)))
}

export async function loadProviderHistory(input: ProviderRef) {
  return runAction((actor) => providersService.history(actor, input))
}
