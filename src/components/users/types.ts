import type { ProfileStatus } from '@/domain/access/profile'
import type { AssignableRole, Role } from '@/domain/access/roles'

/** Espelho do UserProfileDTO do servidor (components não importa services). */
export interface UserRow {
  id: string
  email: string
  name: string | null
  role: Role
  buIds: string[]
  buNames: string[]
  status: ProfileStatus
  invitedAt: string
  activatedAt: string | null
  archivedAt: string | null
  version: number
  isSelf: boolean
}

export interface BuOption {
  id: string
  name: string
}

export type ActionResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string; fieldErrors?: Record<string, string> }

export interface UserActions {
  inviteUser: (input: { email: string; role: AssignableRole; buIds: string[] }) => Promise<ActionResponse>
  updateUserAccess: (input: { id: string; version: number; role: AssignableRole; buIds: string[] }) => Promise<ActionResponse>
  deactivateUser: (input: { id: string; version: number }) => Promise<ActionResponse>
  reactivateUser: (input: { id: string; version: number }) => Promise<ActionResponse>
}
