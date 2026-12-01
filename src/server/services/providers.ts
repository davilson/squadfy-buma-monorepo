import 'server-only'
import { z } from 'zod'
import { positionAverageMonthlyCost } from '@/domain/cost/position-average'
import { providerYearCost, type ProviderYearCost } from '@/domain/cost/provider-cost'
import { fiscalYear, MONTH_INDEXES, type MonthIndex } from '@/domain/fiscal/fiscal-year'
import { grid, toMonthlyGrid, type MonthlyGrid } from '@/domain/fiscal/monthly-grid'
import { cents, type Cents } from '@/domain/money/cents'
import {
  AVERAGE_COST_STATUSES,
  COPYABLE_STATUSES,
  PROVIDER_STATUSES,
  type ProviderStatus,
} from '@/domain/registry/provider-status'
import { DomainError } from '@/domain/shared/errors'
import { asBusinessUnitId } from '@/domain/shared/ids'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan, can, visibleBuIds } from '@/server/authz/can'
import { withTransaction } from '@/server/db/transaction'
import { businessUnitsRepo } from '@/server/repositories/business-units'
import { costItemPricesRepo, costItemsRepo, type CostItem } from '@/server/repositories/cost-items'
import { positionsRepo, type Position } from '@/server/repositories/positions'
import { providerPlansRepo, type ProviderPlanPayload } from '@/server/repositories/provider-plans'
import { providersRepo, type Provider } from '@/server/repositories/providers'
import type { YearPlan } from '@/server/repositories/year-plans'
import { profileNames } from './authors'
import { withConflictDetails } from './conflict'
import {
  canSeeContract,
  serializeProvider,
  toProviderCostDTO,
  type ProviderCostDTO,
  type ProviderPlanDTO,
  type ProviderSummaryDTO,
} from './dto/provider'
import { toRevisionDTO, toRevisionMeta, type RevisionDTO } from './dto/revision'
import {
  fiscalYearSchema,
  monthlyCentsSchema,
  nameSchema,
  objectId,
  revisionSchema,
  versionSchema,
} from './schemas/registry'

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida')
  .nullable()
  .default(null)

const providerFields = z.object({
  name: nameSchema(160),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => (v === '' ? null : v))
    .pipe(z.email('E-mail inválido. Confira o endereço.').nullable())
    .nullable()
    .default(null),
  positionId: objectId,
  buId: objectId,
  status: z.enum(PROVIDER_STATUSES, 'Escolha o status'),
  startDate: dateSchema,
  endDate: dateSchema,
})
const datesInOrder = (v: { startDate: string | null; endDate: string | null }) =>
  !v.startDate || !v.endDate || v.endDate > v.startDate

export const CreateProviderInput = providerFields.refine(datesInOrder, {
  path: ['endDate'],
  message: 'A data de fim precisa ser depois do início.',
})
export type CreateProviderInput = z.input<typeof CreateProviderInput>
export const UpdateProviderInput = providerFields
  .extend({ id: objectId, version: versionSchema })
  .refine(datesInOrder, {
    path: ['endDate'],
    message: 'A data de fim precisa ser depois do início.',
  })
export type UpdateProviderInput = z.input<typeof UpdateProviderInput>

export const ProviderListInput = z.object({
  fiscalYear: fiscalYearSchema,
  status: z.enum(['current', 'all', 'offboarded']).default('current'),
})
export type ProviderListInput = z.input<typeof ProviderListInput>

export const ProviderRef = z.object({ id: objectId, fiscalYear: fiscalYearSchema })
export type ProviderRef = z.input<typeof ProviderRef>

export const SaveProviderPlanInput = z.object({
  providerId: objectId,
  fiscalYear: fiscalYearSchema,
  expectedRevision: revisionSchema,
  contract: monthlyCentsSchema,
  items: z
    .array(z.array(objectId).max(100))
    .length(12, 'A grade precisa de 12 meses')
    .refine((months) => months.every((m) => new Set(m).size === m.length), 'Item repetido no mês'),
})
export type SaveProviderPlanInput = z.input<typeof SaveProviderPlanInput>

const toDate = (s: string | null) => (s ? new Date(`${s}T00:00:00.000Z`) : null)
const LEVEL_LABEL = { junior: 'Júnior', mid: 'Pleno', senior: 'Sênior' } as const

/** Snapshot auditável do cadastro (sem contrato). */
const snapshot = (p: Provider) => ({
  name: p.name,
  email: p.email,
  positionId: p.positionId,
  buId: p.buId,
  status: p.status,
  startDate: p.startDate?.toISOString().slice(0, 10) ?? null,
  endDate: p.endDate?.toISOString().slice(0, 10) ?? null,
})

