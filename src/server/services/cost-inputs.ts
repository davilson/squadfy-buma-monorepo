import 'server-only'
import { positionAverageMonthlyCost } from '@/domain/cost/position-average'
import { providerYearCost } from '@/domain/cost/provider-cost'
import type { MonthlyGrid } from '@/domain/fiscal/monthly-grid'
import type { Cents } from '@/domain/money/cents'
import { costKeyOf, type SquadItemInput } from '@/domain/pricing/components'
import { yearsOf, type YearMonth } from '@/domain/pricing/period'
import type { ReferencePriceLookup } from '@/domain/pricing/reference-sanity'
import { yearCostResolver, type ItemCostResolver } from '@/domain/pricing/squad-cost'
import type { CostSource, SnapshotReferencePrice } from '@/domain/proposal/snapshot'
import { AVERAGE_COST_STATUSES } from '@/domain/registry/provider-status'
import { DomainError } from '@/domain/shared/errors'
import type { DbSession } from '@/server/db/transaction'
import { costItemPricesRepo } from '@/server/repositories/cost-items'
import { providerPlansRepo } from '@/server/repositories/provider-plans'
import { providersRepo } from '@/server/repositories/providers'
import { REFERENCE_TABLE_ID, referencePricesRepo } from '@/server/repositories/reference-prices'

/**
 * Insumos de custo de um cenário, resolvidos no servidor. Contém **custo por pessoa**: nunca sai
 * do servidor sem passar pelo serializador (`serializeProposalVersion`).
 */
export interface CostInputs {
  readonly resolveCost: ItemCostResolver
  readonly sourceOf: (item: SquadItemInput) => CostSource | null
  /** Presente só quando pedido (`withReference`): é dado derivado de salário (context regra 11). */
  readonly referencePrice?: ReferencePriceLookup
  readonly referencePrices: readonly SnapshotReferencePrice[]
  readonly referenceTable: readonly { fiscalYear: number; revision: number }[]
}

export interface CostInputsRequest {
  /** BU da proposta: pessoas nomeadas e médias de cargo vêm só dela (decisão de 03/12/2026). */
  readonly buId: string
  readonly period: readonly YearMonth[]
  readonly items: readonly SquadItemInput[]
  readonly withReference: boolean
}

const latest = <T>(byYear: ReadonlyMap<number, T>): T | null => {
  const years = [...byYear.keys()].sort((a, b) => a - b)
  const last = years[years.length - 1]
  return last === undefined ? null : (byYear.get(last) ?? null)
}

/**
 * Carrega em lote (uma vez por ano) o custo mensal diluído das pessoas nomeadas e a média por
 * cargo + nível das pessoas `active` **da BU da proposta**, em todos os anos até o fim do período
 * (o domínio faz o fallback de ano). Pessoa nomeada de outra BU → `not_found` (D9 fora do escopo).
 */
