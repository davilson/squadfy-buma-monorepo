import type { Bp } from '../money/bp'
import { DomainError } from '../shared/errors'

/** Comentário obrigatório ao aprovar: margem abaixo da meta **ou** BU sem meta (context regra 16). */
export function approvalCommentRequired(marginOnNetBp: Bp | null, marginTargetBp: Bp | null): boolean {
  if (marginTargetBp === null || marginOnNetBp === null) return true
  return marginOnNetBp < marginTargetBp
}

const filled = (comment: string | null | undefined) => typeof comment === 'string' && comment.trim().length > 0

export function assertApprovalComment(comment: string | null | undefined, marginOnNetBp: Bp | null, marginTargetBp: Bp | null): void {
  if (approvalCommentRequired(marginOnNetBp, marginTargetBp) && !filled(comment)) {
    throw new DomainError('comment_required', 'approval below target needs a comment')
  }
}

/** Reprovar sempre exige comentário. */
export function assertRejectionComment(comment: string | null | undefined): void {
  if (!filled(comment)) throw new DomainError('comment_required', 'rejection needs a comment')
}

export const LOSS_REASONS = ['price', 'scope', 'deadline', 'competition', 'other'] as const
export type LossReason = (typeof LOSS_REASONS)[number]

/** Perda: motivo obrigatório; com "outro", comentário obrigatório (context regra 17). */
export function assertLossReason(reason: LossReason, comment: string | null | undefined): void {
  if (!(LOSS_REASONS as readonly string[]).includes(reason)) throw new DomainError('validation_error', 'invalid loss reason')
  if (reason === 'other' && !filled(comment)) throw new DomainError('comment_required', 'loss reason other needs a comment')
}
