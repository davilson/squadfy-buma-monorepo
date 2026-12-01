import 'server-only'
import { BLOCKING_STATUSES } from '@/domain/registry/provider-status'
import { getConnection } from '@/server/db/connection'
import { providerModel } from '@/server/db/models/provider'
import type { DbSession } from '@/server/db/transaction'
import { toObjectId } from './errors'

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
  /** Prestadores `active`/`hiring` que bloqueiam arquivar a BU ou o cargo (regra 20). */
  async countBlocking(filter: { buId?: string; positionId?: string }, opts: Opts = {}): Promise<number> {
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
