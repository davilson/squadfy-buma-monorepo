import type { FiscalYear } from '../fiscal/fiscal-year'
import { bp, ratioToBp, type Bp } from '../money/bp'
import { roundToCents, type Cents } from '../money/cents'
import { Decimal } from '../money/decimal'
import { DomainError } from '../shared/errors'
import { componentCascade, directCostTotal, sumCascades, type ExactCascade } from './component-pricing'
import type { ComponentInput, ComponentKind, Discount, ScenarioInput } from './components'
import { scenarioFteHundredths } from './fte'
import type { YearMonth } from './period'
import { referenceAlert, type ReferenceAlert, type ReferencePriceLookup } from './reference-sanity'
import { CURRENT_ROUNDING_POLICY, roundCascade, roundTotals, type RoundedCascade, type RoundingPolicy } from './rounding'
import { squadItemCost, type ItemCostResolver, type ItemMonthCost } from './squad-cost'

export interface PricingContext {
  readonly period: readonly YearMonth[]
  readonly resolveCost: ItemCostResolver
  /** Meta de margem s/ valor sem imposto da BU no ano do mês de início; `null` = BU sem meta. */
  readonly marginTargetBp: Bp | null
  /** Sem lookup, nenhum alerta de referência é calculado (ex.: actor sem `person.salary.view`). */
  readonly referencePrice?: ReferencePriceLookup
  readonly rounding?: RoundingPolicy
}

export interface ItemResult {
  readonly itemId: string
  readonly costCents: Cents
  readonly months: readonly ItemMonthCost[]
  readonly fallbackYears: readonly FiscalYear[]
  readonly missing: boolean
  readonly referenceAlert: ReferenceAlert | null
}

export interface ComponentResult extends RoundedCascade {
  readonly kind: ComponentKind
  readonly markupBp: Bp
  readonly taxRateBp: Bp
  readonly discount: Discount
  readonly squadCostCents: Cents
  readonly directCostCents: Cents
  readonly items: readonly ItemResult[]
}

export type PricingAlert =
  | { readonly code: 'below_target'; readonly gapBp: Bp }
  | { readonly code: 'no_target' }
  | { readonly code: 'cost_fallback'; readonly itemIds: readonly string[]; readonly years: readonly FiscalYear[] }
  | { readonly code: 'cost_not_available'; readonly itemIds: readonly string[] }
  | { readonly code: 'below_reference'; readonly itemIds: readonly string[] }

export interface PricingResult {
  readonly components: readonly ComponentResult[]
  readonly totals: RoundedCascade
  /** Margem s/ valor sem imposto — a leitura comparada à meta. `null` sem valor. */
  readonly marginOnNetBp: Bp | null
  /** Margem s/ valor do contrato (informativa). */
  readonly marginOnGrossBp: Bp | null
  /** Markup efetivo = lucro ÷ custo ("markup não é margem"). */
  readonly effectiveMarkupBp: Bp | null
  readonly marginTargetBp: Bp | null
  /** margem − meta, em bp (negativo = abaixo). `null` sem meta ou sem margem. */
  readonly targetGapBp: Bp | null
  readonly fteHundredths: number
  readonly alerts: readonly PricingAlert[]
}

interface ExactComponent {
  readonly input: ComponentInput
  readonly cascade: ExactCascade
  readonly squadCost: Decimal
  readonly directCost: Decimal
  readonly items: readonly ItemResult[]
}

function priceComponent(c: ComponentInput, ctx: PricingContext): ExactComponent {
  const items = c.squadItems.map((item) => {
    const cost = squadItemCost(item, ctx.period, ctx.resolveCost)
    return {
      exact: cost.cost,
      result: {
        itemId: item.id,
        costCents: roundToCents(cost.cost),
        months: cost.months,
        fallbackYears: cost.fallbackYears,
        missing: cost.missing,
        referenceAlert: ctx.referencePrice ? referenceAlert(item.positionId, cost.months, c.markupBp, ctx.referencePrice) : null,
      } satisfies ItemResult,
    }
  })
  const squadCost = items.reduce((acc, i) => acc.plus(i.exact), new Decimal(0))
  const directCost = c.directCosts.reduce((acc, d) => acc.plus(directCostTotal(d, ctx.period.length)), new Decimal(0))
  return {
    input: c,
    cascade: componentCascade(squadCost.plus(directCost), c),
    squadCost,
    directCost,
    items: items.map((i) => i.result),
  }
}

