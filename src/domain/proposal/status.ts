import { DomainError } from '../shared/errors'

/** Funil da proposta (BUSINESS_LOGIC §3; SALES_PROCESS). */
export const PROPOSAL_STATUSES = ['draft', 'in_approval', 'approved', 'sent', 'negotiating', 'won', 'lost'] as const
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number]

/** Status "abertos": entram no pipeline e no kanban. */
export const OPEN_STATUSES = ['draft', 'in_approval', 'approved', 'sent', 'negotiating'] as const satisfies readonly ProposalStatus[]

export const PROPOSAL_EVENTS = [
  'submit',
  'approve',
  'reject',
  'mark_sent',
  'mark_negotiating',
  'revise',
  'mark_won',
  'mark_lost',
] as const
export type ProposalEvent = (typeof PROPOSAL_EVENTS)[number]

/**
 * Máquina de estados (context regra 14):
 *   draft → in_approval (submit) · in_approval → approved (approve) | draft (reject, cria N+1)
 *   approved → sent · sent → negotiating · approved|sent|negotiating → draft (revise, cria N+1)
 *   sent|negotiating → won · draft|in_approval|approved|sent|negotiating → lost
 */
const TRANSITIONS: Readonly<Record<ProposalEvent, { from: readonly ProposalStatus[]; to: ProposalStatus }>> = {
  submit: { from: ['draft'], to: 'in_approval' },
  approve: { from: ['in_approval'], to: 'approved' },
  reject: { from: ['in_approval'], to: 'draft' },
  mark_sent: { from: ['approved'], to: 'sent' },
  mark_negotiating: { from: ['sent'], to: 'negotiating' },
  revise: { from: ['approved', 'sent', 'negotiating'], to: 'draft' },
  mark_won: { from: ['sent', 'negotiating'], to: 'won' },
  mark_lost: { from: ['draft', 'in_approval', 'approved', 'sent', 'negotiating'], to: 'lost' },
}

export function canTransition(status: ProposalStatus, event: ProposalEvent): boolean {
  return TRANSITIONS[event].from.includes(status)
}

export function transition(status: ProposalStatus, event: ProposalEvent): ProposalStatus {
  if (!canTransition(status, event)) {
    throw new DomainError('invalid_transition', `cannot ${event} from ${status}`, { status, event })
  }
  return TRANSITIONS[event].to
}

export function availableEvents(status: ProposalStatus): ProposalEvent[] {
  return PROPOSAL_EVENTS.filter((e) => canTransition(status, e))
}

/** Eventos que congelam a versão atual / criam a versão N+1. */
export const FREEZING_EVENTS: readonly ProposalEvent[] = ['submit']
export const NEW_VERSION_EVENTS: readonly ProposalEvent[] = ['reject', 'revise']

export function isFinal(status: ProposalStatus): boolean {
  return status === 'won' || status === 'lost'
}

export function isOpen(status: ProposalStatus): boolean {
  return (OPEN_STATUSES as readonly ProposalStatus[]).includes(status)
}

/** Só rascunho pode ser arquivado (nunca apagado — regra crítica 7). */
export function canArchive(status: ProposalStatus): boolean {
  return status === 'draft'
}

/** Rascunho é vivo; validade e probabilidade continuam editáveis enquanto a proposta está aberta e aprovada. */
export function canEditHeader(status: ProposalStatus): boolean {
  return status === 'draft'
}

export function canEditProbabilityAndValidity(status: ProposalStatus): boolean {
  return status === 'draft' || status === 'approved' || status === 'sent' || status === 'negotiating'
}
