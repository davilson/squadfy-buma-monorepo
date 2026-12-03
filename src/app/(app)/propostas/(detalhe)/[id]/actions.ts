'use server'

import { revalidatePath } from 'next/cache'
import { proposalWorkflowService as wf } from '@/server/services/proposal-workflow'
import { proposalsService } from '@/server/services/proposals'
import type {
  ArchiveProposalInput,
  DecisionInput,
  DecreaseReasonInput,
  MarkLostInput,
  SubmitInput,
  TransitionInput,
  UpdateHeaderInput,
} from '@/server/services/schemas/proposal'
import { runAction } from '../../../_lib/run-action'

const done = <T extends { ok: boolean }>(id: string, r: T) => {
  if (r.ok) {
    revalidatePath(`/propostas/${id}`, 'layout')
    revalidatePath('/propostas')
  }
  return r
}

export async function updateProposalHeader(input: UpdateHeaderInput) {
  return done(input.id, await runAction((a) => proposalsService.updateHeader(a, input)))
}
export async function saveDecreaseReason(input: DecreaseReasonInput) {
  return done(input.id, await runAction((a) => proposalsService.saveDecreaseReason(a, input)))
}
export async function archiveProposal(input: ArchiveProposalInput) {
  return done(input.id, await runAction((a) => proposalsService.archive(a, input)))
}
export async function submitProposal(input: SubmitInput) {
  return done(input.id, await runAction((a) => wf.submit(a, input)))
}
export async function approveProposal(input: DecisionInput) {
  return done(input.id, await runAction((a) => wf.approve(a, input)))
}
export async function rejectProposal(input: DecisionInput) {
  return done(input.id, await runAction((a) => wf.reject(a, input)))
}
export async function reviseProposal(input: TransitionInput) {
  return done(input.id, await runAction((a) => wf.revise(a, input)))
}
export async function markProposalSent(input: TransitionInput) {
  return done(input.id, await runAction((a) => wf.markSent(a, input)))
}
export async function markProposalNegotiating(input: TransitionInput) {
  return done(input.id, await runAction((a) => wf.markNegotiating(a, input)))
}
export async function markProposalWon(input: TransitionInput) {
  return done(input.id, await runAction((a) => wf.markWon(a, input)))
}
export async function markProposalLost(input: MarkLostInput) {
  return done(input.id, await runAction((a) => wf.markLost(a, input)))
}
