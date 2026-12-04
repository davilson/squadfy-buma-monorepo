/** Espelhos dos DTOs do servidor usados pelas telas de Cadastros (components não importa services). */

export type ActionResponse<T = unknown> =
  | { ok: true; data: T }
  | {
      ok: false
      code: string
      message: string
      fieldErrors?: Record<string, string>
      details?: { savedBy: string | null; savedAt: string } | { clientName: string }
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
  lowMarginBp: number
}

export interface ReferenceRevisionPayload {
  lines: { positionId: string; label: string; monthly: number[] }[]
}

export type CostItemType = 'tool' | 'benefit'

export interface CostItemRow {
  id: string
  name: string
  type: CostItemType
  vendor: string | null
  notes: string | null
  archived: boolean
  version: number
  monthly: number[] | null
  meta: RevisionMeta | null
}

export interface CostItemsView {
  fiscalYear: number
  items: CostItemRow[]
  years: number[]
  canEdit: boolean
}

export type ProviderStatus = 'active' | 'hiring' | 'offboarded'

export interface ProviderCost {
  contractAnnual: number
  contractWithThirteenth: number
  thirteenth: number
  itemsAnnual: number
  annual: number
  monthly: number
  hourly: number
}

export interface ProviderSummary {
  id: string
  name: string
  email: string | null
  positionId: string
  positionName: string
  level: PositionLevel | null
  buId: string
  buName: string
  status: ProviderStatus
  startDate: string | null
  endDate: string | null
  version: number
  hasPlan: boolean
  cost?: ProviderCost
}

export interface ProviderList {
  providers: ProviderSummary[]
  totalMonthly: number | null
  totalCount: number
  showBu: boolean
  canEdit: boolean
  canSeeCosts: boolean
}

export interface ProviderFormOptions {
  positions: Option[]
  businessUnits: Option[]
}

export interface CatalogItem {
  id: string
  name: string
  type: CostItemType
  archivedAt: string | null
  monthly: (number | null)[]
}

export interface ProviderDetail {
  provider: ProviderSummary
  fiscalYear: number
  plan: { meta: RevisionMeta; contract?: number[]; items: string[][] } | null
  cost?: ProviderCost
  catalog: CatalogItem[]
  disabledMonths: boolean[]
  years: number[]
  canEdit: boolean
  canSeeContract: boolean
  canCopy: boolean
}

export interface ProviderInputValues {
  name: string
  email: string | null
  positionId: string
  buId: string
  status: ProviderStatus
  startDate: string | null
  endDate: string | null
}

export interface ClientContact {
  name: string
  email: string | null
  phone: string | null
  role: string | null
}

export interface ClientRow {
  id: string
  name: string
  legalName: string
  cnpj: string
  contacts: ClientContact[]
  archived: boolean
  version: number
}

export type ComponentKind = 'squad' | 'infra' | 'licenses' | 'vendors' | 'media_other'

export interface PricingDefaultsPayload {
  taxRateBp: number
  markups: { kind: ComponentKind; markupBp: number; equivalentMarginBp: number }[]
}

export interface PricingDefaultsPlan extends PricingDefaultsPayload {
  fiscalYear: number
  meta: RevisionMeta
}

export interface PricingDefaultsView {
  plan: PricingDefaultsPlan | null
  years: number[]
  inheritedFrom: number | null
  startValues: PricingDefaultsPayload
  canEdit: boolean
}
