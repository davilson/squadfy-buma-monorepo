import 'server-only'
import type { Role } from '@/domain/access/roles'
import type { AuthUserId, BusinessUnitId, UserProfileId } from '@/domain/shared/ids'

export type ActorOrigin = 'screen' | 'agent'

/**
 * Quem está agindo. Montado no servidor a cada requisição a partir do banco (ADR-005):
 * perfil e BUs nunca vêm de token ou cookie.
 */
export interface Actor {
  userId: AuthUserId
  profileId: UserProfileId
  email: string
  name: string | null
  role: Role
  /** BUs atribuídas. Vazio para a Diretoria geral, que vê todas (ver authz/policy). */
  buIds: readonly BusinessUnitId[]
  origin: ActorOrigin
  mcpClient?: string
  requestId: string
}
