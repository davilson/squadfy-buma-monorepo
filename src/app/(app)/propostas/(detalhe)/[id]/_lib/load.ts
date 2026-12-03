import 'server-only'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { isDomainError } from '@/domain/shared/errors'
import { requireActor } from '@/server/auth/get-actor'
import { proposalsService } from '@/server/services/proposals'

/**
 * Detalhe da proposta, uma vez por requisição (layout + página). Fora do escopo ou inexistente →
 * 404, sem revelar se a proposta existe em outra BU (feedback-states 1.4.0).
 */
export const loadProposalDetail = cache(async (id: string) => {
  const actor = await requireActor()
  try {
    return await proposalsService.get(actor, id)
  } catch (error) {
    if (isDomainError(error) && (error.code === 'forbidden' || error.code === 'not_found')) notFound()
    throw error
  }
})
