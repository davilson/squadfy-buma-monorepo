import 'server-only'
import { Schema, type Connection, type InferSchemaType, type Model, type Types } from 'mongoose'
import { POSITION_LEVELS } from '@/domain/registry/positions'
import { basePlugin, noDeletePlugin } from '../plugins/base'

/** Cargo + nível (catálogo global). `key` = nome normalizado + nível (unicidade entre não arquivados). */
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    level: { type: String, enum: POSITION_LEVELS, required: true },
    key: { type: String, required: true },
  },
  { collection: 'positions' },
)
schema.plugin(basePlugin)
schema.plugin(noDeletePlugin, { collection: 'positions' })
schema.index(
  { key: 1 },
  { unique: true, partialFilterExpression: { archivedAt: { $type: 'null' } } },
)

export type PositionDoc = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId
  version: number
  archivedAt: Date | null
}

export function positionModel(conn: Connection): Model<PositionDoc> {
  return (
    (conn.models.Position as Model<PositionDoc> | undefined) ??
    conn.model<PositionDoc>('Position', schema)
  )
}
