import 'server-only'
import { getConnection } from './connection'
import { auditEventModel } from './models/audit-event'
import { buGoalPlanModel } from './models/bu-goal-plan'
import { businessUnitModel } from './models/business-unit'
import { positionModel } from './models/position'
import { providerModel } from './models/provider'
import { userProfileModel } from './models/user-profile'

/** Cria/ajusta os índices declarados nos schemas. Rodar em deploy e no setup local. */
export async function syncAllIndexes(): Promise<void> {
  const conn = await getConnection()
  await Promise.all(
    [userProfileModel(conn), businessUnitModel(conn), auditEventModel(conn), buGoalPlanModel(conn), providerModel(conn), positionModel(conn)].map((m) =>
      m.syncIndexes(),
    ),
  )
}
