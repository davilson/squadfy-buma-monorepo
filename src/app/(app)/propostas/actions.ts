'use server'

import { revalidatePath } from 'next/cache'
import { proposalsService } from '@/server/services/proposals'
import type { CreateProposalInput } from '@/server/services/schemas/proposal'
import { runAction } from '../_lib/run-action'

export async function createProposal(input: CreateProposalInput) {
  const r = await runAction((actor) => proposalsService.create(actor, input))
  if (r.ok) revalidatePath('/propostas')
  return r
}

export async function loadRenewalCandidates(input: { buId: string; clientId: string }) {
  return runAction((actor) => proposalsService.renewalCandidates(actor, input))
}
