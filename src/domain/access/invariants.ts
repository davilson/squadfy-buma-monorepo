import { DomainError } from '../shared/errors'
import type { BusinessUnitId, UserProfileId } from '../shared/ids'
import { isAssignableRole, seesAllBusinessUnits, type Role } from './roles'

/**
 * Normaliza as BUs conforme o perfil: Diretoria geral não guarda BUs (vê todas);
 * os demais precisam de ao menos uma. Remove duplicatas.
 */
export function normalizeAccess(role: Role, buIds: readonly BusinessUnitId[]): BusinessUnitId[] {
  if (!isAssignableRole(role)) {
    throw new DomainError('role_not_assignable', `role ${role} is not assignable yet`)
  }
  if (seesAllBusinessUnits(role)) return []
  const unique = [...new Set(buIds)]
  if (unique.length === 0) throw new DomainError('bu_required', 'bu_director needs at least one BU')
  return unique
}

export function assertNotSelf(actorProfileId: UserProfileId, targetProfileId: UserProfileId): void {
  if (actorProfileId === targetProfileId) {
    throw new DomainError('cannot_deactivate_self', 'cannot deactivate own profile')
  }
}

/**
 * Impede trancar o sistema: a última Diretoria geral ativa não pode ser desativada nem rebaixada.
 * `activeGeneralDirectors` conta os perfis ativos com role general_director, incluindo o alvo.
 */
export function assertKeepsAGeneralDirector(params: {
  target: { role: Role; status: string }
  nextRole: Role | null // null = desativação
  activeGeneralDirectors: number
}): void {
  const { target, nextRole, activeGeneralDirectors } = params
  const targetIsActiveGd = target.role === 'general_director' && target.status === 'active'
  const losesGd = nextRole !== 'general_director'
  if (targetIsActiveGd && losesGd && activeGeneralDirectors <= 1) {
    throw new DomainError('last_general_director', 'would remove the last active general director')
  }
}
