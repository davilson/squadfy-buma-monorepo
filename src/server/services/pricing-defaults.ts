import 'server-only'
import { z } from 'zod'
import { fiscalYear, type FiscalYear } from '@/domain/fiscal/fiscal-year'
import { bp } from '@/domain/money/bp'
import { COMPONENT_KINDS } from '@/domain/pricing/components'
import { INITIAL_DEFAULTS, validateDefaults, type PricingDefaults } from '@/domain/pricing/defaults'
import { DomainError } from '@/domain/shared/errors'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan, can } from '@/server/authz/can'
import { withTransaction, type DbSession } from '@/server/db/transaction'
import { PRICING_DEFAULTS_ID, pricingDefaultsRepo } from '@/server/repositories/pricing-defaults'
import type { YearPlan } from '@/server/repositories/year-plans'
import { profileNames } from './authors'
import { withConflictDetails } from './conflict'
import {
  toPricingDefaultsDTO,
  toPricingDefaultsPayloadDTO,
  type PricingDefaultsDTO,
  type PricingDefaultsPayloadDTO,
} from './dto/pricing-defaults'
import { toRevisionDTO, type RevisionDTO } from './dto/revision'
import { bpSchema, fiscalYearSchema, revisionSchema } from './schemas/registry'

export const PricingDefaultsRef = z.object({ fiscalYear: fiscalYearSchema })
export type PricingDefaultsRef = z.input<typeof PricingDefaultsRef>

const markupSchema = bpSchema.min(0, 'Informe um markup maior ou igual a zero')

export const SavePricingDefaultsInput = PricingDefaultsRef.extend({
  expectedRevision: revisionSchema,
  taxRateBp: bpSchema.min(0, 'Informe um imposto maior ou igual a zero').max(9_999, 'Informe um imposto menor que 100%.'),
  markupBp: z.object(Object.fromEntries(COMPONENT_KINDS.map((k) => [k, markupSchema])) as Record<(typeof COMPONENT_KINDS)[number], typeof markupSchema>),
})
export type SavePricingDefaultsInput = z.input<typeof SavePricingDefaultsInput>

const toDefaults = (i: z.output<typeof SavePricingDefaultsInput>): PricingDefaults => ({
  taxRateBp: bp(i.taxRateBp),
  markupBp: {
    squad: bp(i.markupBp.squad),
    infra: bp(i.markupBp.infra),
    licenses: bp(i.markupBp.licenses),
    vendors: bp(i.markupBp.vendors),
    media_other: bp(i.markupBp.media_other),
  },
})

const snapshot = (plan: YearPlan<PricingDefaults> | null) =>
  plan ? { fiscalYear: plan.fiscalYear, revision: plan.revision, ...toPricingDefaultsPayloadDTO(plan.payload) } : null

export interface PricingDefaultsView {
  plan: PricingDefaultsDTO | null
  /** Anos com padrões (seletor e cópia). */
  years: number[]
  /** Ano sem padrões: de qual ano anterior as propostas herdam (`null` = valores iniciais). */
  inheritedFrom: number | null
  /** Valores de partida para editar um ano sem padrões: os herdados (ou os iniciais). */
  startValues: PricingDefaultsPayloadDTO
  canEdit: boolean
}

/** Padrões efetivos de um ano: o próprio, ou o último ano anterior com padrões (regra 8), ou os iniciais. */
export interface ResolvedDefaults {
  defaults: PricingDefaults
  /** Ano/revisão de onde vieram; `null` = `INITIAL_DEFAULTS` (nenhum ano cadastrado). */
  source: { fiscalYear: FiscalYear; revision: number } | null
}

async function resolve(year: number, opts: { session?: DbSession } = {}): Promise<ResolvedDefaults> {
  const years = await pricingDefaultsRepo.years(PRICING_DEFAULTS_ID, opts)
  const usable = years.filter((y) => y <= year)
  const pick = usable[usable.length - 1]
  if (pick === undefined) return { defaults: INITIAL_DEFAULTS, source: null }
  const plan = await pricingDefaultsRepo.current(PRICING_DEFAULTS_ID, pick, opts)
  if (!plan) return { defaults: INITIAL_DEFAULTS, source: null }
  return { defaults: plan.payload, source: { fiscalYear: plan.fiscalYear, revision: plan.revision } }
}

