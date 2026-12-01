import 'server-only'
import { Schema, type Connection, type InferSchemaType, type Model, type Types } from 'mongoose'

export const AUDIT_ORIGINS = ['screen', 'agent', 'system'] as const
export type AuditOrigin = (typeof AUDIT_ORIGINS)[number]

/** Append-only (ADR-009): sem timestamps de update, sem version, update/delete bloqueados. */
const schema = new Schema(
  {
    at: { type: Date, required: true },
    actorId: { type: Schema.Types.ObjectId, default: null },
    actorEmail: { type: String, default: null },
    origin: { type: String, enum: AUDIT_ORIGINS, required: true },
    mcpClient: { type: String, default: null },
    action: { type: String, required: true },
    entity: { type: String, required: true },
    entityId: { type: String, required: true },
    /** BUs afetadas (união de antes e depois). Escopa a consulta do Diretor da BU. */
    buIds: { type: [Schema.Types.ObjectId], default: [] },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    requestId: { type: String, required: true },
    idempotencyKey: { type: String, default: null },
  },
  { collection: 'audit_events', versionKey: false, strict: 'throw', minimize: false },
)

const blockMutation = () => {
  throw new Error('audit_events is append-only')
}
for (const op of [
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'replaceOne',
  'findOneAndReplace',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
] as const) {
  schema.pre(op, blockMutation)
}

schema.index({ at: -1, _id: -1 })
schema.index({ buIds: 1, at: -1 })
schema.index({ origin: 1, at: -1 })
schema.index({ actorId: 1, at: -1 })

export type AuditEventDoc = InferSchemaType<typeof schema> & { _id: Types.ObjectId }

export function auditEventModel(conn: Connection): Model<AuditEventDoc> {
  return (
    (conn.models.AuditEvent as Model<AuditEventDoc> | undefined) ??
    conn.model<AuditEventDoc>('AuditEvent', schema)
  )
}
