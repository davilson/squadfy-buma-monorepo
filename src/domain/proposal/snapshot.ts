import type { FiscalYear } from '../fiscal/fiscal-year'
import type { Bp } from '../money/bp'
import type { Cents } from '../money/cents'
import type { ScenarioInput, SquadItemInput } from '../pricing/components'
import type { YearMonth } from '../pricing/period'
import { proposalPricing, type PricingResult } from '../pricing/proposal-pricing'
import type { ReferencePriceLookup } from '../pricing/reference-sanity'
import type { RoundingPolicy } from '../pricing/rounding'
import type { ItemCostResolver } from '../pricing/squad-cost'

/** De onde veio o custo mensal de um item (auditoria e reprodução). */
export type CostSource =
  | { readonly kind: 'provider'; readonly providerId: string; readonly planRevision: number }
  | { readonly kind: 'average'; readonly positionId: string; readonly providerCount: number }

export interface SnapshotMonthCost extends YearMonth {
  readonly monthlyCents: Cents | null
  readonly sourceYear: FiscalYear | null
}

export interface SnapshotItemCost {
  readonly itemId: string
  readonly source: CostSource | null
  readonly months: readonly SnapshotMonthCost[]
}

export interface SnapshotReferencePrice extends YearMonth {
  readonly positionId: string
  readonly cents: Cents
}

export interface ScenarioSnapshot {
  readonly scenarioId: string
  readonly costs: readonly SnapshotItemCost[]
  readonly result: PricingResult
}

/**
 * Snapshot gravado no envio para aprovação (ADR-008; context regra 13). Contém custo por pessoa:
 * fica **só no banco**; nunca vai para auditoria, log, nem DTO sem `person.salary.view`.
 */
export interface VersionSnapshot {
  readonly referenceDate: string
  readonly rounding: RoundingPolicy
  readonly marginTarget: { readonly buId: string; readonly fiscalYear: number; readonly revision: number; readonly bp: Bp } | null
  readonly defaults: { readonly fiscalYear: number; readonly revision: number } | null
  readonly referenceTable: readonly { readonly fiscalYear: number; readonly revision: number }[]
  readonly referencePrices: readonly SnapshotReferencePrice[]
  readonly scenarios: readonly ScenarioSnapshot[]
}

const ymKey = (ym: YearMonth) => `${ym.year}-${ym.month}`

/** Custos de um cenário a partir do resultado calculado + origem resolvida no servidor. */
export function snapshotCostsOf(
  scenario: ScenarioInput,
  result: PricingResult,
  sourceOf: (item: SquadItemInput) => CostSource | null,
): SnapshotItemCost[] {
  const items = new Map(scenario.components.flatMap((c) => c.squadItems).map((i) => [i.id, i]))
  return result.components.flatMap((c) =>
    c.items.map((r) => {
      const item = items.get(r.itemId)
      return { itemId: r.itemId, source: item ? sourceOf(item) : null, months: r.months }
    }),
  )
}

/** Resolver que lê só do snapshot: o mesmo custo mês a mês, sem banco. */
export function costResolverFromSnapshot(costs: readonly SnapshotItemCost[]): ItemCostResolver {
  const byItem = new Map(costs.map((c) => [c.itemId, new Map(c.months.map((m) => [ymKey(m), m]))]))
  return (item, ym) => {
    const m = byItem.get(item.id)?.get(ymKey(ym))
    if (!m || m.monthlyCents === null || m.sourceYear === null) return null
    return { monthlyCents: m.monthlyCents, sourceYear: m.sourceYear }
  }
}

export function referenceLookupFromSnapshot(prices: readonly SnapshotReferencePrice[]): ReferencePriceLookup {
  const map = new Map(prices.map((p) => [`${p.positionId}:${ymKey(p)}`, p.cents]))
  return (positionId, ym) => map.get(`${positionId}:${ymKey(ym)}`) ?? null
}

/** Recalcula um cenário congelado: tem que dar exatamente o `result` gravado (regra crítica 8). */
export function recalculateFromSnapshot(
  scenario: ScenarioInput,
  snapshot: VersionSnapshot,
  scenarioId: string,
  proposalPeriod: readonly YearMonth[],
  withReference: boolean,
): PricingResult {
  const s = snapshot.scenarios.find((x) => x.scenarioId === scenarioId)
  if (!s) throw new RangeError(`scenario ${scenarioId} not in snapshot`)
  return proposalPricing(scenario, {
    period: proposalPeriod,
    resolveCost: costResolverFromSnapshot(s.costs),
    marginTargetBp: snapshot.marginTarget?.bp ?? null,
    rounding: snapshot.rounding,
    ...(withReference ? { referencePrice: referenceLookupFromSnapshot(snapshot.referencePrices) } : {}),
  })
}
