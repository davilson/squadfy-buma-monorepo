import 'server-only'
import { positionKey, type PositionLevel } from '@/domain/registry/positions'
import { DomainError } from '@/domain/shared/errors'
import { asPositionId, type PositionId } from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import { positionModel, type PositionDoc } from '@/server/db/models/position'
import type { DbSession } from '@/server/db/transaction'
import { isDuplicateKeyError, toObjectId } from './errors'

export interface Position {
  id: PositionId
  name: string
  level: PositionLevel
  archivedAt: Date | null
  version: number
}

type Opts = { session?: DbSession }

const toDomain = (d: PositionDoc): Position => ({
  id: asPositionId(d._id.toHexString()),
  name: d.name,
  level: d.level,
  archivedAt: d.archivedAt ?? null,
  version: d.version,
})

async function model() {
  return positionModel(await getConnection())
}

const LEVEL_ORDER: Record<PositionLevel, number> = { junior: 0, mid: 1, senior: 2 }
const sort = (list: Position[]) =>
  list.sort(
    (a, b) => a.name.localeCompare(b.name, 'pt-BR') || LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level],
  )

export const positionsRepo = {
  /** Ativos (ordem: nome, nível); `includeArchived` traz os arquivados no fim. */
  async list(opts: Opts & { includeArchived?: boolean } = {}): Promise<Position[]> {
    const M = await model()
    const docs = await M.find(opts.includeArchived ? {} : { archivedAt: null })
      .session(opts.session ?? null)
      .lean<PositionDoc[]>()
    const all = docs.map(toDomain)
    return [...sort(all.filter((p) => !p.archivedAt)), ...sort(all.filter((p) => p.archivedAt))]
  },

  async findById(id: string, opts: Opts = {}): Promise<Position | null> {
    const M = await model()
    const doc = await M.findById(toObjectId(id))
      .session(opts.session ?? null)
      .lean<PositionDoc>()
    return doc ? toDomain(doc) : null
  },

  async insert(input: { name: string; level: PositionLevel }, opts: Opts = {}): Promise<Position> {
    const M = await model()
    try {
      const [doc] = await M.create([{ ...input, key: positionKey(input.name, input.level) }], {
        session: opts.session,
      })
      if (!doc) throw new Error('insert returned no document')
      return toDomain(doc.toObject() as PositionDoc)
    } catch (error) {
      if (isDuplicateKeyError(error))
        throw new DomainError('duplicate_position', 'position already exists')
      throw error
    }
  },

  async update(
    id: string,
    expectedVersion: number,
    changes: { name?: string; level?: PositionLevel; archivedAt?: Date },
    current: Position,
    opts: Opts = {},
  ): Promise<Position> {
    const M = await model()
    const $set: Record<string, unknown> = { ...changes }
    if (changes.name !== undefined || changes.level !== undefined) {
      $set.key = positionKey(changes.name ?? current.name, changes.level ?? current.level)
    }
    try {
      const doc = await M.findOneAndUpdate(
        { _id: toObjectId(id), version: expectedVersion },
        { $set, $inc: { version: 1 } },
        { returnDocument: 'after', session: opts.session, runValidators: true },
      ).lean<PositionDoc>()
      if (!doc) {
        const exists = await M.exists({ _id: toObjectId(id) }).session(opts.session ?? null)
        throw new DomainError(exists ? 'conflict' : 'not_found', 'position update did not match')
      }
      return toDomain(doc)
    } catch (error) {
      if (isDuplicateKeyError(error))
        throw new DomainError('duplicate_position', 'position already exists')
      throw error
    }
  },
}
