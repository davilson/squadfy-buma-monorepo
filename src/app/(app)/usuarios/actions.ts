'use server'

import { revalidatePath } from 'next/cache'
import {
  usersService,
  type InviteUserInput,
  type UpdateUserAccessInput,
  type UserVersionInput,
} from '@/server/services/users'
import { runAction } from '../_lib/run-action'

const done = <T extends { ok: boolean }>(r: T) => {
  if (r.ok) revalidatePath('/usuarios')
  return r
}

export async function inviteUser(input: InviteUserInput) {
  return done(await runAction(async (actor) => (await usersService.invite(actor, input)).id))
}

export async function updateUserAccess(input: UpdateUserAccessInput) {
  return done(await runAction((actor) => usersService.updateAccess(actor, input)))
}

export async function deactivateUser(input: UserVersionInput) {
  return done(await runAction((actor) => usersService.deactivate(actor, input)))
}

export async function reactivateUser(input: UserVersionInput) {
  return done(await runAction((actor) => usersService.reactivate(actor, input)))
}
