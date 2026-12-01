import 'server-only'
import { z } from 'zod'
import { fiscalYear } from '@/domain/fiscal/fiscal-year'
import { copyGrid, toMonthlyGrid } from '@/domain/fiscal/monthly-grid'
import { bp } from '@/domain/money/bp'
import { cents } from '@/domain/money/cents'
import { COST_ITEM_TYPES } from '@/domain/registry/cost-items'
import { DomainError } from '@/domain/shared/errors'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan, can } from '@/server/authz/can'
import { withTransaction, type DbSession } from '@/server/db/transaction'
import { costItemPricesRepo, costItemsRepo, type CostItem } from '@/server/repositories/cost-items'
import { profileNames } from './authors'
import { withConflictDetails } from './conflict'
import type { CostItemRowDTO, CostItemsViewDTO } from './dto/cost-item'
import { toRevisionDTO, toRevisionMeta, type RevisionDTO } from './dto/revision'
import {
  bpSchema,
  fiscalYearSchema,
  monthlyCentsSchema,
  nameSchema,
  objectId,
  optionalText,
  revisionSchema,
  versionSchema,
} from './schemas/registry'

const type = z.enum(COST_ITEM_TYPES, 'Escolha o tipo')
export const CreateCostItemInput = z.object({
  name: nameSchema(120),
  type,
  vendor: optionalText(120),
  notes: optionalText(500),
})
export type CreateCostItemInput = z.input<typeof CreateCostItemInput>
export const UpdateCostItemInput = CreateCostItemInput.extend({
  id: objectId,
  version: versionSchema,
})
export type UpdateCostItemInput = z.input<typeof UpdateCostItemInput>
export const ArchiveCostItemInput = z.object({ id: objectId, version: versionSchema })
export type ArchiveCostItemInput = z.input<typeof ArchiveCostItemInput>
export const CostItemsYearRef = z.object({ fiscalYear: fiscalYearSchema })
export type CostItemsYearRef = z.input<typeof CostItemsYearRef>
export const SaveCostItemPricesInput = z.object({
  fiscalYear: fiscalYearSchema,
  rows: z
    .array(
      z.object({
        costItemId: objectId,
        expectedRevision: revisionSchema,
        monthly: monthlyCentsSchema,
      }),
    )
    .min(1)
    .max(500)
    .refine((r) => new Set(r.map((x) => x.costItemId)).size === r.length, 'Item repetido'),
})
export type SaveCostItemPricesInput = z.input<typeof SaveCostItemPricesInput>
export const CopyCostItemsYearInput = z.object({
  fiscalYear: fiscalYearSchema,
  adjustBp: bpSchema.min(-5000).max(10_000).nullable().default(null),
})
export type CopyCostItemsYearInput = z.input<typeof CopyCostItemsYearInput>
export const CostItemHistoryRef = z.object({ costItemId: objectId, fiscalYear: fiscalYearSchema })
export type CostItemHistoryRef = z.input<typeof CostItemHistoryRef>

const snapshot = (i: CostItem) => ({
  name: i.name,
  type: i.type,
  vendor: i.vendor,
  archived: i.archivedAt !== null,
})

async function loadForUpdate(id: string, version: number, session: DbSession): Promise<CostItem> {
  const current = await costItemsRepo.findById(id, { session })
  if (!current) throw new DomainError('not_found', 'cost item not found')
  if (current.version !== version) throw new DomainError('conflict', 'stale version')
  return current
}

