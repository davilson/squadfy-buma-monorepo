import 'server-only'
import { Schema, type Connection, type InferSchemaType, type Model, type Types } from 'mongoose'
import { basePlugin, noDeletePlugin } from '../plugins/base'

/** Cliente (catálogo global). CNPJ só dígitos, único entre não arquivados. */
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    legalName: { type: String, required: true, trim: true, maxlength: 200 },
    cnpj: { type: String, required: true, match: /^\d{14}$/ },
    contacts: {
      type: [
        new Schema(
          {
            name: { type: String, required: true, trim: true, maxlength: 160 },
            email: { type: String, default: null, trim: true, lowercase: true },
            phone: { type: String, default: null, trim: true, maxlength: 40 },
            role: { type: String, default: null, trim: true, maxlength: 80 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { collection: 'clients' },
)
schema.plugin(basePlugin)
schema.plugin(noDeletePlugin, { collection: 'clients' })
schema.index(
  { cnpj: 1 },
  { unique: true, partialFilterExpression: { archivedAt: { $type: 'null' } } },
)

export type ClientDoc = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId
  version: number
  archivedAt: Date | null
}

export function clientModel(conn: Connection): Model<ClientDoc> {
  return (
    (conn.models.Client as Model<ClientDoc> | undefined) ?? conn.model<ClientDoc>('Client', schema)
  )
}
