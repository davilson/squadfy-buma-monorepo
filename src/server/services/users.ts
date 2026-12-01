import 'server-only'
import { z } from 'zod'
import { assertEmailInDomain } from '@/domain/access/email'
import { assertKeepsAGeneralDirector, assertNotSelf } from '@/domain/access/invariants'
import {
  createInvite,
  deactivate,
  reactivate,
  updateAccess,
  type UserProfile,
} from '@/domain/access/profile'
import { ASSIGNABLE_ROLES, type Role } from '@/domain/access/roles'
import { DomainError } from '@/domain/shared/errors'
import { asBusinessUnitId, type BusinessUnitId } from '@/domain/shared/ids'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan } from '@/server/authz/can'
import { withTransaction, type DbSession } from '@/server/db/transaction'
import { getEnv } from '@/server/env'
import { accessLocksRepo } from '@/server/repositories/access-locks'
import { businessUnitsRepo } from '@/server/repositories/business-units'
import { userProfilesRepo } from '@/server/repositories/user-profiles'
import { revokeSessions } from './access'
import { toUserProfileDTO, type UserProfileDTO } from './dto/user-profile'

const objectId = z.string().regex(/^[a-f0-9]{24}$/, 'Identificador inválido')

export const InviteUserInput = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Informe um e-mail válido')),
  role: z.enum(ASSIGNABLE_ROLES, 'Escolha um perfil'),
  buIds: z.array(objectId).max(50).default([]),
})
export type InviteUserInput = z.input<typeof InviteUserInput>

export const UpdateUserAccessInput = z.object({
  id: objectId,
  version: z.number().int().min(0),
  role: z.enum(ASSIGNABLE_ROLES, 'Escolha um perfil'),
  buIds: z.array(objectId).max(50).default([]),
})
export type UpdateUserAccessInput = z.input<typeof UpdateUserAccessInput>

export const UserVersionInput = z.object({ id: objectId, version: z.number().int().min(0) })
export type UserVersionInput = z.input<typeof UserVersionInput>

async function assertBusinessUnitsExist(
  ids: readonly string[],
  session: DbSession,
): Promise<BusinessUnitId[]> {
  const unique = [...new Set(ids)]
  const found = await businessUnitsRepo.listByIds(unique, { session })
  if (found.length !== unique.length) throw new DomainError('unknown_business_unit', 'unknown BU')
  return unique.map(asBusinessUnitId)
}

/** Snapshot auditável (sem campos internos). */
const snapshot = (p: UserProfile) => ({
  email: p.email,
  role: p.role,
  buIds: p.buIds,
  status: p.status,
})

/**
 * Invariante "sempre há uma Diretoria geral ativa", à prova de concorrência: quando a mudança
 * pode remover uma Diretoria geral, trava o guarda antes de contar (ver access-locks).
 */
async function assertKeepsGeneralDirector(
  target: UserProfile,
  nextRole: Role | null,
  session: DbSession,
): Promise<void> {
  const removesGd =
    target.role === 'general_director' &&
    target.status === 'active' &&
    nextRole !== 'general_director'
  if (!removesGd) return
  await accessLocksRepo.touch('general_directors', { session })
  assertKeepsAGeneralDirector({
    target,
    nextRole,
    activeGeneralDirectors: await userProfilesRepo.countActiveGeneralDirectors({ session }),
  })
}

async function loadForUpdate(
  id: string,
  version: number,
  session: DbSession,
): Promise<UserProfile> {
  const current = await userProfilesRepo.findById(id, { session })
  if (!current) throw new DomainError('not_found', 'profile not found')
  if (current.version !== version) throw new DomainError('conflict', 'stale version')
  return current
}

export const usersService = {
  async list(actor: Actor): Promise<UserProfileDTO[]> {
    assertCan(actor, 'users.manage')
    const [profiles, bus] = await Promise.all([
      userProfilesRepo.list(),
      businessUnitsRepo.listActive(),
    ])
    const names = new Map(bus.map((b) => [b.id as string, b.name]))
    return profiles.map((p) => toUserProfileDTO(actor, p, names))
  },

  async invite(actor: Actor, raw: InviteUserInput): Promise<UserProfileDTO> {
    assertCan(actor, 'users.manage')
    const input = InviteUserInput.parse(raw)
    const email = assertEmailInDomain(input.email, getEnv().ALLOWED_GOOGLE_DOMAIN)
    return withTransaction(async (session) => {
      const buIds = await assertBusinessUnitsExist(input.buIds, session)
      if (await userProfilesRepo.findByEmail(email, { session })) {
        throw new DomainError('already_invited', 'email already has a profile')
      }
      const invite = createInvite({
        email,
        role: input.role,
        buIds,
        invitedBy: actor.profileId,
        now: new Date(),
      })
      const created = await userProfilesRepo.insert(invite, { session })
      await record(
        actor,
        {
          action: 'user.invite',
          entity: 'user_profile',
          entityId: created.id,
          buIds: created.buIds,
          before: null,
          after: snapshot(created),
        },
        { session },
      )
      const names = new Map(
        (await businessUnitsRepo.listByIds(created.buIds, { session })).map((b) => [
          b.id as string,
          b.name,
        ]),
      )
      return toUserProfileDTO(actor, created, names)
    })
  },

  async updateAccess(actor: Actor, raw: UpdateUserAccessInput): Promise<void> {
    assertCan(actor, 'users.manage')
    const input = UpdateUserAccessInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await loadForUpdate(input.id, input.version, session)
      const buIds = await assertBusinessUnitsExist(input.buIds, session)
      const changes = updateAccess(current, { role: input.role, buIds })
      await assertKeepsGeneralDirector(current, input.role, session)
      const updated = await userProfilesRepo.update(current.id, current.version, changes, {
        session,
      })
      await record(
        actor,
        {
          action: 'user.update_access',
          entity: 'user_profile',
          entityId: updated.id,
          buIds: [...current.buIds, ...updated.buIds],
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },

  async deactivate(actor: Actor, raw: UserVersionInput): Promise<void> {
    assertCan(actor, 'users.manage')
    const input = UserVersionInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await loadForUpdate(input.id, input.version, session)
      assertNotSelf(actor.profileId, current.id)
      await assertKeepsGeneralDirector(current, null, session)
      const updated = await userProfilesRepo.update(
        current.id,
        current.version,
        deactivate(current, { now: new Date() }),
        {
          session,
        },
      )
      const revoked = current.authUserId ? await revokeSessions(current.authUserId, { session }) : 0
      await record(
        actor,
        {
          action: 'user.deactivate',
          entity: 'user_profile',
          entityId: updated.id,
          buIds: updated.buIds,
          before: snapshot(current),
          after: { ...snapshot(updated), sessionsRevoked: revoked },
        },
        { session },
      )
    })
  },

  async reactivate(actor: Actor, raw: UserVersionInput): Promise<void> {
    assertCan(actor, 'users.manage')
    const input = UserVersionInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await loadForUpdate(input.id, input.version, session)
      const updated = await userProfilesRepo.update(
        current.id,
        current.version,
        reactivate(current),
        { session },
      )
      await record(
        actor,
        {
          action: 'user.reactivate',
          entity: 'user_profile',
          entityId: updated.id,
          buIds: updated.buIds,
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },
}
