import 'server-only'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { DomainError } from '@/domain/shared/errors'
import { userProfilesRepo } from '@/server/repositories/user-profiles'
import { resolveRequestId } from '@/server/request-context'
import type { Actor } from './actor'
import { getAuth } from './auth'

export type ActorResult =
  | { status: 'ok'; actor: Actor }
  | { status: 'unauthenticated' }
  | { status: 'deactivated' }
  | { status: 'no_profile' }

/**
 * Resolve o actor da requisição: sessão Better Auth → user_profiles (sempre do banco, ADR-005).
 * `cache` do React memoriza só dentro da MESMA requisição; nada é compartilhado entre requisições.
 */
export const resolveActor = cache(async (): Promise<ActorResult> => {
  const h = await headers()
  const session = await getAuth().api.getSession({ headers: h })
  if (!session) return { status: 'unauthenticated' }
  const profile = await userProfilesRepo.findByAuthUserId(session.user.id)
  if (!profile) return { status: 'no_profile' }
  if (profile.status !== 'active') return { status: 'deactivated' }
  return {
    status: 'ok',
    actor: {
      userId: profile.authUserId ?? (session.user.id as Actor['userId']),
      profileId: profile.id,
      email: profile.email,
      name: profile.name,
      role: profile.role,
      buIds: profile.buIds,
      origin: 'screen',
      requestId: resolveRequestId(h.get('x-request-id')),
    },
  }
})

export async function getActor(): Promise<Actor | null> {
  const result = await resolveActor()
  return result.status === 'ok' ? result.actor : null
}

/** Para Server Components: sem actor válido → /login (com motivo quando houver). */
export async function requireActor(): Promise<Actor> {
  const result = await resolveActor()
  if (result.status === 'ok') return result.actor
  if (result.status === 'unauthenticated') redirect('/login')
  redirect(
    `/login?error=${result.status === 'deactivated' ? 'profile_deactivated' : 'not_invited'}`,
  )
}

/** Para Server Actions: sem actor válido → DomainError('unauthenticated'). */
export async function requireActorForAction(): Promise<Actor> {
  const actor = await getActor()
  if (!actor) throw new DomainError('unauthenticated', 'no valid actor')
  return actor
}
