import 'server-only'
import type { QueryFilter } from 'mongoose'
import { bp } from '@/domain/money/bp'
import { cents } from '@/domain/money/cents'
import type { ComponentInput, Discount } from '@/domain/pricing/components'
import type { VersionSnapshot } from '@/domain/proposal/snapshot'
import { DomainError } from '@/domain/shared/errors'
import { asProposalId, asProposalVersionId, type ProposalId, type ProposalVersionId } from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import {
  proposalVersionModel,
  type ComponentDoc,
  type ProposalVersionDoc,
  type ScenarioDoc,
  type VersionOutcome,
} from '@/server/db/models/proposal-version'
import type { DbSession } from '@/server/db/transaction'
import { toObjectId } from './errors'

export interface Scenario {
  id: string
  name: string
  isPrimary: boolean
  archivedAt: Date | null
  components: ComponentInput[]
}

export interface ProposalVersion {
  id: ProposalVersionId
  proposalId: ProposalId
  number: number
  scenarios: Scenario[]
  defaultsRef: { fiscalYear: number; revision: number } | null
  frozenAt: Date | null
  snapshot: VersionSnapshot | null
  outcome: VersionOutcome | null
  rev: number
  updatedBy: string | null
  createdAt: Date
  updatedAt: Date
}

type Opts = { session?: DbSession }

const toComponent = (c: ComponentDoc): ComponentInput => ({
  kind: c.kind,
  markupBp: bp(c.markupBp),
  taxRateBp: bp(c.taxRateBp),
  discount: (c.discount.kind === 'bp' ? { kind: 'bp', value: bp(c.discount.value) } : { kind: 'cents', value: cents(c.discount.value) }) as Discount,
  squadItems: c.squadItems.map((i) => ({
    id: i.id,
    kind: i.kind,
    providerId: i.providerId ? i.providerId.toHexString() : null,
    positionId: i.positionId.toHexString(),
    dedicationBp: bp(i.dedicationBp),
    startOffset: i.startOffset,
    months: i.months,
  })),
  directCosts: c.directCosts.map((d) => ({ ...d, amountCents: cents(d.amountCents) })),
})

const toScenario = (s: ScenarioDoc): Scenario => ({
  id: s.id,
  name: s.name,
  isPrimary: s.isPrimary,
  archivedAt: s.archivedAt ?? null,
  components: s.components.map(toComponent),
})

const toDomain = (d: ProposalVersionDoc): ProposalVersion => ({
  id: asProposalVersionId(d._id.toHexString()),
  proposalId: asProposalId(d.proposalId.toHexString()),
  number: d.number,
  scenarios: d.scenarios.map(toScenario),
  defaultsRef: d.defaultsRef ? { fiscalYear: d.defaultsRef.fiscalYear, revision: d.defaultsRef.revision } : null,
  frozenAt: d.frozenAt ?? null,
  snapshot: d.snapshot ?? null,
  outcome: d.outcome ?? null,
  rev: d.rev,
  updatedBy: d.updatedBy ? d.updatedBy.toHexString() : null,
  createdAt: d.createdAt,
  updatedAt: d.updatedAt,
})

export const scenarioDoc = (s: Scenario) => ({
  id: s.id,
  name: s.name,
  isPrimary: s.isPrimary,
  archivedAt: s.archivedAt,
  components: s.components.map((c) => ({
    kind: c.kind,
    markupBp: c.markupBp,
    taxRateBp: c.taxRateBp,
    discount: { kind: c.discount.kind, value: c.discount.value },
    squadItems: c.squadItems.map((i) => ({
      id: i.id,
      kind: i.kind,
      providerId: i.providerId ? toObjectId(i.providerId) : null,
      positionId: toObjectId(i.positionId),
      dedicationBp: i.dedicationBp,
      startOffset: i.startOffset,
      months: i.months,
    })),
    directCosts: c.directCosts.map((d) => ({ ...d })),
  })),
})

async function model() {
  return proposalVersionModel(await getConnection())
}

/**
 * Versões da proposta. Só versões **não congeladas** mudam cenários (ADR-008); depois do envio,
 * só `outcome` pode mudar. Controle otimista por `rev`.
 */
