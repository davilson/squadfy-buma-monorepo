'use server'

import { revalidatePath } from 'next/cache'
import {
  clientsService,
  type ArchiveClientInput,
  type CreateClientInput,
  type UpdateClientInput,
} from '@/server/services/clients'
import { runAction } from '../../_lib/run-action'

const done = <T extends { ok: boolean }>(r: T) => {
  if (r.ok) revalidatePath('/cadastros/clientes')
  return r
}

export async function createClient(input: CreateClientInput) {
  return done(await runAction((actor) => clientsService.create(actor, input)))
}

export async function updateClient(input: UpdateClientInput) {
  return done(await runAction((actor) => clientsService.update(actor, input)))
}

export async function archiveClient(input: ArchiveClientInput) {
  return done(await runAction((actor) => clientsService.archive(actor, input)))
}
