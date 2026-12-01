import 'server-only'
import { Schema, type Connection, type Model, type Types } from 'mongoose'
import { yearPlanPlugin, type YearPlanDocBase } from '../plugins/year-plan'

/** Preço por pessoa de um item, por mês do ano fiscal (revisão por item). */
const schema = new Schema(
  {
    costItemId: { type: Schema.Types.ObjectId, required: true },
    monthly: { type: [Number], required: true },
  },
  { collection: 'cost_item_price_plans' },
)
schema.plugin(yearPlanPlugin, { collection: 'cost_item_price_plans', entityField: 'costItemId' })

export type CostItemPricePlanDoc = YearPlanDocBase & {
  costItemId: Types.ObjectId
  monthly: number[]
}

export function costItemPricePlanModel(conn: Connection): Model<CostItemPricePlanDoc> {
  return (
    (conn.models.CostItemPricePlan as Model<CostItemPricePlanDoc> | undefined) ??
    conn.model<CostItemPricePlanDoc>('CostItemPricePlan', schema)
  )
}
