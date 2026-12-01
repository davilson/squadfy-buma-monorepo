import 'server-only'
import { Schema, type Connection, type InferSchemaType, type Model, type Types } from 'mongoose'
import { PROVIDER_STATUSES } from '@/domain/registry/provider-status'
import { basePlugin, noDeletePlugin } from '../plugins/base'

/** Prestador (PJ) de uma BU. Valores de contrato ficam em `provider_plans` (grade anual). */
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    email: { type: String, default: null, lowercase: true, trim: true },
    positionId: { type: Schema.Types.ObjectId, required: true },
    buId: { type: Schema.Types.ObjectId, required: true },
    status: { type: String, enum: PROVIDER_STATUSES, required: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
  },
  { collection: 'providers' },
)
schema.plugin(basePlugin)
schema.plugin(noDeletePlugin, { collection: 'providers' })
schema.index({ buId: 1, status: 1, name: 1 })
schema.index({ positionId: 1, status: 1 })

export type ProviderDoc = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId
  version: number
  archivedAt: Date | null
}

export function providerModel(conn: Connection): Model<ProviderDoc> {
  return (
    (conn.models.Provider as Model<ProviderDoc> | undefined) ??
    conn.model<ProviderDoc>('Provider', schema)
  )
}
