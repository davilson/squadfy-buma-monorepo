import 'server-only'
import { toMonthlyGrid, type MonthlyGrid } from '@/domain/fiscal/monthly-grid'
import { cents, type Cents } from '@/domain/money/cents'
import { asBusinessUnitId, type BusinessUnitId } from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import { providerPlanModel, type ProviderPlanDoc } from '@/server/db/models/provider-plan'
import { toObjectId } from './errors'
import { createYearPlanRepo } from './year-plans'

/** Payload do plano anual do prestador. `contract` é dado sensível (salário). */
export interface ProviderPlanPayload {
  buId: BusinessUnitId
  contract: MonthlyGrid<Cents>
  items: MonthlyGrid<readonly string[]>
}

export const providerPlansRepo = createYearPlanRepo<ProviderPlanDoc, ProviderPlanPayload>({
  model: async () => providerPlanModel(await getConnection()),
  entityField: 'providerId',
  toPayload: (d) => ({
    buId: asBusinessUnitId(d.buId.toHexString()),
    contract: toMonthlyGrid(d.contract.map(cents)),
    items: toMonthlyGrid(d.items.map((month) => month.map((id) => id.toHexString()))),
  }),
  fromPayload: (p) => ({
    buId: toObjectId(p.buId),
    contract: [...p.contract],
    items: p.items.map((month) => month.map(toObjectId)),
  }),
})