export const pricingDefaultsService = {
  /** Uso interno (criação de proposta/componente): sem actor; quem chama já checou a permissão. */
  resolve,

  async get(actor: Actor, raw: PricingDefaultsRef): Promise<PricingDefaultsView> {
    const ref = PricingDefaultsRef.parse(raw)
    assertCan(actor, 'registry.view')
    const [plan, years, names, resolved] = await Promise.all([
      pricingDefaultsRepo.current(PRICING_DEFAULTS_ID, ref.fiscalYear),
      pricingDefaultsRepo.years(PRICING_DEFAULTS_ID),
      profileNames(),
      resolve(ref.fiscalYear),
    ])
    const inherited = plan ? null : ([...years].reverse().find((y) => y < ref.fiscalYear) ?? null)
    return {
      plan: plan ? toPricingDefaultsDTO(plan, names) : null,
      years,
      inheritedFrom: inherited,
      startValues: toPricingDefaultsPayloadDTO(resolved.defaults),
      canEdit: can(actor, 'pricing.edit'),
    }
  },

  async save(actor: Actor, raw: SavePricingDefaultsInput): Promise<PricingDefaultsDTO> {
    const input = SavePricingDefaultsInput.parse(raw)
    assertCan(actor, 'pricing.edit')
    const defaults = toDefaults(input)
    validateDefaults(defaults)
    const { after } = await withConflictDetails(
      () =>
        withTransaction(async (session) => {
          const result = await pricingDefaultsRepo.save(
            PRICING_DEFAULTS_ID,
            input.fiscalYear,
            input.expectedRevision,
            defaults,
            { createdBy: actor.profileId, origin: actor.origin },
            { session },
          )
          await record(
            actor,
            {
              action: 'pricing_defaults.save',
              entity: 'pricing_defaults',
              entityId: `global:${input.fiscalYear}`,
              before: snapshot(result.before),
              after: snapshot(result.after),
            },
            { session },
          )
          return result
        }),
      () => pricingDefaultsRepo.current(PRICING_DEFAULTS_ID, input.fiscalYear),
    )
    return toPricingDefaultsDTO(after, await profileNames())
  },

  /** Cria N+1 igual a N. Ano já existente → `year_exists`. */
  async copyYear(actor: Actor, raw: PricingDefaultsRef): Promise<void> {
    const ref = PricingDefaultsRef.parse(raw)
    assertCan(actor, 'pricing.edit')
    const target = fiscalYear(ref.fiscalYear + 1)
    await withTransaction(async (session) => {
      const source = await pricingDefaultsRepo.current(PRICING_DEFAULTS_ID, ref.fiscalYear, { session })
      if (!source) throw new DomainError('not_found', 'source year has no defaults')
      const created = await pricingDefaultsRepo.createYear(
        PRICING_DEFAULTS_ID,
        target,
        source.payload,
        { createdBy: actor.profileId, origin: actor.origin, reason: `Cópia de ${ref.fiscalYear}` },
        { session },
      )
      await record(
        actor,
        {
          action: 'pricing_defaults.copy_year',
          entity: 'pricing_defaults',
          entityId: `global:${target}`,
          before: null,
          after: { ...snapshot(created), copiedFrom: ref.fiscalYear },
        },
        { session },
      )
    })
  },

  async history(actor: Actor, raw: PricingDefaultsRef): Promise<RevisionDTO<PricingDefaultsPayloadDTO>[]> {
    const ref = PricingDefaultsRef.parse(raw)
    assertCan(actor, 'registry.view')
    const [plans, names] = await Promise.all([pricingDefaultsRepo.history(PRICING_DEFAULTS_ID, ref.fiscalYear), profileNames()])
    return plans.map((p) => toRevisionDTO(p, names, toPricingDefaultsPayloadDTO))
  },
}