function assertUniqueKinds(components: readonly ComponentInput[]): void {
  const seen = new Set<ComponentKind>()
  for (const c of components) {
    if (seen.has(c.kind)) throw new DomainError('validation_error', 'duplicate component kind', { kind: c.kind })
    seen.add(c.kind)
  }
}

function alertsOf(components: readonly ExactComponent[], marginOnNetBp: Bp | null, ctx: PricingContext): PricingAlert[] {
  const alerts: PricingAlert[] = []
  if (ctx.marginTargetBp === null) alerts.push({ code: 'no_target' })
  else if (marginOnNetBp !== null && marginOnNetBp < ctx.marginTargetBp) {
    alerts.push({ code: 'below_target', gapBp: bp(marginOnNetBp - ctx.marginTargetBp) })
  }
  const items = components.flatMap((c) => c.items)
  const fallback = items.filter((i) => i.fallbackYears.length > 0)
  if (fallback.length > 0) {
    const years = [...new Set(fallback.flatMap((i) => i.fallbackYears))].sort((a, b) => a - b)
    alerts.push({ code: 'cost_fallback', itemIds: fallback.map((i) => i.itemId), years })
  }
  const missing = items.filter((i) => i.missing)
  if (missing.length > 0) alerts.push({ code: 'cost_not_available', itemIds: missing.map((i) => i.itemId) })
  const belowRef = items.filter((i) => i.referenceAlert !== null)
  if (belowRef.length > 0) alerts.push({ code: 'below_reference', itemIds: belowRef.map((i) => i.itemId) })
  return alerts
}

/**
 * Precifica um cenário (context regras 3–11; BUSINESS_LOGIC §2). Tudo em `Decimal`; arredonda só
 * no resultado, conforme a `RoundingPolicy`. Margens vêm dos totais **exatos**.
 */
export function proposalPricing(scenario: ScenarioInput, ctx: PricingContext): PricingResult {
  assertUniqueKinds(scenario.components)
  const exact = scenario.components.map((c) => priceComponent(c, ctx))
  const total = sumCascades(exact.map((e) => e.cascade))
  const marginOnNetBp = ratioToBp(total.profit, total.net)
  const marginOnGrossBp = ratioToBp(total.profit, total.gross)
  const effectiveMarkupBp = ratioToBp(total.profit, total.cost)
  const targetGapBp = ctx.marginTargetBp !== null && marginOnNetBp !== null ? bp(marginOnNetBp - ctx.marginTargetBp) : null
  const squadItems = scenario.components.flatMap((c) => c.squadItems)
  return {
    components: exact.map((e) => ({
      kind: e.input.kind,
      markupBp: e.input.markupBp,
      taxRateBp: e.input.taxRateBp,
      discount: e.input.discount,
      squadCostCents: roundToCents(e.squadCost),
      directCostCents: roundToCents(e.directCost),
      items: e.items,
      ...roundCascade(e.cascade),
    })),
    totals: roundTotals(
      exact.map((e) => e.cascade),
      total,
      ctx.rounding ?? CURRENT_ROUNDING_POLICY,
    ),
    marginOnNetBp,
    marginOnGrossBp,
    effectiveMarkupBp,
    marginTargetBp: ctx.marginTargetBp,
    targetGapBp,
    fteHundredths: scenarioFteHundredths(squadItems, ctx.period.length),
    alerts: alertsOf(exact, marginOnNetBp, ctx),
  }
}
