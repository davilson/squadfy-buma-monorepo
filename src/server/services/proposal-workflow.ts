import 'server-only'
import { assertApprovalComment, assertLossReason, assertRejectionComment } from '@/domain/proposal/approval'
import { transition, type ProposalEvent } from '@/domain/proposal/status'
import { assertSubmittable } from '@/domain/proposal/submission'
import { DomainError } from '@/domain/shared/errors'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { withTransaction, type DbSession } from '@/server/db/transaction'
import { clientsRepo } from '@/server/repositories/clients'
import { proposalVersionsRepo, type ProposalVersion } from '@/server/repositories/proposal-versions'
import { proposalsRepo, type Proposal } from '@/server/repositories/proposals'
import { buildSnapshot, primaryOf } from './proposal-pricing'
import { currentVersion, decision, loadProposal, renewalInfo } from './proposals'
import { DecisionInput, MarkLostInput, SubmitInput, TransitionInput } from './schemas/proposal'

/** Resultado do cenário principal congelado (o número aprovado é o do envio — ADR-008). */
function frozenPrimary(v: ProposalVersion) {
  const primary = primaryOf(v)
  const result = v.snapshot?.scenarios.find((s) => s.scenarioId === primary.id)?.result
  if (!result) throw new DomainError('invalid_transition', 'version has no snapshot')
  return { primary, result }
}

/** Totais auditáveis (sem custo por pessoa; nunca o snapshot — regra 20). */
const auditTotals = (v: ProposalVersion) => {
  const { primary, result } = frozenPrimary(v)
  return {
    versionNumber: v.number,
    scenario: primary.name,
    grossCents: result.totals.grossCents,
    netCents: result.totals.netCents,
    marginOnNetBp: result.marginOnNetBp,
    marginTargetBp: result.marginTargetBp,
  }
}

/** Nova versão em rascunho, copiada da atual (reprovar e revisar — regra 12). */
async function newDraftVersion(actor: Actor, p: Proposal, from: ProposalVersion, session: DbSession) {
  return proposalVersionsRepo.insert(
    {
      proposalId: p.id,
      number: from.number + 1,
      scenarios: from.scenarios.filter((s) => s.archivedAt === null),
      defaultsRef: from.defaultsRef,
      updatedBy: actor.profileId,
    },
    { session },
  )
}

async function audit(actor: Actor, p: Proposal, action: string, before: unknown, after: unknown, session: DbSession) {
  await record(actor, { action: `proposal.${action}`, entity: 'proposal', entityId: p.id, buIds: [p.buId], before, after }, { session })
}