export const proposalVersionsRepo = {
  async insert(
    input: { proposalId: string; number: number; scenarios: Scenario[]; defaultsRef: ProposalVersion['defaultsRef']; updatedBy: string },
    opts: { session: DbSession },
  ): Promise<ProposalVersion> {
    const M = await model()
    const doc = await new M({
      proposalId: toObjectId(input.proposalId),
      number: input.number,
      scenarios: input.scenarios.map(scenarioDoc),
      defaultsRef: input.defaultsRef,
      updatedBy: toObjectId(input.updatedBy),
    }).save({ session: opts.session })
    return toDomain(doc.toObject() as unknown as ProposalVersionDoc)
  },

  async findById(id: string, opts: Opts = {}): Promise<ProposalVersion | null> {
    const M = await model()
    const doc = await M.findById(toObjectId(id)).session(opts.session ?? null).lean<ProposalVersionDoc>()
    return doc ? toDomain(doc) : null
  },

  async findByIds(ids: readonly string[], opts: Opts = {}): Promise<ProposalVersion[]> {
    if (ids.length === 0) return []
    const M = await model()
    const docs = await M.find({ _id: { $in: ids.map(toObjectId) } }).session(opts.session ?? null).lean<ProposalVersionDoc[]>()
    return docs.map(toDomain)
  },

  /** Todas as versões da proposta, da mais antiga para a mais nova. */
  async listByProposal(proposalId: string, opts: Opts = {}): Promise<ProposalVersion[]> {
    const M = await model()
    const docs = await M.find({ proposalId: toObjectId(proposalId) })
      .sort({ number: 1 })
      .session(opts.session ?? null)
      .lean<ProposalVersionDoc[]>()
    return docs.map(toDomain)
  },

  /** Substitui os cenários de uma versão viva. Congelada → `version_frozen`; `rev` divergente → `conflict`. */
  async saveScenarios(
    id: string,
    expectedRev: number,
    scenarios: Scenario[],
    updatedBy: string,
    opts: { session: DbSession },
  ): Promise<ProposalVersion> {
    const M = await model()
    const doc = await M.findOneAndUpdate(
      { _id: toObjectId(id), rev: expectedRev, frozenAt: null } as QueryFilter<ProposalVersionDoc>,
      { $set: { scenarios: scenarios.map(scenarioDoc), updatedBy: toObjectId(updatedBy) }, $inc: { rev: 1 } },
      { returnDocument: 'after', session: opts.session, runValidators: true },
    ).lean<ProposalVersionDoc>()
    if (doc) return toDomain(doc)
    const current = await M.findById(toObjectId(id)).session(opts.session).lean<ProposalVersionDoc>()
    if (!current) throw new DomainError('not_found', 'version not found')
    if (current.frozenAt) throw new DomainError('version_frozen', 'version is frozen')
    throw new DomainError('conflict', 'stale version rev')
  },

  /** Congela a versão com o snapshot (envio para aprovação). Só uma vez. */
  async freeze(id: string, snapshot: VersionSnapshot, opts: { session: DbSession }): Promise<ProposalVersion> {
    const M = await model()
    const doc = await M.findOneAndUpdate(
      { _id: toObjectId(id), frozenAt: null } as QueryFilter<ProposalVersionDoc>,
      { $set: { frozenAt: new Date(), snapshot }, $inc: { rev: 1 } },
      { returnDocument: 'after', session: opts.session },
    ).lean<ProposalVersionDoc>()
    if (!doc) throw new DomainError('version_frozen', 'version already frozen')
    return toDomain(doc)
  },

  /** Desfecho da versão congelada: aprovada, reprovada ou substituída pela revisão. */
  async setOutcome(id: string, outcome: VersionOutcome, opts: { session: DbSession }): Promise<void> {
    const M = await model()
    const res = await M.updateOne(
      { _id: toObjectId(id), frozenAt: { $ne: null } } as QueryFilter<ProposalVersionDoc>,
      { $set: { outcome } },
      { session: opts.session },
    )
    if (res.matchedCount !== 1) throw new DomainError('invalid_transition', 'version not frozen')
  },
}
