import 'server-only'
import { toMonthlyGrid, type MonthlyGrid } from '@/domain/fiscal/monthly-grid'
import { cents, type Cents } from '@/domain/money/cents'
import type { CostItemType } from '@/domain/registry/cost-items'
import { DomainError } from '@/domain/shared/errors'
import { asCostItemId, type CostItemId } from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import { costItemModel, type CostItemDoc } from '@/server/db/models/cost-item'
import {
  costItemPricePlanModel,
  type CostItemPricePlanDoc,
} from '@/server/db/models/cost-item-price-plan'
import type { DbSession } from '@/server/db/transaction'
import { toObjectId } from './errors'
import { createYearPlanRepo } from './year-plans'

export interface CostItem {
  id: CostItemId
  name: string
  type: CostItemType
  vendor: string | null
  notes: string | null
  archivedAt: Date | null
  version: number
}

type Opts = { session?: DbSession }

const toDomain = (d: CostItemDoc): CostItem => ({
  id: asCostItemId(d._id.toHexString()),
  name: d.name,
  type: d.type,
  vendor: d.vendor ?? null,
  notes: d.notes ?? null,
  archivedAt: d.archivedAt ?? null,
  version: d.version,
})

async function model() {
  return costItemModel(await getConnection())
}

const TYPE_ORDER: Record<CostItemType, number> = { tool: 0, benefit: 1 }

export const costItemsRepo = {
  /** Ferramentas, depois benefícios, alfabético; arquivados no fim. */
  async list(opts: Opts = {}): Promise<CostItem[]> {
    const M = await model()
    const all = (
      await M.find({})
        .session(opts.session ?? null)
        .lean<CostItemDoc[]>()
    ).map(toDomain)
    const sort = (l: CostItem[]) =>
      l.sort(
        (a, b) => TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || a.name.localeCompare(b.name, 'pt-BR'),
      )
    return [...sort(all.filter((i) => !i.archivedAt)), ...sort(all.filter((i) => i.archivedAt))]
  },

  async findById(id: string, opts: Opts = {}): Promise<CostItem | null> {
    const M = await model()
    const doc = await M.findById(toObjectId(id))
      .session(opts.session ?? null)
      .lean<CostItemDoc>()
    return doc ? toDomain(doc) : null
  },

  async insert(
    input: { name: string; type: CostItemType; vendor: string | null; notes: string | null },
    opts: Opts = {},
  ): Promise<CostItem> {
    const M = await model()
    const [doc] = await M.create([input], { session: opts.session })
    if (!doc) throw new Error('insert returned no document')
    return toDomain(doc.toObject() as CostItemDoc)
  },

  async update(
    id: string,
    expectedVersion: number,
    changes: {
      name?: string
      type?: CostItemType
      vendor?: string | null
      notes?: string | null
      archivedAt?: Date
    },
    opts: Opts = {},
  ): Promise<CostItem> {
    const M = await model()
    const doc = await M.findOneAndUpdate(
      { _id: toObjectId(id), version: expectedVersion },
      { $set: changes, $inc: { version: 1 } },
      { returnDocument: 'after', session: opts.session, runValidators: true },
    ).lean<CostItemDoc>()
    if (!doc) {
      const exists = await M.exists({ _id: toObjectId(id) }).session(opts.session ?? null)
      throw new DomainError(exists ? 'conflict' : 'not_found', 'cost item update did not match')
    }
    return toDomain(doc)
  },
}

/** Preço por pessoa do item no ano fiscal (12 meses). */
export const costItemPricesRepo = createYearPlanRepo<CostItemPricePlanDoc, MonthlyGrid<Cents>>({
  model: async () => costItemPricePlanModel(await getConnection()),
  entityField: 'costItemId',
  toPayload: (d) => toMonthlyGrid(d.monthly.map(cents)),
  fromPayload: (monthly) => ({ monthly: [...monthly] }),
})
