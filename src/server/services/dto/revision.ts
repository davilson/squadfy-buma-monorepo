import 'server-only'
import type { YearPlan } from '@/server/repositories/year-plans'

/** Uma revisão de grade para o histórico (D2). O payload vem já serializado pelo serviço. */
export interface RevisionDTO<P> {
  revision: number
  isCurrent: boolean
  createdAt: string
  authorName: string | null
  origin: 'screen' | 'agent' | 'system'
  payload: P
}

export interface RevisionMetaDTO {
  revision: number
  savedAt: string
  savedBy: string | null
  origin: 'screen' | 'agent' | 'system'
}

export function toRevisionMeta(
  plan: YearPlan<unknown>,
  names: ReadonlyMap<string, string>,
): RevisionMetaDTO {
  return {
    revision: plan.revision,
    savedAt: plan.createdAt.toISOString(),
    savedBy: plan.createdBy ? (names.get(plan.createdBy) ?? null) : null,
    origin: plan.origin,
  }
}

export function toRevisionDTO<P, Q>(
  plan: YearPlan<P>,
  names: ReadonlyMap<string, string>,
  payload: (p: P) => Q,
): RevisionDTO<Q> {
  return {
    revision: plan.revision,
    isCurrent: plan.isCurrent,
    createdAt: plan.createdAt.toISOString(),
    authorName: plan.createdBy ? (names.get(plan.createdBy) ?? null) : null,
    origin: plan.origin,
    payload: payload(plan.payload),
  }
}
