import 'server-only'
import type { ProviderYearCost } from '@/domain/cost/provider-cost'
import type { PositionLevel } from '@/domain/registry/positions'
import type { ProviderStatus } from '@/domain/registry/provider-status'
import type { Actor } from '@/server/auth/actor'
import { can } from '@/server/authz/can'
import type { Provider } from '@/server/repositories/providers'
import type { RevisionMetaDTO } from './revision'

/** Custo do prestador. Só existe no DTO para quem tem `person.salary.view` na BU (regra crítica 4). */
export interface ProviderCostDTO {
  contractAnnual: number
  /** Contrato no ano = 12 notas + 13ª de dezembro (o que a tela mostra). */
  contractWithThirteenth: number
  thirteenth: number
  itemsAnnual: number
  annual: number
  monthly: number
  hourly: number
}

export interface ProviderSummaryDTO {
  id: string
  name: string
  email: string | null
  positionId: string
  positionName: string
  level: PositionLevel | null
  buId: string
  buName: string
  status: ProviderStatus
  startDate: string | null
  endDate: string | null
  version: number
  hasPlan: boolean
  /** Ausente (a chave nem existe) sem permissão de salário. */
  cost?: ProviderCostDTO
}

export interface ProviderPlanDTO {
  meta: RevisionMetaDTO
  /** Ausente sem permissão de salário. */
  contract?: number[]
  items: string[][]
}

const toCost = (c: ProviderYearCost): ProviderCostDTO => ({
  contractAnnual: c.contractAnnual,
  contractWithThirteenth: c.contractAnnual + c.thirteenth,
  thirteenth: c.thirteenth,
  itemsAnnual: c.itemsAnnual,
  annual: c.annual,
  monthly: c.monthly,
  hourly: c.hourly,
})

export function canSeeContract(actor: Actor, buId: string): boolean {
  return can(actor, 'person.salary.view', { buId })
}

/**
 * Único ponto que transforma prestador em DTO (equivalente ao serializePerson da regra 4):
 * sem permissão, `cost` não é nem calculado no DTO.
 */
export function serializeProvider(
  actor: Actor,
  p: Provider,
  ctx: {
    positionName: string
    level: PositionLevel | null
    buName: string
    hasPlan: boolean
    cost: ProviderYearCost | null
  },
): ProviderSummaryDTO {
  const base: ProviderSummaryDTO = {
    id: p.id,
    name: p.name,
    email: p.email,
    positionId: p.positionId,
    positionName: ctx.positionName,
    level: ctx.level,
    buId: p.buId,
    buName: ctx.buName,
    status: p.status,
    startDate: p.startDate?.toISOString().slice(0, 10) ?? null,
    endDate: p.endDate?.toISOString().slice(0, 10) ?? null,
    version: p.version,
    hasPlan: ctx.hasPlan,
  }
  if (ctx.cost && canSeeContract(actor, p.buId)) base.cost = toCost(ctx.cost)
  return base
}

export { toCost as toProviderCostDTO }
