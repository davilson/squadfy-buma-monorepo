import 'server-only'
import type { QueryFilter } from 'mongoose'
import { getConnection } from '@/server/db/connection'
import {
  auditEventModel,
  type AuditEventDoc,
  type AuditOrigin,
} from '@/server/db/models/audit-event'
import type { DbSession } from '@/server/db/transaction'
import { toObjectId } from './errors'

export interface NewAuditEvent {
  at: Date
  actorId: string | null
  actorEmail: string | null
  origin: AuditOrigin
  mcpClient: string | null
  action: string
  entity: string
  entityId: string
  buIds: string[]
  before: unknown
  after: unknown
  requestId: string
  idempotencyKey: string | null
}

export interface AuditEventRecord extends NewAuditEvent {
  id: string
}

export interface AuditQuery {
  origin?: AuditOrigin
  from?: Date
  to?: Date
  /** Escopo por BU: eventos dessas BUs OU do próprio ator. Ausente = sem restrição. */
  scope?: { buIds: readonly string[]; actorId: string }
  cursor?: string
  limit: number
}

const toRecord = (doc: AuditEventDoc): AuditEventRecord => ({
  id: doc._id.toHexString(),
  at: doc.at,
  actorId: doc.actorId?.toHexString() ?? null,
  actorEmail: doc.actorEmail ?? null,
  origin: doc.origin,
  mcpClient: doc.mcpClient ?? null,
  action: doc.action,
  entity: doc.entity,
  entityId: doc.entityId,
  buIds: (doc.buIds ?? []).map((id) => id.toHexString()),
  before: doc.before,
  after: doc.after,
  requestId: doc.requestId,
  idempotencyKey: doc.idempotencyKey ?? null,
})

/** Cursor opaco = `<epochMs>_<objectId>` do último item da página anterior. */
function encodeCursor(doc: AuditEventDoc): string {
  return `${doc.at.getTime()}_${doc._id.toHexString()}`
}

function decodeCursor(cursor: string): { at: Date; id: string } | null {
  const match = /^(\d{1,15})_([a-f0-9]{24})$/.exec(cursor)
  if (!match?.[1] || !match[2]) return null
  return { at: new Date(Number(match[1])), id: match[2] }
}

async function model() {
  return auditEventModel(await getConnection())
}

export const auditEventsRepo = {
  async insert(event: NewAuditEvent, opts: { session?: DbSession } = {}): Promise<void> {
    const M = await model()
    await M.create(
      [
        {
          ...event,
          actorId: event.actorId ? toObjectId(event.actorId) : null,
          buIds: event.buIds.map(toObjectId),
        },
      ],
      { session: opts.session },
    )
  },

  async list(query: AuditQuery): Promise<{ items: AuditEventRecord[]; nextCursor: string | null }> {
    const M = await model()
    const and: QueryFilter<AuditEventDoc>[] = []
    if (query.origin) and.push({ origin: query.origin })
    if (query.from || query.to) {
      and.push({
        at: {
          ...(query.from ? { $gte: query.from } : {}),
          ...(query.to ? { $lte: query.to } : {}),
        },
      })
    }
    if (query.scope) {
      and.push({
        $or: [
          { buIds: { $in: query.scope.buIds.map(toObjectId) } },
          { actorId: toObjectId(query.scope.actorId) },
        ],
      })
    }
    const cursor = query.cursor ? decodeCursor(query.cursor) : null
    if (cursor) {
      const id = toObjectId(cursor.id)
      and.push({ $or: [{ at: { $lt: cursor.at } }, { at: cursor.at, _id: { $lt: id } }] })
    }
    const docs = await M.find(and.length ? { $and: and } : {})
      .sort({ at: -1, _id: -1 })
      .limit(query.limit + 1)
      .lean<AuditEventDoc[]>()
    const page = docs.slice(0, query.limit)
    const last = page.at(-1)
    return {
      items: page.map(toRecord),
      nextCursor: docs.length > query.limit && last ? encodeCursor(last) : null,
    }
  },
}
