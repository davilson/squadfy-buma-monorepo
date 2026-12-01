import { DomainError } from '../shared/errors'
import type { AuthUserId, BusinessUnitId, UserProfileId } from '../shared/ids'
import { normalizeEmail } from './email'
import { normalizeAccess } from './invariants'
import type { Role } from './roles'

export const PROFILE_STATUSES = ['invited', 'active', 'deactivated'] as const
export type ProfileStatus = (typeof PROFILE_STATUSES)[number]

export interface UserProfile {
  id: UserProfileId
  email: string
  authUserId: AuthUserId | null
  name: string | null
  role: Role
  buIds: BusinessUnitId[]
  status: ProfileStatus
  invitedBy: UserProfileId | null
  invitedAt: Date
  activatedAt: Date | null
  /** Data da desativação; null enquanto ativo/convidado (ADR-008: nada é apagado). */
  archivedAt: Date | null
  version: number
}

/** Campos que uma transição altera; o repositório aplica com controle de versão. */
export type ProfileChanges = Partial<
  Pick<UserProfile, 'authUserId' | 'name' | 'role' | 'buIds' | 'status' | 'activatedAt' | 'archivedAt'>
>

export interface NewInvite {
  email: string
  role: Role
  buIds: BusinessUnitId[]
  status: 'invited'
  invitedBy: UserProfileId | null
  invitedAt: Date
}

export function createInvite(params: {
  email: string
  role: Role
  buIds: readonly BusinessUnitId[]
  invitedBy: UserProfileId | null
  now: Date
}): NewInvite {
  return {
    email: normalizeEmail(params.email),
    role: params.role,
    buIds: normalizeAccess(params.role, params.buIds),
    status: 'invited',
    invitedBy: params.invitedBy,
    invitedAt: params.now,
  }
}

/** Primeiro login: invited → active, vinculando o usuário do Better Auth. */
export function activate(
  profile: UserProfile,
  params: { authUserId: AuthUserId; name: string | null; now: Date },
): ProfileChanges {
  if (profile.status !== 'invited') {
    throw new DomainError('invalid_transition', `cannot activate profile in status ${profile.status}`)
  }
  return { status: 'active', authUserId: params.authUserId, name: params.name, activatedAt: params.now }
}

export function updateAccess(
  profile: UserProfile,
  params: { role: Role; buIds: readonly BusinessUnitId[] },
): ProfileChanges {
  if (profile.status === 'deactivated') {
    throw new DomainError('invalid_transition', 'cannot change access of a deactivated profile')
  }
  return { role: params.role, buIds: normalizeAccess(params.role, params.buIds) }
}

export function deactivate(profile: UserProfile, params: { now: Date }): ProfileChanges {
  if (profile.status === 'deactivated') {
    throw new DomainError('invalid_transition', 'profile already deactivated')
  }
  return { status: 'deactivated', archivedAt: params.now }
}

/** Reativar volta a `active` se já tinha entrado alguma vez; senão volta a `invited`. */
export function reactivate(profile: UserProfile): ProfileChanges {
  if (profile.status !== 'deactivated') {
    throw new DomainError('invalid_transition', `cannot reactivate profile in status ${profile.status}`)
  }
  return { status: profile.authUserId ? 'active' : 'invited', archivedAt: null }
}

/** Pode iniciar sessão? Convidado (vai ativar no login) ou ativo. */
export function canSignIn(profile: Pick<UserProfile, 'status'> | null): boolean {
  return profile !== null && (profile.status === 'invited' || profile.status === 'active')
}
