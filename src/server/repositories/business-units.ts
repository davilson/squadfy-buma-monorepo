import 'server-only'
import { DomainError } from '@/domain/shared/errors'
import type { BusinessUnitId, UserProfileId } from '@/domain/shared/ids'
import { asBusinessUnitId, asUserProfileId } from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import { businessUnitModel, type BusinessUnitDoc } from '@/server/db/models/business-unit'
import type { DbSession } from '@/server/db/transaction'
import { isDuplicateKeyError, toObjectId } from './errors'

export interface BusinessUnit {
  id: BusinessUnitId
  name: string
  slug: string
  directorProfileId: UserProfileId | null
  archivedAt: Date | null
  version: number
}

type Opts = { session?: DbSession }

const toDomain = (doc: BusinessUnitDoc): BusinessUnit => ({
  id: asBusinessUnitId(doc._id.toHexString()),
  name: doc.name,
  slug: doc.slug,
  directorProfileId: doc.directorProfileId
    ? asUserProfileId(doc.directorProfileId.toHexString())
    : null,
  archivedAt: doc.archivedAt ?? null,
  version: doc.version,
})

async function model() {
  return businessUnitModel(await getConnection())
}

export const businessUnitsRepo = {
  async listActive(opts: Opts = {}): Promise<BusinessUnit[]> {
    const M = await model()
    const docs = await M.find({ archivedAt: null })
      .sort({ name: 1 })
      .session(opts.session ?? null)
      .lean<BusinessUnitDoc[]>()
    return docs.map(toDomain)
  },

  /** Ativas primeiro, depois arquivadas (tela de cadastro da Diretoria geral). */
  async listAll(opts: Opts = {}): Promise<BusinessUnit[]> {
    const M = await model()
    const docs = await M.find({})
      .sort({ archivedAt: 1, name: 1 })
      .session(opts.session ?? null)
      .lean<BusinessUnitDoc[]>()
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

  async findById(id: string, opts: Opts = {}): Promise<BusinessUnit | null> {
    const M = await model()
    const doc = await M.findById(toObjectId(id))
      .session(opts.session ?? null)
      .lean<BusinessUnitDoc>()
    return doc ? toDomain(doc) : null
  },

  async insert(
    input: { name: string; slug: string; directorProfileId: string | null },
    opts: Opts = {},
  ): Promise<BusinessUnit> {
    const M = await model()
    try {
      const [doc] = await M.create(
        [
          {
            ...input,
            directorProfileId: input.directorProfileId ? toObjectId(input.directorProfileId) : null,
          },
        ],
        { session: opts.session },
      )
      if (!doc) throw new Error('insert returned no document')
      return toDomain(doc.toObject() as BusinessUnitDoc)
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new DomainError('duplicate_slug', 'slug already used')
      throw error
    }
  },

  /** Controle otimista por `version`; slug nunca muda. */
  async update(
    id: string,
    expectedVersion: number,
    changes: { name?: string; directorProfileId?: string | null; archivedAt?: Date | null },
    opts: Opts = {},
  ): Promise<BusinessUnit> {
    const M = await model()
    const $set: Record<string, unknown> = { ...changes }
    if ('directorProfileId' in changes)
      $set.directorProfileId = changes.directorProfileId
        ? toObjectId(changes.directorProfileId)
        : null
    const doc = await M.findOneAndUpdate(
      { _id: toObjectId(id), version: expectedVersion },
      { $set, $inc: { version: 1 } },
      { returnDocument: 'after', session: opts.session, runValidators: true },
    ).lean<BusinessUnitDoc>()
    if (!doc) {
      const exists = await M.exists({ _id: toObjectId(id) }).session(opts.session ?? null)
      throw new DomainError(exists ? 'conflict' : 'not_found', 'business unit update did not match')
    }
    return toDomain(doc)
  },

  /** Idempotente por slug (usado pelo seed). */
  async upsertBySlug(
    input: { name: string; slug: string },
    opts: Opts = {},
  ): Promise<{ bu: BusinessUnit; created: boolean }> {
    const M = await model()
    const existing = await M.findOne({ slug: input.slug })
      .session(opts.session ?? null)
      .lean<BusinessUnitDoc>()
    if (existing) return { bu: toDomain(existing), created: false }
    const [doc] = await M.create([input], { session: opts.session })
    if (!doc) throw new Error('insert returned no document')
    return { bu: toDomain(doc.toObject() as BusinessUnitDoc), created: true }
  },
}
