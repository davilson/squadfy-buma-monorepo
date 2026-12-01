import 'server-only'
import { requireActorForAction } from '@/server/auth/get-actor'
import type { Actor } from '@/server/auth/actor'
import { toActionError, type ActionResult } from '@/server/services/errors'

/** Toda Server Action: resolve o actor no servidor, executa o serviço e devolve resultado seguro. */
export async function runAction<T>(fn: (actor: Actor) => Promise<T>): Promise<ActionResult<T>> {
  let requestId: string | undefined
  try {
    const actor = await requireActorForAction()
    requestId = actor.requestId
    return { ok: true, data: await fn(actor) }
  } catch (error) {
    return toActionError(error, requestId)
  }
}
