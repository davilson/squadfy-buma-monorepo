import 'server-only'
import { Schema, type Connection, type Model, type Types } from 'mongoose'
import { yearPlanPlugin, type YearPlanDocBase } from '../plugins/year-plan'

const bpThreshold = { ok: { type: Number, required: true }, warn: { type: Number, required: true } }

/** Metas da BU por ano fiscal (receita sem imposto em 12 meses, margem e limites do semáforo). */
const schema = new Schema(
  {
    buId: { type: Schema.Types.ObjectId, required: true },
    revenue: { type: [Number], required: true },
    marginTargetBp: { type: Number, required: true },
    thresholds: {
      margin: bpThreshold,
      occupancy: bpThreshold,
      revenue: bpThreshold,
      overdue: bpThreshold,
    },
  },
  { collection: 'bu_goal_plans' },
)
schema.plugin(yearPlanPlugin, { collection: 'bu_goal_plans', entityField: 'buId' })

type Threshold = { ok: number; warn: number }
export type BuGoalPlanDoc = YearPlanDocBase & {
  buId: Types.ObjectId
  revenue: number[]
  marginTargetBp: number
  thresholds: { margin: Threshold; occupancy: Threshold; revenue: Threshold; overdue: Threshold }
}

export function buGoalPlanModel(conn: Connection): Model<BuGoalPlanDoc> {
  return (
    (conn.models.BuGoalPlan as Model<BuGoalPlanDoc> | undefined) ??
    conn.model<BuGoalPlanDoc>('BuGoalPlan', schema)
  )
}
