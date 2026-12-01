/** Espelhos dos DTOs do servidor usados pelas telas de Cadastros (components não importa services). */

export type ActionResponse<T = unknown> =
  | { ok: true; data: T }
  | {
      ok: false
      code: string
      message: string
      fieldErrors?: Record<string, string>
      details?: { savedBy: string | null; savedAt: string }
    }

export type RevisionOrigin = 'screen' | 'agent' | 'system'

export interface RevisionMeta {
  revision: number
  savedAt: string
  savedBy: string | null
  origin: RevisionOrigin
}

export interface Revision<P> {
  revision: number
  isCurrent: boolean
  createdAt: string
  authorName: string | null
  origin: RevisionOrigin
  payload: P
}

type Thr = { ok: number; warn: number }

export interface GoalPayload {
  revenue: number[]
  annualRevenue: number
  marginTargetBp: number
  thresholds: { margin: Thr; occupancy: Thr; revenue: Thr; overdue: Thr }
}

export interface GoalPlanView extends GoalPayload {
  buId: string
  fiscalYear: number
  meta: RevisionMeta
}

export interface BusinessUnitRow {
  id: string
  name: string
  slug: string
  directorProfileId: string | null
  directorName: string | null
  activeProviders: number
  archived: boolean
  version: number
}

export interface Option {
  id: string
  name: string
}

export type PositionLevel = 'junior' | 'mid' | 'senior'

export interface PositionRow {
  id: string
  name: string
  level: PositionLevel
  activeProviders: number
  archived: boolean
  version: number
}

export interface ReferenceRow {
  positionId: string
  name: string
  level: PositionLevel
  archived: boolean
  monthly: number[] | null
}

export interface ReferenceTableView {
  fiscalYear: number
  meta: RevisionMeta | null
  rows: ReferenceRow[]
  years: number[]
  hasPositions: boolean
  copiedFrom: { year: number; adjustBp: number | null } | null
  canEdit: boolean
}

export interface ReferenceRevisionPayload {
  lines: { positionId: string; label: string; monthly: number[] }[]
}