/** Snapshot do plano: `contract` é redigido pela auditoria (regex de redaction) — regra 18. */
const planSnapshot = (plan: YearPlan<ProviderPlanPayload> | null) =>
  plan
    ? {
        fiscalYear: plan.fiscalYear,
        revision: plan.revision,
        contract: [...plan.payload.contract],
        items: plan.payload.items.map((m) => [...m]),
      }
    : null

/** Preços por pessoa do ano: itemId → 12 meses. */
async function priceTable(year: number): Promise<Map<string, MonthlyGrid<Cents>>> {
  const plans = await costItemPricesRepo.currentMany(year, null)
  return new Map(plans.map((p) => [p.entityId, p.payload]))
}

const lookup = (prices: Map<string, MonthlyGrid<Cents>>) => (itemId: string, m: MonthIndex) =>
  prices.get(itemId)?.[m] ?? null

function costOf(
  plan: ProviderPlanPayload | undefined,
  prices: Map<string, MonthlyGrid<Cents>>,
): ProviderYearCost | null {
  if (!plan) return null
  try {
    return providerYearCost({ contract: plan.contract, items: plan.items }, lookup(prices))
  } catch (error) {
    // Preço removido depois do vínculo não deve derrubar a listagem: custo fica indisponível.
    if (error instanceof DomainError && error.code === 'item_not_priced') return null
    throw error
  }
}

/** Meses desabilitados por desligamento: após o mês da data de fim (no ano), ou o ano todo. */
function disabledMonths(p: Provider, year: number): boolean[] {
  if (!p.endDate) return MONTH_INDEXES.map(() => false)
  const endYear = p.endDate.getUTCFullYear()
  if (endYear < year) return MONTH_INDEXES.map(() => true)
  if (endYear > year) return MONTH_INDEXES.map(() => false)
  const endMonth = p.endDate.getUTCMonth()
  return MONTH_INDEXES.map((m) => m > endMonth)
}

/** Prestador visível ao actor ou `not_found` (não revela que existe em outra BU — regra 17). */
async function loadVisible(actor: Actor, id: string): Promise<Provider> {
  assertCan(actor, 'registry.view')
  const p = await providersRepo.findById(id)
  if (!p || !can(actor, 'registry.view', { buId: p.buId }))
    throw new DomainError('not_found', 'provider not found')
  return p
}

async function assertPositionActive(positionId: string): Promise<Position> {
  const pos = await positionsRepo.findById(positionId)
  if (!pos || pos.archivedAt) throw new DomainError('validation_error', 'position not available')
  return pos
}

async function assertBuActive(buId: string) {
  const bu = await businessUnitsRepo.findById(buId)
  if (!bu || bu.archivedAt) throw new DomainError('unknown_business_unit', 'unknown BU')
}

export interface ProviderListDTO {
  providers: ProviderSummaryDTO[]
  /** Soma do custo mensal diluído; só quando o actor vê o custo de TODOS os listados (B3). */
  totalMonthly: number | null
  /** Prestadores no escopo, sem filtro de status (vazio real × filtro vazio). */
  totalCount: number
  showBu: boolean
  canEdit: boolean
  canSeeCosts: boolean
}

export interface CatalogItemDTO {
  id: string
  name: string
  type: CostItem['type']
  archivedAt: string | null
  /** Preço por pessoa em cada mês do ano; null = sem preço. */
  monthly: (number | null)[]
}

export interface ProviderDetailDTO {
  provider: ProviderSummaryDTO
  fiscalYear: number
  plan: ProviderPlanDTO | null
  /** Custo do ano (só com permissão de salário). */
  cost?: ProviderCostDTO
  catalog: CatalogItemDTO[]
  disabledMonths: boolean[]
  years: number[]
  canEdit: boolean
  canSeeContract: boolean
  canCopy: boolean
}

