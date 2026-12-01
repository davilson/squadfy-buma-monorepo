import 'server-only'
import { Schema, type Types } from 'mongoose'
import { MAX_FISCAL_YEAR, MIN_FISCAL_YEAR } from '@/domain/fiscal/fiscal-year'

/** Campos do plugin presentes em todo documento de grade anual. */
export interface YearPlanDocBase {
  _id: Types.ObjectId
  fiscalYear: number
  revision: number
  isCurrent: boolean
  supersededAt: Date | null
  reason: string | null
  createdBy: Types.ObjectId | null
  origin: 'screen' | 'agent' | 'system'
  createdAt: Date
}

/**
 * Grade anual versionada por revisão (ADR-008, emenda 01/12/2026):
 * - um documento por (entidade, ano fiscal, revisão), imutável;
 * - salvar cria a revisão n+1 e marca a anterior como substituída (`isCurrent: false`,
 *   `supersededAt`) — o ÚNICO update permitido;
 * - índice parcial único garante uma só revisão vigente por (entidade, ano).
 * `isCurrent` existe porque índice parcial não aceita filtro `campo: null`.
 */
export function yearPlanPlugin(
  schema: Schema,
  opts: { collection: string; entityField: string },
): void {
  schema.add({
    fiscalYear: { type: Number, required: true, min: MIN_FISCAL_YEAR, max: MAX_FISCAL_YEAR },
    revision: { type: Number, required: true, min: 1 },
    isCurrent: { type: Boolean, required: true, default: true },
    supersededAt: { type: Date, default: null },
    reason: { type: String, default: null, trim: true, maxlength: 500 },
    createdBy: { type: Schema.Types.ObjectId, default: null },
    origin: {
      type: String,
      enum: ['screen', 'agent', 'system'],
      required: true,
      default: 'screen',
    },
  })
  schema.set('timestamps', { createdAt: true, updatedAt: false })
  schema.set('versionKey', false)
  schema.set('strict', 'throw')

  const entity = opts.entityField
  schema.index({ [entity]: 1, fiscalYear: 1, revision: 1 }, { unique: true })
  schema.index(
    { [entity]: 1, fiscalYear: 1 },
    { unique: true, partialFilterExpression: { isCurrent: true } },
  )
  schema.index({ fiscalYear: 1, isCurrent: 1 })

  const blocked = () => {
    throw new Error(`${opts.collection} is append-only (only supersede is allowed)`)
  }
  for (const op of [
    'deleteOne',
    'deleteMany',
    'findOneAndDelete',
    'replaceOne',
    'findOneAndReplace',
    'updateMany',
  ] as const) {
    schema.pre(op, blocked)
  }
  for (const op of ['updateOne', 'findOneAndUpdate'] as const) {
    schema.pre(op, function () {
      const update = this.getUpdate() as Record<string, unknown> | null
      const keys = Object.keys(update ?? {})
      const set = (update?.$set ?? {}) as Record<string, unknown>
      const onlySupersede =
        keys.length === 1 &&
        keys[0] === '$set' &&
        Object.keys(set).every((k) => k === 'isCurrent' || k === 'supersededAt') &&
        set.isCurrent === false
      if (!onlySupersede) blocked()
    })
  }
}