export async function loadCostInputs(req: CostInputsRequest, opts: { session?: DbSession } = {}): Promise<CostInputs> {
  const years = yearsOf(req.period)
  const maxYear = years[years.length - 1] ?? new Date().getUTCFullYear()

  const namedIds = [...new Set(req.items.flatMap((i) => (i.kind === 'provider' && i.providerId ? [i.providerId] : [])))]
  const avgPositions = new Set(req.items.filter((i) => i.kind !== 'provider').map((i) => i.positionId))

  const [buProviders, averageProviders] = await Promise.all([
    namedIds.length > 0 ? providersRepo.list({ buIds: [req.buId] }, opts) : Promise.resolve([]),
    avgPositions.size > 0
      ? providersRepo.list({ buIds: [req.buId], statuses: AVERAGE_COST_STATUSES }, opts)
      : Promise.resolve([]),
  ])
  const buProviderIds = new Set(buProviders.map((p) => p.id as string))
  for (const id of namedIds) {
    if (!buProviderIds.has(id)) throw new DomainError('not_found', 'provider not in proposal business unit')
  }
  const forAverage = averageProviders.filter((p) => avgPositions.has(p.positionId))
  const planIds = [...new Set([...namedIds, ...forAverage.map((p) => p.id as string)])]
  const plans = await providerPlansRepo.currentUpTo(maxYear, planIds, opts)

  const priceYears = [...new Set(plans.map((p) => p.fiscalYear))]
  const prices = new Map<number, Map<string, MonthlyGrid<Cents>>>()
  await Promise.all(
    priceYears.map(async (y) => {
      const rows = await costItemPricesRepo.currentMany(y, null, opts)
      prices.set(y, new Map(rows.map((r) => [r.entityId, r.payload])))
    }),
  )

  // Custo anual e mensal por pessoa e ano. Item vinculado sem preço → ano sem custo (não derruba).
  const annual = new Map<string, Map<number, { annual: Cents; monthly: Cents; revision: number }>>()
  for (const plan of plans) {
    const yearPrices = prices.get(plan.fiscalYear) ?? new Map()
    try {
      const cost = providerYearCost(plan.payload, (itemId, m) => yearPrices.get(itemId)?.[m] ?? null)
      const byYear = annual.get(plan.entityId) ?? new Map()
      byYear.set(plan.fiscalYear, { annual: cost.annual, monthly: cost.monthly, revision: plan.revision })
      annual.set(plan.entityId, byYear)
    } catch (error) {
      if (!(error instanceof DomainError && error.code === 'item_not_priced')) throw error
    }
  }

  const costsByKey = new Map<string, Map<number, Cents>>()
  const sources = new Map<string, CostSource>()
  for (const id of namedIds) {
    const byYear = annual.get(id)
    if (!byYear) continue
    const key = `provider:${id}`
    costsByKey.set(key, new Map([...byYear].map(([y, c]) => [y, c.monthly])))
    const last = latest(byYear)
    if (last) sources.set(key, { kind: 'provider', providerId: id, planRevision: last.revision })
  }
  for (const positionId of avgPositions) {
    const people = forAverage.filter((p) => p.positionId === positionId)
    const byYear = new Map<number, Cents>()
    const countByYear = new Map<number, number>()
    for (const y of new Set(plans.map((p) => p.fiscalYear))) {
      const annuals = people.flatMap((p) => {
        const c = annual.get(p.id)?.get(y)
        return c ? [c.annual] : []
      })
      const avg = positionAverageMonthlyCost(annuals)
      if (avg !== null) {
        byYear.set(y, avg)
        countByYear.set(y, annuals.length)
      }
    }
    const key = `average:${positionId}`
    costsByKey.set(key, byYear)
    const count = latest(countByYear)
    if (count !== null) sources.set(key, { kind: 'average', positionId, providerCount: count })
  }

  const referencePrices: SnapshotReferencePrice[] = []
  const referenceTable: { fiscalYear: number; revision: number }[] = []
  let referencePrice: ReferencePriceLookup | undefined
  if (req.withReference) {
    const positions = new Set(req.items.map((i) => i.positionId))
    const tables = await Promise.all(years.map((y) => referencePricesRepo.current(REFERENCE_TABLE_ID, y, opts)))
    const byKey = new Map<string, Cents>()
    for (const table of tables) {
      if (!table) continue
      referenceTable.push({ fiscalYear: table.fiscalYear, revision: table.revision })
      for (const line of table.payload.lines) {
        if (!positions.has(line.positionId)) continue
        line.monthly.forEach((value, month) => byKey.set(`${line.positionId}:${table.fiscalYear}-${month}`, value))
      }
    }
    for (const ym of req.period) {
      for (const positionId of positions) {
        const v = byKey.get(`${positionId}:${ym.year}-${ym.month}`)
        if (v !== undefined) referencePrices.push({ ...ym, positionId, cents: v })
      }
    }
    referencePrice = (positionId, ym) => byKey.get(`${positionId}:${ym.year}-${ym.month}`) ?? null
  }

  return {
    resolveCost: yearCostResolver(costsByKey),
    sourceOf: (item) => sources.get(costKeyOf(item)) ?? null,
    referencePrices,
    referenceTable,
    ...(referencePrice ? { referencePrice } : {}),
  }
}