export const providersService = {
  async list(actor: Actor, raw: ProviderListInput): Promise<ProviderListDTO> {
    assertCan(actor, 'registry.view')
    const input = ProviderListInput.parse(raw)
    const statuses: readonly ProviderStatus[] | undefined =
      input.status === 'current'
        ? ['active', 'hiring']
        : input.status === 'offboarded'
          ? ['offboarded']
          : undefined
    const buIds = visibleBuIds(actor, 'registry.view')
    const [providers, all, positions, bus, prices] = await Promise.all([
      providersRepo.list({ buIds, statuses }),
      providersRepo.list({ buIds }),
      positionsRepo.list({ includeArchived: true }),
      businessUnitsRepo.listAll(),
      priceTable(input.fiscalYear),
    ])
    const plans = new Map(
      (
        await providerPlansRepo.currentMany(
          input.fiscalYear,
          providers.map((p) => p.id),
        )
      ).map((p) => [p.entityId, p.payload]),
    )
    const posById = new Map(positions.map((p) => [p.id as string, p]))
    const buName = new Map(bus.map((b) => [b.id as string, b.name]))
    const dtos = providers.map((p) => {
      const plan = plans.get(p.id)
      const pos = posById.get(p.positionId)
      return serializeProvider(actor, p, {
        positionName: pos?.name ?? 'Cargo removido',
        level: pos?.level ?? null,
        buName: buName.get(p.buId) ?? 'BU arquivada',
        hasPlan: !!plan,
        cost: canSeeContract(actor, p.buId) ? costOf(plan, prices) : null,
      })
    })
    const allVisible = providers.every((p) => canSeeContract(actor, p.buId))
    return {
      providers: dtos,
      totalMonthly:
        allVisible && dtos.length > 0
          ? dtos.reduce((acc, d) => acc + (d.cost?.monthly ?? 0), 0)
          : null,
      totalCount: all.length,
      showBu: visibleBuIds(actor, 'registry.view') === null,
      canEdit: can(actor, 'registry.edit'),
      canSeeCosts: can(actor, 'person.salary.view'),
    }
  },

  /** Visível ao actor? (layout da rota de detalhe responde 404 antes do streaming). */
  async isVisible(actor: Actor, id: string): Promise<boolean> {
    if (!/^[a-f0-9]{24}$/.test(id) || !can(actor, 'registry.view')) return false
    const p = await providersRepo.findById(id)
    return !!p && can(actor, 'registry.view', { buId: p.buId })
  },

  async get(actor: Actor, raw: ProviderRef): Promise<ProviderDetailDTO> {
    const ref = ProviderRef.parse(raw)
    const p = await loadVisible(actor, ref.id)
    const seeContract = canSeeContract(actor, p.buId)
    const [plan, positions, bu, items, prices, years, names] = await Promise.all([
      providerPlansRepo.current(p.id, ref.fiscalYear),
      positionsRepo.list({ includeArchived: true }),
      businessUnitsRepo.findById(p.buId),
      costItemsRepo.list(),
      priceTable(ref.fiscalYear),
      providerPlansRepo.years(p.id),
      profileNames(),
    ])
    const pos = positions.find((x) => x.id === p.positionId)
    const cost = seeContract ? costOf(plan?.payload, prices) : null
    const linked = new Set(plan?.payload.items.flat() ?? [])
    const summary = serializeProvider(actor, p, {
      positionName: pos?.name ?? 'Cargo removido',
      level: pos?.level ?? null,
      buName: bu?.name ?? 'BU arquivada',
      hasPlan: !!plan,
      cost,
    })
    const detail: ProviderDetailDTO = {
      provider: summary,
      fiscalYear: ref.fiscalYear,
      plan: plan
        ? {
            meta: toRevisionMeta(plan, names),
            items: plan.payload.items.map((m) => [...m]),
            ...(seeContract ? { contract: [...plan.payload.contract] } : {}),
          }
        : null,
      catalog: items
        .filter((i) => prices.has(i.id) || linked.has(i.id))
        .map((i) => ({
          id: i.id,
          name: i.name,
          type: i.type,
          archivedAt: i.archivedAt?.toISOString() ?? null,
          monthly: MONTH_INDEXES.map((m) => prices.get(i.id)?.[m] ?? null),
        })),
      disabledMonths: disabledMonths(p, ref.fiscalYear),
      years,
      canEdit: can(actor, 'registry.edit', { buId: p.buId }) && seeContract,
      canSeeContract: seeContract,
      canCopy:
        can(actor, 'registry.edit', { buId: p.buId }) &&
        seeContract &&
        COPYABLE_STATUSES.includes(p.status),
    }
    if (cost) detail.cost = toProviderCostDTO(cost)
    return detail
  },

  async create(actor: Actor, raw: CreateProviderInput): Promise<string> {
    const input = CreateProviderInput.parse(raw)
    assertCan(actor, 'registry.edit', { buId: input.buId })
    await Promise.all([assertPositionActive(input.positionId), assertBuActive(input.buId)])
    return withTransaction(async (session) => {
      const p = await providersRepo.insert(
        { ...input, startDate: toDate(input.startDate), endDate: toDate(input.endDate) },
        { session },
      )
      await record(
        actor,
        {
          action: 'provider.create',
          entity: 'provider',
          entityId: p.id,
          buIds: [p.buId],
          before: null,
          after: snapshot(p),
        },
        { session },
      )
      return p.id
    })
  },

  async update(actor: Actor, raw: UpdateProviderInput): Promise<void> {
    const input = UpdateProviderInput.parse(raw)
    const current = await loadVisible(actor, input.id)
    assertCan(actor, 'registry.edit', { buId: current.buId })
    assertCan(actor, 'registry.edit', { buId: input.buId })
    if (current.version !== input.version) throw new DomainError('conflict', 'stale version')
    if (input.positionId !== current.positionId) await assertPositionActive(input.positionId)
    if (input.buId !== current.buId) await assertBuActive(input.buId)
    await withTransaction(async (session) => {
      const updated = await providersRepo.update(
        current.id,
        current.version,
        {
          name: input.name,
          email: input.email,
          positionId: input.positionId,
          buId: input.buId,
          status: input.status,
          startDate: toDate(input.startDate),
          endDate: toDate(input.endDate),
        },
        { session },
      )
      await record(
        actor,
        {
          action: 'provider.update',
          entity: 'provider',
          entityId: updated.id,
          buIds: [current.buId, updated.buId],
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },

  /**
   * Salva o plano anual (contrato + itens por mês) como nova revisão. Exige editar a BU E ver
   * salário nela. Valida: meses após o desligamento vazios; itens com preço no mês; item arquivado
   * só onde já estava vinculado.
   */
  async savePlan(
    actor: Actor,
    raw: SaveProviderPlanInput,
  ): Promise<{ revision: number; cost: ProviderCostDTO }> {
    const input = SaveProviderPlanInput.parse(raw)
    const p = await loadVisible(actor, input.providerId)
    assertCan(actor, 'registry.edit', { buId: p.buId })
    assertCan(actor, 'person.salary.view', { buId: p.buId })
    const disabled = disabledMonths(p, input.fiscalYear)
    disabled.forEach((off, m) => {
      if (off && ((input.contract[m] ?? 0) !== 0 || (input.items[m]?.length ?? 0) > 0)) {
        throw new DomainError('validation_error', 'month after offboarding must be empty', {
          month: m,
        })
      }
    })
    const [prices, items, previous] = await Promise.all([
      priceTable(input.fiscalYear),
      costItemsRepo.list(),
      providerPlansRepo.current(p.id, input.fiscalYear),
    ])
    const archived = new Map(
      items.filter((i) => i.archivedAt).map((i) => [i.id as string, i.archivedAt as Date]),
    )
    input.items.forEach((month, m) => {
      for (const itemId of month) {
        const archivedAt = archived.get(itemId)
        const wasLinked = previous?.payload.items[m]?.includes(itemId) ?? false
        if (archivedAt && !wasLinked)
          throw new DomainError('validation_error', 'archived item cannot be newly linked', {
            month: m,
          })
      }
    })
    const payload: ProviderPlanPayload = {
      buId: asBusinessUnitId(p.buId),
      contract: toMonthlyGrid(input.contract.map(cents)),
      items: toMonthlyGrid(input.items.map((m) => [...m])),
    }
    const cost = providerYearCost(
      { contract: payload.contract, items: payload.items },
      lookup(prices),
    )
    const { after } = await withConflictDetails(
      () =>
        withTransaction(async (session) => {
          const result = await providerPlansRepo.save(
            p.id,
            input.fiscalYear,
            input.expectedRevision,
            payload,
            {
              createdBy: actor.profileId,
              origin: actor.origin,
            },
            { session },
          )
          await record(
            actor,
            {
              action: 'provider_plan.save',
              entity: 'provider_plan',
              entityId: `${p.id}:${input.fiscalYear}`,
              buIds: [p.buId],
              before: planSnapshot(result.before),
              after: planSnapshot(result.after),
            },
            { session },
          )
          return result
        }),
      () => providerPlansRepo.current(p.id, input.fiscalYear),
    )
    return { revision: after.revision, cost: toProviderCostDTO(cost) }
  },

  /**
   * Cria o plano de N+1 a partir de N, mês a mês (D1). Desligado não copia (regra 12). Itens sem
   * preço no ano novo não são copiados naquele mês (devolve quantos ficaram de fora).
   */
  async copyYear(actor: Actor, raw: ProviderRef): Promise<{ droppedItemMonths: number }> {
    const ref = ProviderRef.parse(raw)
    const p = await loadVisible(actor, ref.id)
    assertCan(actor, 'registry.edit', { buId: p.buId })
    assertCan(actor, 'person.salary.view', { buId: p.buId })
    if (!COPYABLE_STATUSES.includes(p.status))
      throw new DomainError('invalid_transition', 'offboarded provider is not copied')
    const target = fiscalYear(ref.fiscalYear + 1)
    const prices = await priceTable(target)
    return withTransaction(async (session) => {
      const source = await providerPlansRepo.current(p.id, ref.fiscalYear, { session })
      if (!source) throw new DomainError('not_found', 'source year has no plan')
      let dropped = 0
      const items = grid((m) =>
        source.payload.items[m].filter((id) => {
          const ok = (prices.get(id)?.[m] ?? null) !== null
          if (!ok) dropped += 1
          return ok
        }),
      )
      const created = await providerPlansRepo.createYear(
        p.id,
        target,
        { buId: asBusinessUnitId(p.buId), contract: source.payload.contract, items },
        { createdBy: actor.profileId, origin: actor.origin, reason: `Cópia de ${ref.fiscalYear}` },
        { session },
      )
      await record(
        actor,
        {
          action: 'provider_plan.copy_year',
          entity: 'provider_plan',
          entityId: `${p.id}:${target}`,
          buIds: [p.buId],
          before: null,
          after: {
            ...planSnapshot(created),
            copiedFrom: ref.fiscalYear,
            droppedItemMonths: dropped,
          },
        },
        { session },
      )
      return { droppedItemMonths: dropped }
    })
  },

  /** Histórico do plano: contém contrato → só com permissão de salário (B3). */
  async history(
    actor: Actor,
    raw: ProviderRef,
  ): Promise<RevisionDTO<{ contract: number[]; items: string[][] }>[]> {
    const ref = ProviderRef.parse(raw)
    const p = await loadVisible(actor, ref.id)
    assertCan(actor, 'person.salary.view', { buId: p.buId })
    const [plans, names] = await Promise.all([
      providerPlansRepo.history(p.id, ref.fiscalYear),
      profileNames(),
    ])
    return plans.map((plan) =>
      toRevisionDTO(plan, names, (x) => ({
        contract: [...x.contract],
        items: x.items.map((m) => [...m]),
      })),
    )
  },

  /**
   * Custo médio mensal por cargo (margem implícita da tabela de referência). Considera só
   * prestadores ATIVOS das BUs em que o actor vê salário (regra 11). `null` = sem permissão.
   */
  async averageCostsByPosition(
    actor: Actor,
    raw: { fiscalYear: number },
  ): Promise<Record<string, number | null> | null> {
    const year = fiscalYearSchema.parse(raw.fiscalYear)
    if (!can(actor, 'person.salary.view')) return null
    const buIds = visibleBuIds(actor, 'person.salary.view')
    const [providers, prices, positions] = await Promise.all([
      providersRepo.list({ buIds, statuses: AVERAGE_COST_STATUSES }),
      priceTable(year),
      positionsRepo.list({ includeArchived: true }),
    ])
    const plans = new Map(
      (
        await providerPlansRepo.currentMany(
          year,
          providers.map((p) => p.id),
        )
      ).map((p) => [p.entityId, p.payload]),
    )
    const annualByPosition = new Map<string, Cents[]>()
    for (const p of providers) {
      const cost = costOf(plans.get(p.id), prices)
      if (!cost) continue
      annualByPosition.set(p.positionId, [
        ...(annualByPosition.get(p.positionId) ?? []),
        cost.annual,
      ])
    }
    return Object.fromEntries(
      positions.map((pos) => [
        pos.id,
        positionAverageMonthlyCost(annualByPosition.get(pos.id) ?? []),
      ]),
    )
  },

  /** Opções de cargo e BU para o formulário (só ativos; BUs no escopo de edição). */
  async formOptions(actor: Actor): Promise<{
    positions: { id: string; name: string }[]
    businessUnits: { id: string; name: string }[]
  }> {
    assertCan(actor, 'registry.edit')
    const [positions, bus] = await Promise.all([
      positionsRepo.list(),
      businessUnitsRepo.listActive(),
    ])
    return {
      positions: positions.map((p) => ({ id: p.id, name: `${p.name} · ${LEVEL_LABEL[p.level]}` })),
      businessUnits: bus
        .filter((b) => can(actor, 'registry.edit', { buId: b.id }))
        .map((b) => ({ id: b.id, name: b.name })),
    }
  },
}
