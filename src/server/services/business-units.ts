import 'server-only'
import type { Actor } from '@/server/auth/actor'
import { assertCan, visibleBuIds } from '@/server/authz/can'
import { businessUnitsRepo, type BusinessUnit } from '@/server/repositories/business-units'

export interface BusinessUnitDTO {
  id: string
  name: string
}

const toDTO = (bu: BusinessUnit): BusinessUnitDTO => ({ id: bu.id, name: bu.name })

export const businessUnitsService = {
  /** BUs que o actor enxerga (seletor do shell). Diretoria geral vê todas. */
  async listForActor(actor: Actor): Promise<BusinessUnitDTO[]> {
    assertCan(actor, 'dashboard.view')
    const ids = visibleBuIds(actor, 'dashboard.view')
    const bus = ids === null ? await businessUnitsRepo.listActive() : await businessUnitsRepo.listByIds(ids)
    return bus.map(toDTO)
  },

  /** Todas as BUs, para atribuir acesso (só quem gerencia usuários). */
  async listAssignable(actor: Actor): Promise<BusinessUnitDTO[]> {
    assertCan(actor, 'users.manage')
    return (await businessUnitsRepo.listActive()).map(toDTO)
  },
}
