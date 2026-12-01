import 'server-only'
import { Schema, type Connection, type InferSchemaType, type Model, type Types } from 'mongoose'
import { basePlugin, noDeletePlugin } from '../plugins/base'

/** Mínimo deste épico (só leitura + seed). O CRUD e as metas vêm no épico de cadastros. */
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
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
  return (conn.models.BusinessUnit as Model<BusinessUnitDoc> | undefined) ?? conn.model<BusinessUnitDoc>('BusinessUnit', schema)
}
