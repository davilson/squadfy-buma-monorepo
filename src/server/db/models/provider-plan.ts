import 'server-only'
import { Schema, type Connection, type Model, type Types } from 'mongoose'
import { yearPlanPlugin, type YearPlanDocBase } from '../plugins/year-plan'

/**
 * Plano anual do prestador: contrato por mês (sensível — `contract` está no regex de redaction)
 * e itens vinculados em cada mês. `buId` copiado para escopo de consulta.
 */
const schema = new Schema(
  {
    providerId: { type: Schema.Types.ObjectId, required: true },
    buId: { type: Schema.Types.ObjectId, required: true },
    contract: { type: [Number], required: true },
    items: { type: [[Schema.Types.ObjectId]], required: true },
  },
  { collection: 'provider_plans' },
)
schema.plugin(yearPlanPlugin, { collection: 'provider_plans', entityField: 'providerId' })
schema.index({ buId: 1, fiscalYear: 1, isCurrent: 1 })

export type ProviderPlanDoc = YearPlanDocBase & {
  providerId: Types.ObjectId
  buId: Types.ObjectId
  contract: number[]
  items: Types.ObjectId[][]
}

export function providerPlanModel(conn: Connection): Model<ProviderPlanDoc> {
  return (
    (conn.models.ProviderPlan as Model<ProviderPlanDoc> | undefined) ??
    conn.model<ProviderPlanDoc>('ProviderPlan', schema)
  )
}