export const proposalWorkflowService = {
  /**
   * Envio para aprovação: valida os bloqueios (regra 15), congela a versão com o snapshot de todos
   * os cenários ativos (regra 13) e muda o status. Tudo na mesma transação, com auditoria.
   */
  async submit(actor: Actor, raw: SubmitInput): Promise<void> {
    const input = SubmitInput.parse(raw)
    const p = await loadProposal(actor, input.id, 'proposal.edit')
    if (p.archivedAt) throw new DomainError('not_found', 'archived')
    const next = transition(p.status, 'submit')
    await withTransaction(async (session) => {
      const v = await currentVersion(p, { session })
      const { snapshot, priced } = await buildSnapshot(p, v, { session })
      const primary = primaryOf(v)
      const result = priced.scenarios.find((s) => s.scenario.id === primary.id)?.result ?? null
      if (!result) throw new DomainError('submission_blocked', 'primary scenario cannot be priced')
      const client = await clientsRepo.findById(p.clientId, { session })
      const reason = input.decreaseReason ?? p.decreaseReason
      const { delta } = await renewalInfo(p, result.totals.grossCents, { session })
      assertSubmittable({
        primary: result,
        clientActive: !!client && client.archivedAt === null,
        winProbabilityBp: p.winProbabilityBp,
        validUntil: p.validUntil,
        renewal: delta,
        decreaseReason: reason,
      })
      const frozen = await proposalVersionsRepo.freeze(v.id, snapshot, { session })
      await proposalsRepo.update(
        p.id,
        input.expectedVersion,
        { status: next, ...(input.decreaseReason ? { decreaseReason: input.decreaseReason } : {}) },
        decision(actor, 'submitted', v.number),
        { session },
      )
      await audit(actor, p, 'submit', { status: p.status }, { status: next, ...auditTotals(frozen), decreaseReason: reason }, session)
    })
  },

  /** Só o Diretor da BU aprova (Diretoria geral não). Abaixo da meta ou sem meta: comentário obrigatório. */
  async approve(actor: Actor, raw: DecisionInput): Promise<void> {
    const input = DecisionInput.parse(raw)
    const p = await loadProposal(actor, input.id, 'proposal.approve')
    const next = transition(p.status, 'approve')
    await withTransaction(async (session) => {
      const v = await currentVersion(p, { session })
      const { result } = frozenPrimary(v)
      assertApprovalComment(input.comment, result.marginOnNetBp, result.marginTargetBp)
      await proposalVersionsRepo.setOutcome(v.id, 'approved', { session })
      await proposalsRepo.update(p.id, input.expectedVersion, { status: next }, decision(actor, 'approved', v.number, input.comment), { session })
      await audit(actor, p, 'approve', { status: p.status }, { status: next, ...auditTotals(v), comment: input.comment }, session)
    })
  },

  /** Reprovar: comentário obrigatório; a versão fica congelada como reprovada e nasce a N+1 em rascunho. */
  async reject(actor: Actor, raw: DecisionInput): Promise<{ versionNumber: number }> {
    const input = DecisionInput.parse(raw)
    assertRejectionComment(input.comment)
    const p = await loadProposal(actor, input.id, 'proposal.approve')
    const next = transition(p.status, 'reject')
    return withTransaction(async (session) => {
      const v = await currentVersion(p, { session })
      await proposalVersionsRepo.setOutcome(v.id, 'rejected', { session })
      const draft = await newDraftVersion(actor, p, v, session)
      await proposalsRepo.update(
        p.id,
        input.expectedVersion,
        { status: next, currentVersionId: draft.id, currentVersionNumber: draft.number },
        decision(actor, 'rejected', v.number, input.comment),
        { session },
      )
      await audit(actor, p, 'reject', { status: p.status, versionNumber: v.number }, { status: next, versionNumber: draft.number, comment: input.comment }, session)
      return { versionNumber: draft.number }
    })
  },

  /** Revisar (aprovada, enviada, em negociação): versão atual substituída, N+1 em rascunho, nova aprovação. */
  async revise(actor: Actor, raw: TransitionInput): Promise<{ versionNumber: number }> {
    const input = TransitionInput.parse(raw)
    const p = await loadProposal(actor, input.id, 'proposal.edit')
    const next = transition(p.status, 'revise')
    return withTransaction(async (session) => {
      const v = await currentVersion(p, { session })
      await proposalVersionsRepo.setOutcome(v.id, 'superseded', { session })
      const draft = await newDraftVersion(actor, p, v, session)
      await proposalsRepo.update(
        p.id,
        input.expectedVersion,
        { status: next, currentVersionId: draft.id, currentVersionNumber: draft.number },
        decision(actor, 'revised', draft.number),
        { session },
      )
      await audit(actor, p, 'revise', { status: p.status, versionNumber: v.number }, { status: next, versionNumber: draft.number }, session)
      return { versionNumber: draft.number }
    })
  },

  async markSent(actor: Actor, raw: TransitionInput): Promise<void> {
    await simpleTransition(actor, raw, 'mark_sent', 'sent', 'proposal.edit')
  },

  async markNegotiating(actor: Actor, raw: TransitionInput): Promise<void> {
    await simpleTransition(actor, raw, 'mark_negotiating', 'negotiating', 'proposal.edit')
  },

  /** Ganha: só registra status, data e versão final (projeto e parcelas na Fase 3 do produto). */
  async markWon(actor: Actor, raw: TransitionInput): Promise<void> {
    const input = TransitionInput.parse(raw)
    const p = await loadProposal(actor, input.id, 'proposal.set_outcome')
    const next = transition(p.status, 'mark_won')
    await withTransaction(async (session) => {
      const v = await currentVersion(p, { session })
      await proposalsRepo.update(
        p.id,
        input.expectedVersion,
        { status: next, outcome: { kind: 'won', at: new Date(), versionId: v.id, reason: null, comment: null } },
        decision(actor, 'won', v.number),
        { session },
      )
      await audit(actor, p, 'mark_won', { status: p.status }, { status: next, ...auditTotals(v) }, session)
    })
  },

  /** Perdida: motivo obrigatório; "outro" exige comentário (regra 17). Vale de qualquer status aberto. */
  async markLost(actor: Actor, raw: MarkLostInput): Promise<void> {
    const input = MarkLostInput.parse(raw)
    assertLossReason(input.reason, input.comment)
    const p = await loadProposal(actor, input.id, 'proposal.set_outcome')
    const next = transition(p.status, 'mark_lost')
    await withTransaction(async (session) => {
      const v = await currentVersion(p, { session })
      await proposalsRepo.update(
        p.id,
        input.expectedVersion,
        { status: next, outcome: { kind: 'lost', at: new Date(), versionId: v.id, reason: input.reason, comment: input.comment } },
        decision(actor, 'lost', v.number, input.comment),
        { session },
      )
      await audit(actor, p, 'mark_lost', { status: p.status }, { status: next, reason: input.reason, comment: input.comment }, session)
    })
  },
}

async function simpleTransition(
  actor: Actor,
  raw: TransitionInput,
  event: ProposalEvent,
  kind: 'sent' | 'negotiating',
  action: 'proposal.edit',
): Promise<void> {
  const input = TransitionInput.parse(raw)
  const p = await loadProposal(actor, input.id, action)
  const next = transition(p.status, event)
  await withTransaction(async (session) => {
    await proposalsRepo.update(p.id, input.expectedVersion, { status: next }, decision(actor, kind, p.currentVersionNumber), { session })
    await audit(actor, p, event, { status: p.status }, { status: next }, session)
  })
}
