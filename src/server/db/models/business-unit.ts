import 'server-only'
import { Schema, type Connection, type InferSchemaType, type Model, type Types } from 'mongoose'
import { basePlugin, noDeletePlugin } from '../plugins/base'

/** BU. `slug` é imutável depois de criada (usado em links). Arquivar = `archivedAt`. */
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, lowercase: true, trim: true, maxlength: 60 },
    directorProfileId: { type: Schema.Types.ObjectId, default: null },
  },
  { collection: 'business_units' },
)
schema.plugin(basePlugin)
schema.plugin(noDeletePlugin, { collection: 'business_units' })
schema.index({ slug: 1 }, { unique: true })

export type BusinessUnitDoc = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId
  version: number
  archivedAt: Date | null
}

export function businessUnitModel(conn: Connection): Model<BusinessUnitDoc> {
  return (
    (conn.models.BusinessUnit as Model<BusinessUnitDoc> | undefined) ??
    conn.model<BusinessUnitDoc>('BusinessUnit', schema)
  )
}
