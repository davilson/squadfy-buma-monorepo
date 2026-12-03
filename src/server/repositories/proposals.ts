import 'server-only'
import type { QueryFilter } from 'mongoose'
import { bp, type Bp } from '@/domain/money/bp'
import { cents, type Cents } from '@/domain/money/cents'
import type { LossReason } from '@/domain/proposal/approval'
import type { ProposalStatus } from '@/domain/proposal/status'
import { DomainError } from '@/domain/shared/errors'
import {
  asBusinessUnitId,
  asClientId,
  asProposalId,
  asProposalVersionId,
  asUserProfileId,
  type BusinessUnitId,
  type ClientId,
  type ProposalId,
  type ProposalVersionId,
  type UserProfileId,
} from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import { proposalModel, type BillingModel, type DecisionKind, type ProposalDoc } from '@/server/db/models/proposal'
import type { DbSession } from '@/server/db/transaction'
import { toObjectId } from './errors'

export type Renewal =
  | { kind: 'proposal'; proposalId: ProposalId }
  | { kind: 'manual'; label: string; previousGrossCents: Cents }

export interface Decision {
  kind: DecisionKind
  versionNumber: number
  by: UserProfileId | null
  origin: 'screen' | 'agent' | 'system'
  at: Date
  comment: string | null
}

export interface ProposalOutcome {
  kind: 'won' | 'lost'
  at: Date
  versionId: ProposalVersionId
  reason: LossReason | null
  comment: string | null
}

