import 'server-only'
import type { BusinessUnitId } from '@/domain/shared/ids'
import { asBusinessUnitId } from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import { businessUnitModel, type BusinessUnitDoc } from '@/server/db/models/business-unit'
import type { DbSession } from '@/server/db/transaction'
import { toObjectId } from './errors'

export interface BusinessUnit {
  id: BusinessUnitId
  name: string
  slug: string
}

type Opts = { session?: DbSession }

const toDomain = (doc: BusinessUnitDoc): BusinessUnit => ({
  id: asBusinessUnitId(doc._id.toHexString()),
  name: doc.name,
  slug: doc.slug,
})

async function model() {
  return businessUnitModel(await getConnection())
}

export const businessUnitsRepo = {
  async listActive(opts: Opts = {}): Promise<BusinessUnit[]> {
    const M = await model()
    const docs = await M.find({ archivedAt: null }).sort({ name: 1 }).session(opts.session ?? null).lean<BusinessUnitDoc[]>()
    return docs.map(toDomain)
  },

  async listByIds(ids: readonly string[], opts: Opts = {}): Promise<BusinessUnit[]> {
    if (ids.length === 0) return []
    const M = await model()
    const docs = await M.find({ _id: { $in: ids.map(toObjectId) }, archivedAt: null })
      .sort({ name: 1 })
      .session(opts.session ?? null)
      .lean<BusinessUnitDoc[]>()
    return docs.map(toDomain)
  },

  /** Idempotente por slug (usado pelo seed). */
  async upsertBySlug(input: { name: string; slug: string }, opts: Opts = {}): Promise<{ bu: BusinessUnit; created: boolean }> {
    const M = await model()
    const existing = await M.findOne({ slug: input.slug }).session(opts.session ?? null).lean<BusinessUnitDoc>()
    if (existing) return { bu: toDomain(existing), created: false }
    const [doc] = await M.create([input], { session: opts.session })
    if (!doc) throw new Error('insert returned no document')
    return { bu: toDomain(doc.toObject() as BusinessUnitDoc), created: true }
  },
}
