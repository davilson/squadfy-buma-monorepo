import 'server-only'
import { toMonthlyGrid, type MonthlyGrid } from '@/domain/fiscal/monthly-grid'
import { bp, type Bp } from '@/domain/money/bp'
import { cents, type Cents } from '@/domain/money/cents'
import { asPositionId, type PositionId } from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import {
  referencePricePlanModel,
  type ReferencePricePlanDoc,
} from '@/server/db/models/reference-price-plan'
import { toObjectId } from './errors'
import { createYearPlanRepo } from './year-plans'

/** Id fixo da tabela global (uma só tabela de referência na Squadfy). */
export const REFERENCE_TABLE_ID = '5265666572656e6365000001'

export interface ReferenceLine {
  positionId: PositionId
  monthly: MonthlyGrid<Cents>
}

export interface ReferenceTable {
  lines: ReferenceLine[]
  copiedFrom: { year: number; adjustBp: Bp | null } | null
}

export const referencePricesRepo = createYearPlanRepo<ReferencePricePlanDoc, ReferenceTable>({
  model: async () => referencePricePlanModel(await getConnection()),
  entityField: 'tableId',
  toPayload: (d) => ({
    lines: d.lines.map((l) => ({
      positionId: asPositionId(l.positionId.toHexString()),
      monthly: toMonthlyGrid(l.monthly.map(cents)),
    })),
    copiedFrom: d.copiedFrom
      ? {
          year: d.copiedFrom.year,
          adjustBp: d.copiedFrom.adjustBp === null ? null : bp(d.copiedFrom.adjustBp),
        }
      : null,
  }),
  fromPayload: (p) => ({
    lines: p.lines.map((l) => ({ positionId: toObjectId(l.positionId), monthly: [...l.monthly] })),
    copiedFrom: p.copiedFrom,
  }),
})
