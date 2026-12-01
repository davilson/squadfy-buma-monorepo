import 'server-only'
import type { UserProfile } from '@/domain/access/profile'
import type { Actor } from '@/server/auth/actor'

/** O que a tela de usuários pode ver. Sem authUserId nem campos internos. */
export interface UserProfileDTO {
  id: string
  email: string
  name: string | null
  role: UserProfile['role']
  buIds: string[]
  buNames: string[]
  status: UserProfile['status']
  invitedAt: string
  activatedAt: string | null
  archivedAt: string | null
  version: number
  isSelf: boolean
}

export function toUserProfileDTO(
  actor: Actor,
  p: UserProfile,
  buNameById: ReadonlyMap<string, string>,
): UserProfileDTO {
  return {
    id: p.id,
    email: p.email,
    name: p.name,
    role: p.role,
    buIds: [...p.buIds],
    buNames: p.buIds.map((id) => buNameById.get(id) ?? 'BU arquivada'),
    status: p.status,
    invitedAt: p.invitedAt.toISOString(),
    activatedAt: p.activatedAt?.toISOString() ?? null,
    archivedAt: p.archivedAt?.toISOString() ?? null,
    version: p.version,
    isSelf: p.id === actor.profileId,
  }
}
