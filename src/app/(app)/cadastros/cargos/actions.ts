'use server'

import { revalidatePath } from 'next/cache'
import {
  positionsService,
  type ArchivePositionInput,
  type CreatePositionInput,
  type UpdatePositionInput,
} from '@/server/services/positions'
import { runAction } from '../../_lib/run-action'

const done = <T extends { ok: boolean }>(r: T) => {
  if (r.ok) revalidatePath('/cadastros', 'layout')
  return r
}

export async function createPosition(input: CreatePositionInput) {
  return done(await runAction(async (actor) => (await positionsService.create(actor, input)).id))
}

export async function updatePosition(input: UpdatePositionInput) {
  return done(await runAction((actor) => positionsService.update(actor, input)))
}

export async function archivePosition(input: ArchivePositionInput) {
  return done(await runAction((actor) => positionsService.archive(actor, input)))
}
