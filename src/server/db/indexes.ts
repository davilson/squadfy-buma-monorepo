import 'server-only'
import { getConnection } from './connection'
import { auditEventModel } from './models/audit-event'
import { buGoalPlanModel } from './models/bu-goal-plan'
import { clientModel } from './models/client'
import { costItemModel } from './models/cost-item'
import { costItemPricePlanModel } from './models/cost-item-price-plan'
import { businessUnitModel } from './models/business-unit'
import { positionModel } from './models/position'
import { pricingDefaultPlanModel } from './models/pricing-default-plan'
import { proposalModel } from './models/proposal'
import { proposalVersionModel } from './models/proposal-version'
import { providerModel } from './models/provider'
import { providerPlanModel } from './models/provider-plan'
import { referencePricePlanModel } from './models/reference-price-plan'
import { userProfileModel } from './models/user-profile'

/** Cria/ajusta os índices declarados nos schemas. Rodar em deploy e no setup local. */
export async function syncAllIndexes(): Promise<void> {
  const conn = await getConnection()
  await Promise.all(
    [
      userProfileModel(conn),
      businessUnitModel(conn),
      auditEventModel(conn),
      buGoalPlanModel(conn),
      providerModel(conn),
      positionModel(conn),
      referencePricePlanModel(conn),
      costItemModel(conn),
      costItemPricePlanModel(conn),
      providerPlanModel(conn),
      clientModel(conn),
      pricingDefaultPlanModel(conn),
      proposalModel(conn),
      proposalVersionModel(conn),
    ].map((m) => m.syncIndexes()),
  )
}
