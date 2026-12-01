import 'server-only'
import { Schema, type Connection, type InferSchemaType, type Model, type Types } from 'mongoose'
import { COST_ITEM_TYPES } from '@/domain/registry/cost-items'
import { basePlugin, noDeletePlugin } from '../plugins/base'

/**
 * Item de custo (catálogo global): ferramenta ou benefício. O preço por pessoa fica em
 * `cost_item_price_plans`. Atenção: nenhuma CHAVE pode conter "benefit" (regex de redaction).
 */
const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    type: { type: String, enum: COST_ITEM_TYPES, required: true },
    vendor: { type: String, default: null, trim: true, maxlength: 120 },
    notes: { type: String, default: null, trim: true, maxlength: 500 },
  },
  { collection: 'cost_items' },
)
schema.plugin(basePlugin)
schema.plugin(noDeletePlugin, { collection: 'cost_items' })
schema.index({ type: 1, name: 1 })

export type CostItemDoc = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId
  version: number
  archivedAt: Date | null
}

export function costItemModel(conn: Connection): Model<CostItemDoc> {
  return (
    (conn.models.CostItem as Model<CostItemDoc> | undefined) ??
    conn.model<CostItemDoc>('CostItem', schema)
  )
}
