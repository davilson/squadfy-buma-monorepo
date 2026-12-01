import 'server-only'
import { BLOCKING_STATUSES, type ProviderStatus } from '@/domain/registry/provider-status'
import { DomainError } from '@/domain/shared/errors'
import {
  asBusinessUnitId,
  asPositionId,
  asProviderId,
  type BusinessUnitId,
  type PositionId,
  type ProviderId,
} from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import { providerModel, type ProviderDoc } from '@/server/db/models/provider'
import type { DbSession } from '@/server/db/transaction'
import { toObjectId } from './errors'

export interface Provider {
  id: ProviderId
  name: string
  email: string | null
  positionId: PositionId
  buId: BusinessUnitId
  status: ProviderStatus
  startDate: Date | null
  endDate: Date | null
  archivedAt: Date | null
  version: number
}

export interface ProviderInput {
  name: string
  email: string | null
  positionId: string
  buId: string
  status: ProviderStatus
  startDate: Date | null
  endDate: Date | null
}

const toDomain = (d: ProviderDoc): Provider => ({
  id: asProviderId(d._id.toHexString()),
  name: d.name,
  email: d.email ?? null,
  positionId: asPositionId(d.positionId.toHexString()),
  buId: asBusinessUnitId(d.buId.toHexString()),
  status: d.status,
  startDate: d.startDate ?? null,
  endDate: d.endDate ?? null,
  archivedAt: d.archivedAt ?? null,
  version: d.version,
})

const toDoc = (i: Partial<ProviderInput>) => ({
  ...i,
  ...(i.positionId ? { positionId: toObjectId(i.positionId) } : {}),
  ...(i.buId ? { buId: toObjectId(i.buId) } : {}),
})

type Opts = { session?: DbSession }

async function model() {
  return providerModel(await getConnection())
}

async function countBy(field: '$buId' | '$positionId', opts: Opts): Promise<Map<string, number>> {
  const M = await model()
  const rows = await M.aggregate<{ _id: { toHexString(): string }; n: number }>([
    { $match: { status: { $in: BLOCKING_STATUSES }, archivedAt: null } },
    { $group: { _id: field, n: { $sum: 1 } } },
  ]).session(opts.session ?? null)
  return new Map(rows.map((r) => [r._id.toHexString(), r.n]))
}

export const providersRepo = {
  /** Prestadores das BUs informadas (null = todas), por nome. */
  async list(
    filter: { buIds: readonly string[] | null; statuses?: readonly ProviderStatus[] },
    opts: Opts = {},
  ): Promise<Provider[]> {
    if (filter.buIds && filter.buIds.length === 0) return []
    const M = await model()
    const q: Record<string, unknown> = { archivedAt: null }
    if (filter.buIds) q.buId = { $in: filter.buIds.map(toObjectId) }
    if (filter.statuses) q.status = { $in: filter.statuses }
    const docs = await M.find(q)
      .sort({ name: 1 })
      .collation({ locale: 'pt' })
      .session(opts.session ?? null)
      .lean<ProviderDoc[]>()
    return docs.map(toDomain)
  },

  async findById(id: string, opts: Opts = {}): Promise<Provider | null> {
    const M = await model()
    const doc = await M.findOne({ _id: toObjectId(id), archivedAt: null })
      .session(opts.session ?? null)
      .lean<ProviderDoc>()
    return doc ? toDomain(doc) : null
  },

  async insert(input: ProviderInput, opts: Opts = {}): Promise<Provider> {
    const M = await model()
    const [doc] = await M.create([toDoc(input)], { session: opts.session })
    if (!doc) throw new Error('insert returned no document')
    return toDomain(doc.toObject() as ProviderDoc)
  },

  async update(
    id: string,
    expectedVersion: number,
    changes: Partial<ProviderInput>,
    opts: Opts = {},
  ): Promise<Provider> {
    const M = await model()
    const doc = await M.findOneAndUpdate(
      { _id: toObjectId(id), version: expectedVersion },
      { $set: toDoc(changes), $inc: { version: 1 } },
      { returnDocument: 'after', session: opts.session, runValidators: true },
    ).lean<ProviderDoc>()
    if (!doc) {
      const exists = await M.exists({ _id: toObjectId(id) }).session(opts.session ?? null)
      throw new DomainError(exists ? 'conflict' : 'not_found', 'provider update did not match')
    }
    return toDomain(doc)
  },

  /** Prestadores `active`/`hiring` que bloqueiam arquivar a BU ou o cargo (regra 20). */
  async countBlocking(
    filter: { buId?: string; positionId?: string },
    opts: Opts = {},
  ): Promise<number> {
    const M = await model()
    const q: Record<string, unknown> = { status: { $in: BLOCKING_STATUSES }, archivedAt: null }
    if (filter.buId) q.buId = toObjectId(filter.buId)
    if (filter.positionId) q.positionId = toObjectId(filter.positionId)
    return M.countDocuments(q).session(opts.session ?? null)
  },

  /** Contagem de prestadores ativos/em contratação por BU (coluna da tabela de BUs). */
  async countActiveByBu(opts: Opts = {}): Promise<Map<string, number>> {
    return countBy('$buId', opts)
  },

  /** Contagem de prestadores ativos/em contratação por cargo (coluna da tabela de cargos). */
  async countActiveByPosition(opts: Opts = {}): Promise<Map<string, number>> {
    return countBy('$positionId', opts)
  },
}
