import 'server-only'
import { DomainError } from '@/domain/shared/errors'
import type { Actor } from '@/server/auth/actor'
import type { Action } from './actions'
import { scopeOf } from './policy'

/** Recurso alvo. Sem recurso = checagem no nível da ação (ex.: abrir a tela; a consulta é escopada depois). */
export interface Resource {
  buId?: string | null
  assigneeId?: string | null
  ownerProfileId?: string | null
}

type ActorLike = Pick<Actor, 'role' | 'buIds' | 'profileId'>

export function can(actor: ActorLike, action: Action, resource?: Resource): boolean {
  const scope = scopeOf(actor.role, action)
  switch (scope) {
    case 'none':
      return false
    case 'all':
      return true
    case 'own_bu':
      if (!resource) return true
      return !!resource.buId && actor.buIds.includes(resource.buId as (typeof actor.buIds)[number])
    case 'assigned':
      if (!resource) return true
      return !!resource.assigneeId && resource.assigneeId === actor.profileId
    case 'self':
      if (!resource) return true
      return !!resource.ownerProfileId && resource.ownerProfileId === actor.profileId
  }
}

/** Lança `forbidden` sem dizer se o recurso existe em outra BU (API_SPECIFICATION). */
export function assertCan(actor: ActorLike, action: Action, resource?: Resource): void {
  if (!can(actor, action, resource)) {
    throw new DomainError('forbidden', `forbidden: ${action}`)
  }
}

/** Para consultas: BUs visíveis ao actor, ou `null` quando vê todas. */
export function visibleBuIds(actor: ActorLike, action: Action): readonly string[] | null {
  const scope = scopeOf(actor.role, action)
  if (scope === 'all') return null
  if (scope === 'none') return []
  return actor.buIds
}