export interface Proposal {
  id: ProposalId
  buId: BusinessUnitId
  clientId: ClientId
  title: string
  billingModel: BillingModel
  startYear: number
  startMonth: number
  durationMonths: number
  winProbabilityBp: Bp | null
  validUntil: Date | null
  links: { docsUrl: string | null; commercialUrl: string | null }
  renewal: Renewal | null
  decreaseReason: string | null
  status: ProposalStatus
  currentVersionId: ProposalVersionId | null
  currentVersionNumber: number
  ownerProfileId: UserProfileId
  outcome: ProposalOutcome | null
  decisions: Decision[]
  version: number
  archivedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

/** Campos do cabeçalho que a tela edita. */
export type ProposalHeader = Pick<
  Proposal,
  | 'clientId'
  | 'title'
  | 'billingModel'
  | 'startYear'
  | 'startMonth'
  | 'durationMonths'
  | 'winProbabilityBp'
  | 'validUntil'
  | 'links'
  | 'renewal'
>

type Opts = { session?: DbSession }

const toRenewal = (r: ProposalDoc['renewal']): Renewal | null => {
  if (!r) return null
  if (r.kind === 'proposal' && r.proposalId) return { kind: 'proposal', proposalId: asProposalId(r.proposalId.toHexString()) }
  return { kind: 'manual', label: r.label ?? '', previousGrossCents: cents(r.previousGrossCents ?? 0) }
}

const toDomain = (d: ProposalDoc): Proposal => ({
  id: asProposalId(d._id.toHexString()),
  buId: asBusinessUnitId(d.buId.toHexString()),
  clientId: asClientId(d.clientId.toHexString()),
  title: d.title,
  billingModel: d.billingModel,
  startYear: d.startYear,
  startMonth: d.startMonth,
  durationMonths: d.durationMonths,
  winProbabilityBp: d.winProbabilityBp === null ? null : bp(d.winProbabilityBp),
  validUntil: d.validUntil ?? null,
  links: { docsUrl: d.links?.docsUrl ?? null, commercialUrl: d.links?.commercialUrl ?? null },
  renewal: toRenewal(d.renewal),
  decreaseReason: d.decreaseReason ?? null,
  status: d.status,
  currentVersionId: d.currentVersionId ? asProposalVersionId(d.currentVersionId.toHexString()) : null,
  currentVersionNumber: d.currentVersionNumber,
  ownerProfileId: asUserProfileId(d.ownerProfileId.toHexString()),
  outcome: d.outcome
    ? {
        kind: d.outcome.kind,
        at: d.outcome.at,
        versionId: asProposalVersionId(d.outcome.versionId.toHexString()),
        reason: d.outcome.reason ?? null,
        comment: d.outcome.comment ?? null,
      }
    : null,
  decisions: (d.decisions ?? []).map((x) => ({
    kind: x.kind,
    versionNumber: x.versionNumber,
    by: x.by ? asUserProfileId(x.by.toHexString()) : null,
    origin: x.origin,
    at: x.at,
    comment: x.comment ?? null,
  })),
  version: d.version,
  archivedAt: d.archivedAt ?? null,
  createdAt: d.createdAt,
  updatedAt: d.updatedAt,
})

const renewalDoc = (r: Renewal | null) =>
  r === null
    ? null
    : r.kind === 'proposal'
      ? { kind: 'proposal', proposalId: toObjectId(r.proposalId), label: null, previousGrossCents: null }
      : { kind: 'manual', proposalId: null, label: r.label, previousGrossCents: r.previousGrossCents }

const headerDoc = (h: Partial<ProposalHeader>) => ({
  ...h,
  ...(h.clientId ? { clientId: toObjectId(h.clientId) } : {}),
  ...('renewal' in h ? { renewal: renewalDoc(h.renewal ?? null) } : {}),
})

const decisionDoc = (d: Decision) => ({ ...d, by: d.by ? toObjectId(d.by) : null })

async function model() {
  return proposalModel(await getConnection())
}

export interface ProposalListFilter {
  /** `null` = todas as BUs. */
  buIds: readonly string[] | null
  statuses?: readonly ProposalStatus[]
  clientId?: string | null
  includeArchived?: boolean
}

export const proposalsRepo = {
  async insert(
    input: ProposalHeader & { buId: string; ownerProfileId: string; decisions: Decision[] },
    opts: { session: DbSession },
  ): Promise<Proposal> {
    const M = await model()
    const doc = await new M({
      ...headerDoc(input),
      buId: toObjectId(input.buId),
      ownerProfileId: toObjectId(input.ownerProfileId),
      status: 'draft',
      currentVersionNumber: 1,
      decisions: input.decisions.map(decisionDoc),
    }).save({ session: opts.session })
    return toDomain(doc.toObject() as unknown as ProposalDoc)
  },

  async findById(id: string, opts: Opts = {}): Promise<Proposal | null> {
    const M = await model()
    const doc = await M.findById(toObjectId(id)).session(opts.session ?? null).lean<ProposalDoc>()
    return doc ? toDomain(doc) : null
  },

  async findByIds(ids: readonly string[], opts: Opts = {}): Promise<Proposal[]> {
    if (ids.length === 0) return []
    const M = await model()
    const docs = await M.find({ _id: { $in: ids.map(toObjectId) } }).session(opts.session ?? null).lean<ProposalDoc[]>()
    return docs.map(toDomain)
  },

  /** Mais recentes primeiro. */
  async list(filter: ProposalListFilter, opts: Opts = {}): Promise<Proposal[]> {
    if (filter.buIds && filter.buIds.length === 0) return []
    const M = await model()
    const q: Record<string, unknown> = {}
    if (!filter.includeArchived) q.archivedAt = null
    if (filter.buIds) q.buId = { $in: filter.buIds.map(toObjectId) }
    if (filter.statuses) q.status = { $in: filter.statuses }
    if (filter.clientId) q.clientId = toObjectId(filter.clientId)
    const docs = await M.find(q as QueryFilter<ProposalDoc>)
      .sort({ updatedAt: -1 })
      .session(opts.session ?? null)
      .lean<ProposalDoc[]>()
    return docs.map(toDomain)
  },

  /**
   * Atualização com controle otimista (`version`). Divergiu → `conflict`. Arquivada → `not_found`.
   * `decision` entra no histórico append-only (`$push`).
   */
  async update(
    id: string,
    expectedVersion: number,
    patch: Partial<ProposalHeader> & {
      status?: ProposalStatus
      currentVersionId?: string
      currentVersionNumber?: number
      decreaseReason?: string | null
      outcome?: Omit<ProposalOutcome, 'versionId'> & { versionId: string }
      archivedAt?: Date
    },
    decision: Decision | null,
    opts: { session: DbSession },
  ): Promise<Proposal> {
    const M = await model()
    const { currentVersionId, outcome, ...rest } = patch
    const $set: Record<string, unknown> = { ...headerDoc(rest) }
    if (currentVersionId) $set.currentVersionId = toObjectId(currentVersionId)
    if (outcome) $set.outcome = { ...outcome, versionId: toObjectId(outcome.versionId) }
    const update: Record<string, unknown> = { $set, $inc: { version: 1 } }
    if (decision) update.$push = { decisions: decisionDoc(decision) }
    const doc = await M.findOneAndUpdate(
      { _id: toObjectId(id), version: expectedVersion, archivedAt: null } as QueryFilter<ProposalDoc>,
      update,
      { returnDocument: 'after', session: opts.session, runValidators: true },
    ).lean<ProposalDoc>()
    if (!doc) {
      const exists = await M.findOne({ _id: toObjectId(id), archivedAt: null }).session(opts.session).lean()
      throw exists ? new DomainError('conflict', 'stale proposal version') : new DomainError('not_found', 'proposal not found')
    }
    return toDomain(doc)
  },

  /** Propostas ganhas da BU e do cliente (candidatas a "contrato anterior" da renovação). */
  async listWon(buId: string, clientId: string, opts: Opts = {}): Promise<Proposal[]> {
    const M = await model()
    const docs = await M.find({ buId: toObjectId(buId), clientId: toObjectId(clientId), status: 'won', archivedAt: null })
      .sort({ updatedAt: -1 })
      .session(opts.session ?? null)
      .lean<ProposalDoc[]>()
    return docs.map(toDomain)
  },
}
