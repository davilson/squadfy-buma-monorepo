import 'server-only'
import type { ComponentKind } from '@/domain/pricing/components'
import { itemMonths, periodLabel, type YearMonth } from '@/domain/pricing/period'
import type { ComponentResult, ItemResult, PricingAlert, PricingResult } from '@/domain/pricing/proposal-pricing'
import type { RoundedCascade } from '@/domain/pricing/rounding'
import type { Actor } from '@/server/auth/actor'
import type { Scenario } from '@/server/repositories/proposal-versions'
import { canSeeContract } from './provider'

export type TotalsDTO = Omit<RoundedCascade, never>

/** Item do Squad. Campos de custo e o alerta de referência só existem com `person.salary.view`. */
export interface SquadItemDTO {
  id: string
  kind: 'provider' | 'profile' | 'hire'
  providerId: string | null
  /** Nome da pessoa; para perfil e vaga, `null` (a tela mostra "Perfil genérico"/"Vaga"). */
  personName: string | null
  positionId: string
  positionLabel: string
  dedicationBp: number
  startOffset: number
  months: number
  periodLabel: string
  /** Algum mês sem custo (`cost_not_available`). Não revela valor. */
  missing: boolean
  /** Anos que usaram o custo de um ano anterior. Não revela valor. */
  fallbackYears: number[]
  /** Ano de onde veio o custo nos meses com fallback (badge "Custo de AAAA"). Não revela valor. */
  fallbackSourceYear: number | null
  /** Só com permissão: custo no período e custo mensal por ano (tooltip "Varia por ano"). */
  costCents?: number
  monthlyByYear?: { year: number; sourceYear: number | null; monthlyCents: number | null }[]
  referenceAlert?: { year: number; month: number; impliedCents: number; referenceCents: number; deviationBp: number }
}

export interface DirectCostDTO {
  id: string
  description: string
  amountCents: number
  recurrence: 'monthly' | 'one_time'
  totalCents: number
}

export interface ComponentDTO extends TotalsDTO {
  kind: ComponentKind
  markupBp: number
  taxRateBp: number
  discount: { kind: 'bp' | 'cents'; value: number }
  /** Agregado do componente (visível a quem vê a proposta). */
  squadCostCents: number
  directCostCents: number
  items: SquadItemDTO[]
  directCosts: DirectCostDTO[]
}

export type AlertDTO =
  | { code: 'below_target'; gapBp: number }
  | { code: 'no_target' }
  | { code: 'cost_fallback'; itemIds: string[]; years: number[] }
  | { code: 'cost_not_available'; itemIds: string[] }
  | { code: 'below_reference'; itemIds: string[] }

export interface PricingSummaryDTO {
  totals: TotalsDTO
  marginOnNetBp: number | null
  marginOnGrossBp: number | null
  effectiveMarkupBp: number | null
  marginTargetBp: number | null
  targetGapBp: number | null
  fteHundredths: number
  alerts: AlertDTO[]
}

export interface ScenarioDTO {
  id: string
  name: string
  isPrimary: boolean
  components: ComponentDTO[]
  /** `null` quando o cenário não pôde ser calculado (ex.: desconto passou do valor depois que o custo caiu). */
  summary: PricingSummaryDTO | null
  /** Código do erro de cálculo, quando `summary` é null. */
  pricingError: string | null
}

export interface NameMaps {
  providers: ReadonlyMap<string, string>
  positions: ReadonlyMap<string, string>
}

const totalsOf = (r: RoundedCascade): TotalsDTO => ({
  costCents: r.costCents,
  markupCents: r.markupCents,
  discountCents: r.discountCents,
  netCents: r.netCents,
  taxCents: r.taxCents,
  grossCents: r.grossCents,
  profitCents: r.profitCents,
})

const ZERO: TotalsDTO = { costCents: 0, markupCents: 0, discountCents: 0, netCents: 0, taxCents: 0, grossCents: 0, profitCents: 0 } as TotalsDTO

function fallbackSource(item: ItemResult | undefined): number | null {
  const years = (item?.months ?? []).filter((m) => m.sourceYear !== null && m.sourceYear !== m.year).map((m) => m.sourceYear as number)
  return years.length > 0 ? Math.max(...years) : null
}

