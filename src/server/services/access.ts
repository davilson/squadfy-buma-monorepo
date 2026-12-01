import 'server-only'
import { activate, canSignIn } from '@/domain/access/profile'
import { DomainError } from '@/domain/shared/errors'
import { asAuthUserId } from '@/domain/shared/ids'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { withTransaction, type DbSession } from '@/server/db/transaction'
import { authSessionsRepo } from '@/server/repositories/auth-sessions'
import { userProfilesRepo } from '@/server/repositories/user-profiles'

/**
 * Hook de criação de sessão (todo login). Recusa perfil inexistente/desativado e, no primeiro
 * login, ativa o convite (invited → active) e vincula o usuário do Better Auth, com auditoria.
 * Idempotente: o adapter do Mongo pode reexecutar o hook.
 */
export async function handleSessionCreate(input: {
  authUserId: string
  email: string
  name: string | null
  requestId: string
}): Promise<void> {
  const linked = await userProfilesRepo.findByAuthUserId(input.authUserId)
  const profile = linked ?? (await userProfilesRepo.findByEmail(input.email))
  if (!profile) throw new DomainError('not_invited', 'no profile')
  if (!canSignIn(profile)) throw new DomainError('profile_deactivated', 'profile deactivated')
  if (profile.authUserId && profile.authUserId !== input.authUserId) {
    // E-mail com perfil já vinculado a outra conta: não religa silenciosamente.
    throw new DomainError('forbidden', 'profile linked to another auth user')
  }
  if (profile.status === 'active' && profile.authUserId) return
  await activateOnFirstLogin(profile.id, input)
}

export async function activateOnFirstLogin(
  profileId: string,
  input: { authUserId: string; name: string | null; requestId: string },
): Promise<void> {
  await withTransaction(async (session) => {
    // Revalida tudo dentro da transação: o perfil pode ter sido desativado ou vinculado a outra
    // conta entre a checagem de fora e aqui (TOCTOU). Só dois estados são aceitos.
    const current = await userProfilesRepo.findById(profileId, { session })
    if (!current) throw new DomainError('not_invited', 'profile vanished')
    if (!canSignIn(current)) throw new DomainError('profile_deactivated', 'profile deactivated')
    if (current.authUserId && current.authUserId !== input.authUserId) {
      throw new DomainError('forbidden', 'profile linked to another auth user')
    }
    if (current.status === 'active') {
      if (current.authUserId === input.authUserId) return // já ativo e vinculado: nada a fazer
      throw new DomainError('invalid_transition', 'active profile without link')
    }
    const changes = activate(current, {
      authUserId: asAuthUserId(input.authUserId),
      name: input.name,
      now: new Date(),
    })
    const updated = await userProfilesRepo.update(current.id, current.version, changes, { session })
    const self: Actor = {
      userId: asAuthUserId(input.authUserId),
      profileId: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      buIds: updated.buIds,
      origin: 'screen',
      requestId: input.requestId,
    }
    await record(
      self,
      {
        action: 'user.activate',
        entity: 'user_profile',
        entityId: updated.id,
        buIds: updated.buIds,
        before: { status: current.status },
        after: { status: updated.status, name: updated.name },
      },
      { session },
    )
  })
}

export async function revokeSessions(
  authUserId: string,
  opts: { session: DbSession },
): Promise<number> {
  return authSessionsRepo.revokeAllForUser(authUserId, opts)
}
