/**
 * Espelhos dos DTOs de propostas usados pelas telas (components não importa services — lint de
 * fronteira). Mantidos em sincronia com src/server/services/dto/proposal.ts e services/proposals.ts.
 */

export type { ActionResponse } from '@/components/registry/types'

export type ProposalStatus = 'draft' | 'in_approval' | 'approved' | 'sent' | 'negotiating' | 'won' | 'lost'
export type BillingModel = 'monthly_allocation' | 'fixed_scope' | 'hour_bank'
export type ComponentKind = 'squad' | 'infra' | 'licenses' | 'vendors' | 'media_other'
export type ProposalEvent = 'submit' | 'approve' | 'reject' | 'mark_sent' | 'mark_negotiating' | 'revise' | 'mark_won' | 'mark_lost'
export type LossReason = 'price' | 'scope' | 'deadline' | 'competition' | 'other'

export interface Validity {
  state: 'missing' | 'ok' | 'expiring' | 'expired'
  daysLeft: number | null
}

export interface ProposalCard {
  id: string
  title: string
  buId: string
  buName: string
  clientId: string
  clientName: string
  status: ProposalStatus
  versionNumber: number
  billingModel: BillingModel
  grossCents: number | null
  marginOnNetBp: number | null
  marginTargetBp: number | null
  winProbabilityBp: number | null
  validUntil: string | null
  validity: Validity
  updatedAt: string
  isRenewal: boolean
  archived: boolean
  awaitingYou: boolean
  needsReview: boolean
}

export interface ProposalList {
  cards: ProposalCard[]
  kpis: {
    openGrossCents: number
    weightedGrossCents: number
    approvalCount: number
    approvalGrossCents: number
    expiringCount: number
    expiredCount: number
  }
  outcomes: { fiscalYear: number; wonCount: number; wonGrossCents: number; lostCount: number; lostGrossCents: number }
  canCreate: boolean
  canApprove: boolean
  clients: { id: string; name: string }[]
}

export interface Totals {
  costCents: number
  markupCents: number
  discountCents: number
  netCents: number
  taxCents: number
  grossCents: number
  profitCents: number
}

export interface SquadItem {
  id: string
  kind: 'provider' | 'profile' | 'hire'
  providerId: string | null
  personName: string | null
  positionId: string
  positionLabel: string
  dedicationBp: number
  startOffset: number
  months: number
  periodLabel: string
  missing: boolean
  fallbackYears: number[]
  fallbackSourceYear: number | null
  costCents?: number
  monthlyByYear?: { year: number; sourceYear: number | null; monthlyCents: number | null }[]
  referenceAlert?: { year: number; month: number; impliedCents: number; referenceCents: number; deviationBp: number }
}

export interface DirectCost {
  id: string
  description: string
  amountCents: number
  recurrence: 'monthly' | 'one_time'
  totalCents: number
}

export interface Component extends Totals {
  kind: ComponentKind
  markupBp: number
  taxRateBp: number
  discount: { kind: 'bp' | 'cents'; value: number }
  squadCostCents: number
  directCostCents: number
  items: SquadItem[]
  directCosts: DirectCost[]
}

export type PricingAlert =
  | { code: 'below_target'; gapBp: number }
  | { code: 'no_target' }
  | { code: 'cost_fallback'; itemIds: string[]; years: number[] }
  | { code: 'cost_not_available'; itemIds: string[] }
  | { code: 'below_reference'; itemIds: string[] }

export interface PricingSummary {
  totals: Totals
  marginOnNetBp: number | null
  marginOnGrossBp: number | null
  effectiveMarkupBp: number | null
  marginTargetBp: number | null
  targetGapBp: number | null
  fteHundredths: number
  alerts: PricingAlert[]
}

export interface Scenario {
  id: string
  name: string
  isPrimary: boolean
  components: Component[]
  summary: PricingSummary | null
  pricingError: string | null
}

export type BlockerCode =
  | 'no_cost'
  | 'cost_not_available'
  | 'client_inactive'
  | 'probability_missing'
  | 'validity_missing'
  | 'decrease_reason_missing'
  | 'pricing_error'

export interface RenewalInfo {
  kind: 'proposal' | 'manual'
  proposalId: string | null
  label: string
  previousGrossCents: number | null
  deltaCents: number | null
  deltaBp: number | null
}

export interface ProposalDetail {
  id: string
  version: number
  title: string
  buId: string
  buName: string
  clientId: string
  clientName: string
  clientActive: boolean
  billingModel: BillingModel
  startYear: number
  startMonth: number
  durationMonths: number
  periodLabel: string
  winProbabilityBp: number | null
  validUntil: string | null
  validity: Validity
  links: { docsUrl: string | null; commercialUrl: string | null }
  renewal: RenewalInfo | null
  decreaseReason: string | null
  status: ProposalStatus
  archivedAt: string | null
  outcome: { kind: 'won' | 'lost'; at: string; reason: string | null; comment: string | null } | null
  currentVersion: { id: string; number: number; rev: number; frozenAt: string | null; outcome: string | null }
  versions: { id: string; number: number; frozenAt: string | null; outcome: string | null; primaryName: string; grossCents: number | null; marginOnNetBp: number | null }[]
  decisions: { kind: string; versionNumber: number; authorName: string | null; origin: string; at: string; comment: string | null }[]
  scenarios: Scenario[]
  primaryScenarioId: string
  marginTargetBp: number | null
  blockers: { code: BlockerCode; itemCount?: number }[]
  events: ProposalEvent[]
  permissions: {
    canEdit: boolean
    canEditHeader: boolean
    canEditProbabilityAndValidity: boolean
    canApprove: boolean
    canSetOutcome: boolean
    canSeeCosts: boolean
    canArchive: boolean
  }
}

export interface HeaderValues {
  clientId: string
  title: string
  billingModel: BillingModel
  startYear: number
  startMonth: number
  durationMonths: number
  winProbabilityBp: number | null
  validUntil: string | null
  links: { docsUrl: string | null; commercialUrl: string | null }
  renewal: { kind: 'proposal'; proposalId: string } | { kind: 'manual'; label: string; previousGrossCents: number } | null
}

export interface RenewalCandidate {
  id: string
  title: string
  grossCents: number | null
}