function monthlyByYear(item: ItemResult) {
  const seen = new Map<number, { year: number; sourceYear: number | null; monthlyCents: number | null }>()
  for (const m of item.months) if (!seen.has(m.year)) seen.set(m.year, { year: m.year, sourceYear: m.sourceYear, monthlyCents: m.monthlyCents })
  return [...seen.values()]
}

/** Alerta de referência é dado derivado de salário: some inteiro sem permissão (context regra 11). */
function alertsFor(alerts: readonly PricingAlert[], canSee: boolean): AlertDTO[] {
  return alerts
    .filter((a) => canSee || a.code !== 'below_reference')
    .map((a) => {
      switch (a.code) {
        case 'below_target':
          return { code: a.code, gapBp: a.gapBp }
        case 'no_target':
          return { code: a.code }
        case 'cost_fallback':
          return { code: a.code, itemIds: [...a.itemIds], years: [...a.years] }
        default:
          return { code: a.code, itemIds: [...a.itemIds] }
      }
    })
}

export function serializeSummary(result: PricingResult, canSee: boolean): PricingSummaryDTO {
  return {
    totals: totalsOf(result.totals),
    marginOnNetBp: result.marginOnNetBp,
    marginOnGrossBp: result.marginOnGrossBp,
    effectiveMarkupBp: result.effectiveMarkupBp,
    marginTargetBp: result.marginTargetBp,
    targetGapBp: result.targetGapBp,
    fteHundredths: result.fteHundredths,
    alerts: alertsFor(result.alerts, canSee),
  }
}

/**
 * Único ponto que transforma um cenário em DTO (equivalente ao `serializeProvider`): sem
 * `person.salary.view` na BU da proposta, o custo por pessoa e o alerta de referência **não são
 * nem montados** no objeto — não é questão de esconder na tela (ux-principles; regra crítica 4).
 */
export function serializeScenario(
  actor: Actor,
  buId: string,
  scenario: Scenario,
  result: PricingResult | null,
  proposalPeriod: readonly YearMonth[],
  names: NameMaps,
  pricingError: string | null = null,
): ScenarioDTO {
  const canSee = canSeeContract(actor, buId)
  const byKind = new Map<ComponentKind, ComponentResult>((result?.components ?? []).map((c) => [c.kind, c]))
  return {
    id: scenario.id,
    name: scenario.name,
    isPrimary: scenario.isPrimary,
    pricingError,
    summary: result ? serializeSummary(result, canSee) : null,
    components: scenario.components.map((c) => {
      const r = byKind.get(c.kind)
      const itemResults = new Map((r?.items ?? []).map((i) => [i.itemId, i]))
      return {
        kind: c.kind,
        markupBp: c.markupBp,
        taxRateBp: c.taxRateBp,
        discount: { kind: c.discount.kind, value: c.discount.value },
        squadCostCents: r?.squadCostCents ?? 0,
        directCostCents: r?.directCostCents ?? 0,
        ...(r ? totalsOf(r) : ZERO),
        items: c.squadItems.map((i) => {
          const ir = itemResults.get(i.id)
          let label = ''
          try {
            label = periodLabel(itemMonths(proposalPeriod, i.startOffset, i.months))
          } catch {
            label = ''
          }
          const dto: SquadItemDTO = {
            id: i.id,
            kind: i.kind,
            providerId: i.providerId ?? null,
            personName: i.providerId ? (names.providers.get(i.providerId) ?? null) : null,
            positionId: i.positionId,
            positionLabel: names.positions.get(i.positionId) ?? '',
            dedicationBp: i.dedicationBp,
            startOffset: i.startOffset,
            months: i.months,
            periodLabel: label,
            missing: ir?.missing ?? false,
            fallbackYears: [...(ir?.fallbackYears ?? [])],
            fallbackSourceYear: fallbackSource(ir),
          }
          if (canSee && ir) {
            dto.costCents = ir.costCents
            dto.monthlyByYear = monthlyByYear(ir)
            if (ir.referenceAlert) dto.referenceAlert = { ...ir.referenceAlert }
          }
          return dto
        }),
        directCosts: c.directCosts.map((d) => ({
          id: d.id,
          description: d.description,
          amountCents: d.amountCents,
          recurrence: d.recurrence,
          totalCents: d.recurrence === 'monthly' ? d.amountCents * proposalPeriod.length : d.amountCents,
        })),
      }
    }),
  }
}
