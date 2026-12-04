import 'server-only'
import { bp } from '@/domain/money/bp'
import type { PricingDefaults } from '@/domain/pricing/defaults'
import { getConnection } from '@/server/db/connection'
import { pricingDefaultPlanModel, type PricingDefaultPlanDoc } from '@/server/db/models/pricing-default-plan'
import { createYearPlanRepo } from './year-plans'

/** Id fixo do padrão global de precificação (um só conjunto de padrões por ano). */
export const PRICING_DEFAULTS_ID = '707269636564656661756c74'

export const pricingDefaultsRepo = createYearPlanRepo<PricingDefaultPlanDoc, PricingDefaults>({
  model: async () => pricingDefaultPlanModel(await getConnection()),
  entityField: 'scopeId',
  toPayload: (d) => ({
    taxRateBp: bp(d.taxRateBp),
    markupBp: {
      squad: bp(d.markupBp.squad),
      infra: bp(d.markupBp.infra),
      licenses: bp(d.markupBp.licenses),
      vendors: bp(d.markupBp.vendors),
      media_other: bp(d.markupBp.media_other),
    },
  }),
  fromPayload: (p) => ({ taxRateBp: p.taxRateBp, markupBp: { ...p.markupBp } }),
})
