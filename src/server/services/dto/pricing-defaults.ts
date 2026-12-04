import 'server-only'
import { COMPONENT_KINDS, type ComponentKind } from '@/domain/pricing/components'
import { equivalentMarginBp, type PricingDefaults } from '@/domain/pricing/defaults'
import type { YearPlan } from '@/server/repositories/year-plans'
import { toRevisionMeta, type RevisionMetaDTO } from './revision'

export interface PricingDefaultsPayloadDTO {
  taxRateBp: number
  markups: { kind: ComponentKind; markupBp: number; equivalentMarginBp: number }[]
}

export interface PricingDefaultsDTO extends PricingDefaultsPayloadDTO {
  fiscalYear: number
  meta: RevisionMetaDTO
}

export function toPricingDefaultsPayloadDTO(p: PricingDefaults): PricingDefaultsPayloadDTO {
  return {
    taxRateBp: p.taxRateBp,
    markups: COMPONENT_KINDS.map((kind) => ({
      kind,
      markupBp: p.markupBp[kind],
      equivalentMarginBp: equivalentMarginBp(p.markupBp[kind]),
    })),
  }
}

export function toPricingDefaultsDTO(plan: YearPlan<PricingDefaults>, names: ReadonlyMap<string, string>): PricingDefaultsDTO {
  return { fiscalYear: plan.fiscalYear, meta: toRevisionMeta(plan, names), ...toPricingDefaultsPayloadDTO(plan.payload) }
}
