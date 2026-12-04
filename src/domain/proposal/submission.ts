import type { Bp } from '../money/bp'
import type { PricingResult } from '../pricing/proposal-pricing'
import { DomainError } from '../shared/errors'
import { decreaseReasonRequired, type RenewalDelta } from './renewal'

/** Bloqueios de envio (context regra 15), na ordem em que aparecem na tela. */
export type SubmissionBlocker =
  | { readonly code: 'no_cost' }
  | { readonly code: 'cost_not_available'; readonly itemCount: number }
  | { readonly code: 'client_inactive' }
  | { readonly code: 'probability_missing' }
  | { readonly code: 'validity_missing' }
  | { readonly code: 'decrease_reason_missing' }

export interface SubmissionInput {
  readonly primary: PricingResult
  readonly clientActive: boolean
  readonly winProbabilityBp: Bp | null
  readonly validUntil: Date | null
  readonly renewal: RenewalDelta | null
  readonly decreaseReason: string | null
}

export function submissionBlockers(input: SubmissionInput): SubmissionBlocker[] {
  const blockers: SubmissionBlocker[] = []
  if (!input.primary.components.some((c) => c.costCents > 0)) blockers.push({ code: 'no_cost' })
  const missing = input.primary.components.flatMap((c) => c.items).filter((i) => i.missing).length
  if (missing > 0) blockers.push({ code: 'cost_not_available', itemCount: missing })
  if (!input.clientActive) blockers.push({ code: 'client_inactive' })
  if (input.winProbabilityBp === null) blockers.push({ code: 'probability_missing' })
  if (!input.validUntil) blockers.push({ code: 'validity_missing' })
  if (decreaseReasonRequired(input.renewal) && !input.decreaseReason?.trim()) {
    blockers.push({ code: 'decrease_reason_missing' })
  }
  return blockers
}

export function assertSubmittable(input: SubmissionInput): void {
  const blockers = submissionBlockers(input)
  if (blockers.length > 0) {
    throw new DomainError('submission_blocked', 'proposal has submission blockers', { blockers: blockers.map((b) => b.code) })
  }
}
