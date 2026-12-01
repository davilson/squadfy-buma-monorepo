import 'server-only'
import { Schema, type Connection, type Model, type Types } from 'mongoose'
import { yearPlanPlugin, type YearPlanDocBase } from '../plugins/year-plan'

/**
 * Tabela de preço de referência por ano fiscal: UM documento por revisão com todas as linhas
 * (cargo + nível × 12 meses). `tableId` é constante: a tabela é global (decisão 01/12/2026).
 */
const schema = new Schema(
  {
    tableId: { type: Schema.Types.ObjectId, required: true },
    lines: {
      type: [
        new Schema(
          {
            positionId: { type: Schema.Types.ObjectId, required: true },
            monthly: { type: [Number], required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    copiedFrom: {
      type: new Schema({ year: Number, adjustBp: { type: Number, default: null } }, { _id: false }),
      default: null,
    },
  },
  { collection: 'reference_price_plans' },
)
schema.plugin(yearPlanPlugin, { collection: 'reference_price_plans', entityField: 'tableId' })

export type ReferencePricePlanDoc = YearPlanDocBase & {
  tableId: Types.ObjectId
  lines: { positionId: Types.ObjectId; monthly: number[] }[]
  copiedFrom: { year: number; adjustBp: number | null } | null
}

export function referencePricePlanModel(conn: Connection): Model<ReferencePricePlanDoc> {
  return (
    (conn.models.ReferencePricePlan as Model<ReferencePricePlanDoc> | undefined) ??
    conn.model<ReferencePricePlanDoc>('ReferencePricePlan', schema)
  )
}
