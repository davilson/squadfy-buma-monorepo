import 'server-only'
import { Schema, type Connection, type Model, type Types } from 'mongoose'
import { yearPlanPlugin, type YearPlanDocBase } from '../plugins/year-plan'

const markup = { type: Number, required: true, min: 0 }

/**
 * Padrões de precificação por ano fiscal (D5/D6, 01/12/2026): alíquota e markup por tipo de
 * componente. Um documento por revisão; `scopeId` é constante (padrão global).
 */
const schema = new Schema(
  {
    scopeId: { type: Schema.Types.ObjectId, required: true },
    taxRateBp: { type: Number, required: true, min: 0, max: 9_999 },
    markupBp: {
      squad: markup,
      infra: markup,
      licenses: markup,
      vendors: markup,
      media_other: markup,
    },
  },
  { collection: 'pricing_default_plans' },
)
schema.plugin(yearPlanPlugin, { collection: 'pricing_default_plans', entityField: 'scopeId' })

export type PricingDefaultPlanDoc = YearPlanDocBase & {
  scopeId: Types.ObjectId
  taxRateBp: number
  markupBp: { squad: number; infra: number; licenses: number; vendors: number; media_other: number }
}

export function pricingDefaultPlanModel(conn: Connection): Model<PricingDefaultPlanDoc> {
  return (
    (conn.models.PricingDefaultPlan as Model<PricingDefaultPlanDoc> | undefined) ??
    conn.model<PricingDefaultPlanDoc>('PricingDefaultPlan', schema)
  )
}