/** Itens de custo (ferramentas e benefícios): catálogo global com preço POR PESSOA por mês. */
export const costItemsService = {
  async view(actor: Actor, raw: CostItemsYearRef): Promise<CostItemsViewDTO> {
    assertCan(actor, 'registry.view')
    const { fiscalYear: year } = CostItemsYearRef.parse(raw)
    const [items, plans, names] = await Promise.all([
      costItemsRepo.list(),
      costItemPricesRepo.currentMany(year, null),
      profileNames(),
    ])
    const byItem = new Map(plans.map((p) => [p.entityId, p]))
    const years = new Set<number>()
    for (const y of await Promise.all(items.map((i) => costItemPricesRepo.years(i.id))))
      y.forEach((v) => years.add(v))
    const rows: CostItemRowDTO[] = items
      .filter((i) => !i.archivedAt || byItem.has(i.id))
      .map((i) => {
        const plan = byItem.get(i.id)
        return {
          id: i.id,
          name: i.name,
          type: i.type,
          vendor: i.vendor,
          notes: i.notes,
          archived: i.archivedAt !== null,
          version: i.version,
          monthly: plan ? [...plan.payload] : null,
          meta: plan ? toRevisionMeta(plan, names) : null,
        }
      })
    return {
      fiscalYear: year,
      items: rows,
      years: [...years].sort((a, b) => a - b),
      canEdit: can(actor, 'registry.edit'),
    }
  },

  async create(actor: Actor, raw: CreateCostItemInput): Promise<string> {
    assertCan(actor, 'registry.edit')
    const input = CreateCostItemInput.parse(raw)
    return withTransaction(async (session) => {
      const item = await costItemsRepo.insert(input, { session })
      await record(
        actor,
        {
          action: 'cost_item.create',
          entity: 'cost_item',
          entityId: item.id,
          before: null,
          after: snapshot(item),
        },
        { session },
      )
      return item.id
    })
  },

  async update(actor: Actor, raw: UpdateCostItemInput): Promise<void> {
    assertCan(actor, 'registry.edit')
    const input = UpdateCostItemInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await loadForUpdate(input.id, input.version, session)
      const updated = await costItemsRepo.update(
        current.id,
        current.version,
        { name: input.name, type: input.type, vendor: input.vendor, notes: input.notes },
        { session },
      )
      await record(
        actor,
        {
          action: 'cost_item.update',
          entity: 'cost_item',
          entityId: updated.id,
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },

  /** Arquivar não bloqueia: vínculos e custos já registrados continuam; meses futuros não aceitam o item. */
  async archive(actor: Actor, raw: ArchiveCostItemInput): Promise<void> {
    assertCan(actor, 'registry.edit')
    const input = ArchiveCostItemInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await loadForUpdate(input.id, input.version, session)
      if (current.archivedAt) return
      const updated = await costItemsRepo.update(
        current.id,
        current.version,
        { archivedAt: new Date() },
        { session },
      )
      await record(
        actor,
        {
          action: 'cost_item.archive',
          entity: 'cost_item',
          entityId: updated.id,
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },

  /** Salva os preços alterados (uma revisão por item) numa transação. Conflito em qualquer item → nada grava. */
  async savePrices(actor: Actor, raw: SaveCostItemPricesInput): Promise<{ saved: number }> {
    assertCan(actor, 'registry.edit')
    const input = SaveCostItemPricesInput.parse(raw)
    for (const row of input.rows) {
      const item = await costItemsRepo.findById(row.costItemId)
      if (!item) throw new DomainError('not_found', 'cost item not found')
    }
    const firstConflict = { id: input.rows[0]?.costItemId ?? '' }
    await withConflictDetails(
      () =>
        withTransaction(async (session) => {
          for (const row of input.rows) {
            firstConflict.id = row.costItemId
            const { before, after } = await costItemPricesRepo.save(
              row.costItemId,
              input.fiscalYear,
              row.expectedRevision,
              toMonthlyGrid(row.monthly.map(cents)),
              { createdBy: actor.profileId, origin: actor.origin },
              { session },
            )
            await record(
              actor,
              {
                action: 'cost_item_price.save',
                entity: 'cost_item_price',
                entityId: `${row.costItemId}:${input.fiscalYear}`,
                before: before ? { revision: before.revision, monthly: [...before.payload] } : null,
                after: { revision: after.revision, monthly: [...after.payload] },
              },
              { session },
            )
          }
        }),
      () => costItemPricesRepo.current(firstConflict.id, input.fiscalYear),
    )
    return { saved: input.rows.length }
  },

  /** Preços de N+1 a partir de N para os itens ativos (reajuste opcional por célula). */
  async copyYear(actor: Actor, raw: CopyCostItemsYearInput): Promise<{ created: number }> {
    assertCan(actor, 'registry.edit')
    const input = CopyCostItemsYearInput.parse(raw)
    const target = fiscalYear(input.fiscalYear + 1)
    const active = (await costItemsRepo.list()).filter((i) => !i.archivedAt)
    const adjust = input.adjustBp === null ? undefined : bp(input.adjustBp)
    return withTransaction(async (session) => {
      const sources = await costItemPricesRepo.currentMany(
        input.fiscalYear,
        active.map((i) => i.id),
        { session },
      )
      const existing = new Set(
        (
          await costItemPricesRepo.currentMany(
            target,
            active.map((i) => i.id),
            { session },
          )
        ).map((p) => p.entityId),
      )
      const toCreate = sources.filter((s) => !existing.has(s.entityId))
      if (sources.length === 0) throw new DomainError('not_found', 'source year has no prices')
      if (toCreate.length === 0)
        throw new DomainError('year_exists', 'all items already priced in target year')
      for (const s of toCreate) {
        await costItemPricesRepo.createYear(
          s.entityId,
          target,
          copyGrid(s.payload, adjust),
          {
            createdBy: actor.profileId,
            origin: actor.origin,
            reason: `Cópia de ${input.fiscalYear}`,
          },
          { session },
        )
      }
      await record(
        actor,
        {
          action: 'cost_item_price.copy_year',
          entity: 'cost_item_price',
          entityId: String(target),
          before: null,
          after: {
            fiscalYear: target,
            copiedFrom: input.fiscalYear,
            adjustBp: input.adjustBp,
            items: toCreate.length,
          },
        },
        { session },
      )
      return { created: toCreate.length }
    })
  },

  async history(
    actor: Actor,
    raw: CostItemHistoryRef,
  ): Promise<RevisionDTO<{ monthly: number[] }>[]> {
    assertCan(actor, 'registry.view')
    const input = CostItemHistoryRef.parse(raw)
    const [plans, names] = await Promise.all([
      costItemPricesRepo.history(input.costItemId, input.fiscalYear),
      profileNames(),
    ])
    return plans.map((p) => toRevisionDTO(p, names, (m) => ({ monthly: [...m] })))
  },
}
