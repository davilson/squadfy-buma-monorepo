import 'server-only'
import type { Model, QueryFilter, Types } from 'mongoose'
import { fiscalYear, type FiscalYear } from '@/domain/fiscal/fiscal-year'
import { DomainError } from '@/domain/shared/errors'
import { asUserProfileId, type UserProfileId } from '@/domain/shared/ids'
import type { YearPlanDocBase } from '@/server/db/plugins/year-plan'
import type { DbSession } from '@/server/db/transaction'
import { isDuplicateKeyError, toObjectId } from './errors'

export interface YearPlan<P> {
  id: string
  entityId: string
  fiscalYear: FiscalYear
  revision: number
  isCurrent: boolean
  createdAt: Date
  createdBy: UserProfileId | null
  origin: 'screen' | 'agent' | 'system'
  reason: string | null
  payload: P
}

export interface RevisionMeta {
  createdBy: string | null
  origin?: 'screen' | 'agent' | 'system'
  reason?: string | null
}

type Opts = { session?: DbSession }

/**
 * Repositório genérico de grades anuais (ADR-008, revisão por ano fiscal). Cada coleção concreta
 * informa o model, o campo da entidade e a conversão do payload.
 */
export function createYearPlanRepo<Doc extends YearPlanDocBase, P>(cfg: {
  model: () => Promise<Model<Doc>>
  entityField: string
  toPayload: (doc: Doc) => P
  fromPayload: (payload: P) => Record<string, unknown>
}) {
  const filter = (f: Record<string, unknown>) => f as QueryFilter<Doc>
  const entityOf = (doc: Doc) => (doc as unknown as Record<string, Types.ObjectId>)[cfg.entityField]

  const toPlan = (doc: Doc): YearPlan<P> => ({
    id: doc._id.toHexString(),
    entityId: entityOf(doc)?.toHexString() ?? '',
    fiscalYear: fiscalYear(doc.fiscalYear),
    revision: doc.revision,
    isCurrent: doc.isCurrent,
    createdAt: doc.createdAt,
    createdBy: doc.createdBy ? asUserProfileId(doc.createdBy.toHexString()) : null,
    origin: doc.origin ?? 'screen',
    reason: doc.reason ?? null,
    payload: cfg.toPayload(doc),
  })

  async function current(
    entityId: string,
    year: number,
    opts: Opts = {},
  ): Promise<YearPlan<P> | null> {
    const M = await cfg.model()
    const doc = await M.findOne(
      filter({ [cfg.entityField]: toObjectId(entityId), fiscalYear: year, isCurrent: true }),
    )
      .session(opts.session ?? null)
      .lean<Doc>()
    return doc ? toPlan(doc) : null
  }

  async function insertRevision(
    entityId: string,
    year: number,
    revision: number,
    payload: P,
    meta: RevisionMeta,
    session: DbSession,
  ): Promise<YearPlan<P>> {
    const M = await cfg.model()
    const data = {
      ...cfg.fromPayload(payload),
      [cfg.entityField]: toObjectId(entityId),
      fiscalYear: year,
      revision,
      isCurrent: true,
      supersededAt: null,
      reason: meta.reason ?? null,
      origin: meta.origin ?? 'screen',
      createdBy: meta.createdBy ? toObjectId(meta.createdBy) : null,
    }
    try {
      // `new M().save()` em vez de `M.create([...])`: o overload genérico de create não aceita Doc.
      const doc = await new M(data).save({ session })
      return toPlan(doc.toObject() as unknown as Doc)
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new DomainError('conflict', 'concurrent revision')
      throw error
    }
  }

  return {
    current,

    /** Revisões vigentes do ano; `entityIds` null = todas as entidades. */
    async currentMany(
      year: number,
      entityIds: readonly string[] | null,
      opts: Opts = {},
    ): Promise<YearPlan<P>[]> {
      if (entityIds && entityIds.length === 0) return []
      const M = await cfg.model()
      const f: Record<string, unknown> = { fiscalYear: year, isCurrent: true }
      if (entityIds) f[cfg.entityField] = { $in: entityIds.map(toObjectId) }
      const docs = await M.find(filter(f))
        .session(opts.session ?? null)
        .lean<Doc[]>()
      return docs.map(toPlan)
    },

    /**
     * Revisões vigentes de todos os anos até `maxYear` (inclusive). Usado pelo fallback de ano das
     * propostas: sem custo no ano, vale o último ano anterior com custo (epic-003, regra 4).
     */
    async currentUpTo(
      maxYear: number,
      entityIds: readonly string[],
      opts: Opts = {},
    ): Promise<YearPlan<P>[]> {
      if (entityIds.length === 0) return []
      const M = await cfg.model()
      const docs = await M.find(
        filter({
          isCurrent: true,
          fiscalYear: { $lte: maxYear },
          [cfg.entityField]: { $in: entityIds.map(toObjectId) },
        }),
      )
        .session(opts.session ?? null)
        .lean<Doc[]>()
      return docs.map(toPlan)
    },

    /** Todas as revisões de (entidade, ano), da mais nova para a mais antiga. */
    async history(entityId: string, year: number, opts: Opts = {}): Promise<YearPlan<P>[]> {
      const M = await cfg.model()
      const docs = await M.find(
        filter({ [cfg.entityField]: toObjectId(entityId), fiscalYear: year }),
      )
        .sort({ revision: -1 })
        .session(opts.session ?? null)
        .lean<Doc[]>()
      return docs.map(toPlan)
    },

    /** Anos com alguma revisão vigente (de uma entidade ou de todas). */
    async years(entityId?: string, opts: Opts = {}): Promise<FiscalYear[]> {
      const M = await cfg.model()
      const f: Record<string, unknown> = { isCurrent: true }
      if (entityId) f[cfg.entityField] = toObjectId(entityId)
      const values = (await M.distinct('fiscalYear', filter(f)).session(
        opts.session ?? null,
      )) as number[]
      return values.sort((a, b) => a - b).map(fiscalYear)
    },

    /**
     * Salva uma nova revisão. `expectedRevision` = revisão que o usuário editou (0 = ano ainda vazio).
     * Divergiu → `conflict`. Supersede + insert rodam na transação recebida.
     */
    async save(
      entityId: string,
      year: number,
      expectedRevision: number,
      payload: P,
      meta: RevisionMeta,
      opts: { session: DbSession },
    ): Promise<{ before: YearPlan<P> | null; after: YearPlan<P> }> {
      const before = await current(entityId, year, opts)
      if ((before?.revision ?? 0) !== expectedRevision)
        throw new DomainError('conflict', 'stale revision')
      if (before) {
        const M = await cfg.model()
        const res = await M.updateOne(filter({ _id: toObjectId(before.id), isCurrent: true }), {
          $set: { isCurrent: false, supersededAt: new Date() },
        } as never).session(opts.session)
        if (res.modifiedCount !== 1)
          throw new DomainError('conflict', 'revision superseded concurrently')
      }
      const after = await insertRevision(
        entityId,
        year,
        expectedRevision + 1,
        payload,
        meta,
        opts.session,
      )
      return { before, after }
    },

    /** Cria a revisão 1 de um ano novo. Ano já existente → `year_exists` (não sobrescreve). */
    async createYear(
      entityId: string,
      year: number,
      payload: P,
      meta: RevisionMeta,
      opts: { session: DbSession },
    ): Promise<YearPlan<P>> {
      if (await current(entityId, year, opts))
        throw new DomainError('year_exists', 'year already exists')
      try {
        return await insertRevision(entityId, year, 1, payload, meta, opts.session)
      } catch (error) {
        if (error instanceof DomainError && error.code === 'conflict')
          throw new DomainError('year_exists', 'year already exists')
        throw error
      }
    },
  }
}

export type { YearPlanDocBase }

export type YearPlanRepo<P> = ReturnType<typeof createYearPlanRepo<YearPlanDocBase, P>>
