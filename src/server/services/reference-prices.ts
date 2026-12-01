import 'server-only'
import { z } from 'zod'
import { fiscalYear } from '@/domain/fiscal/fiscal-year'
import { copyGrid, toMonthlyGrid } from '@/domain/fiscal/monthly-grid'
import { bp } from '@/domain/money/bp'
import { cents } from '@/domain/money/cents'
import { LOW_MARGIN_BP } from '@/domain/reference/reference-price'
import { DomainError } from '@/domain/shared/errors'
import { asPositionId } from '@/domain/shared/ids'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan, can } from '@/server/authz/can'
import { withTransaction } from '@/server/db/transaction'
import { positionsRepo, type Position } from '@/server/repositories/positions'
import {
  REFERENCE_TABLE_ID,
  referencePricesRepo,
  type ReferenceTable,
} from '@/server/repositories/reference-prices'
import type { YearPlan } from '@/server/repositories/year-plans'
import { profileNames } from './authors'
import { withConflictDetails } from './conflict'
import type {
  ReferenceRevisionPayloadDTO,
  ReferenceRowDTO,
  ReferenceTableDTO,
} from './dto/reference-price'
import { toRevisionDTO, toRevisionMeta, type RevisionDTO } from './dto/revision'
import {
  bpSchema,
  fiscalYearSchema,
  monthlyCentsSchema,
  objectId,
  revisionSchema,
} from './schemas/registry'

const LEVEL_LABEL = { junior: 'Júnior', mid: 'Pleno', senior: 'Sênior' } as const
const labelOf = (p: Position) => `${p.name} · ${LEVEL_LABEL[p.level]}`

export const ReferenceYearRef = z.object({ fiscalYear: fiscalYearSchema })
export type ReferenceYearRef = z.input<typeof ReferenceYearRef>

export const SaveReferenceTableInput = z.object({
  fiscalYear: fiscalYearSchema,
  expectedRevision: revisionSchema,
  lines: z
    .array(z.object({ positionId: objectId, monthly: monthlyCentsSchema }))
    .max(500)
    .refine(
      (l) => new Set(l.map((x) => x.positionId)).size === l.length,
      'Cargo repetido na tabela',
    ),
})
export type SaveReferenceTableInput = z.input<typeof SaveReferenceTableInput>

export const CopyReferenceYearInput = z.object({
  fiscalYear: fiscalYearSchema,
  adjustBp: bpSchema.min(-5000).max(10_000).nullable().default(null),
})
export type CopyReferenceYearInput = z.input<typeof CopyReferenceYearInput>

/** Snapshot auditável da tabela (preço de referência não é sensível). */
const snapshot = (plan: YearPlan<ReferenceTable> | null) =>
  plan
    ? {
        fiscalYear: plan.fiscalYear,
        revision: plan.revision,
        lines: plan.payload.lines.map((l) => ({
          positionId: l.positionId,
          monthly: [...l.monthly],
        })),
      }
    : null

function rowsFor(positions: Position[], table: ReferenceTable | null): ReferenceRowDTO[] {
  const byPosition = new Map(table?.lines.map((l) => [l.positionId as string, l.monthly]) ?? [])
  return positions
    .filter((p) => !p.archivedAt || byPosition.has(p.id))
    .map((p) => ({
      positionId: p.id,
      name: p.name,
      level: p.level,
      archived: p.archivedAt !== null,
      monthly: byPosition.has(p.id) ? [...(byPosition.get(p.id) ?? [])] : null,
    }))
}

/** Tabela de preço de referência (global, por ano fiscal). Edita: só Diretoria geral (pricing.edit). */
export const referencePricesService = {
  async view(actor: Actor, raw: ReferenceYearRef): Promise<ReferenceTableDTO> {
    assertCan(actor, 'registry.view')
    const { fiscalYear: year } = ReferenceYearRef.parse(raw)
    const [plan, positions, years, names] = await Promise.all([
      referencePricesRepo.current(REFERENCE_TABLE_ID, year),
      positionsRepo.list({ includeArchived: true }),
      referencePricesRepo.years(REFERENCE_TABLE_ID),
      profileNames(),
    ])
    return {
      fiscalYear: year,
      meta: plan ? toRevisionMeta(plan, names) : null,
      rows: rowsFor(positions, plan?.payload ?? null),
      years,
      hasPositions: positions.some((p) => !p.archivedAt),
      copiedFrom: plan?.payload.copiedFrom ? { ...plan.payload.copiedFrom } : null,
      canEdit: can(actor, 'pricing.edit'),
      lowMarginBp: LOW_MARGIN_BP,
    }
  },

  async save(actor: Actor, raw: SaveReferenceTableInput): Promise<{ revision: number }> {
    assertCan(actor, 'pricing.edit')
    const input = SaveReferenceTableInput.parse(raw)
    const known = new Set(
      (await positionsRepo.list({ includeArchived: true })).map((p) => p.id as string),
    )
    if (input.lines.some((l) => !known.has(l.positionId)))
      throw new DomainError('not_found', 'unknown position')
    const payload: ReferenceTable = {
      lines: input.lines.map((l) => ({
        positionId: asPositionId(l.positionId),
        monthly: toMonthlyGrid(l.monthly.map(cents)),
      })),
      copiedFrom: null,
    }
    const { after } = await withConflictDetails(
      () =>
        withTransaction(async (session) => {
          const result = await referencePricesRepo.save(
            REFERENCE_TABLE_ID,
            input.fiscalYear,
            input.expectedRevision,
            payload,
            { createdBy: actor.profileId, origin: actor.origin },
            { session },
          )
          await record(
            actor,
            {
              action: 'reference_price.save',
              entity: 'reference_price_table',
              entityId: String(input.fiscalYear),
              before: snapshot(result.before),
              after: snapshot(result.after),
            },
            { session },
          )
          return result
        }),
      () => referencePricesRepo.current(REFERENCE_TABLE_ID, input.fiscalYear),
    )
    return { revision: after.revision }
  },

  /** Cria a tabela de N+1 a partir de N, mês a mês, com reajuste opcional por célula (D7). */
  async copyYear(actor: Actor, raw: CopyReferenceYearInput): Promise<void> {
    assertCan(actor, 'pricing.edit')
    const input = CopyReferenceYearInput.parse(raw)
    const target = fiscalYear(input.fiscalYear + 1)
    const active = new Set((await positionsRepo.list()).map((p) => p.id as string))
    await withTransaction(async (session) => {
      const source = await referencePricesRepo.current(REFERENCE_TABLE_ID, input.fiscalYear, {
        session,
      })
      if (!source) throw new DomainError('not_found', 'source year has no reference table')
      const adjust = input.adjustBp === null ? undefined : bp(input.adjustBp)
      const created = await referencePricesRepo.createYear(
        REFERENCE_TABLE_ID,
        target,
        {
          lines: source.payload.lines
            .filter((l) => active.has(l.positionId))
            .map((l) => ({ ...l, monthly: copyGrid(l.monthly, adjust) })),
          copiedFrom: { year: input.fiscalYear, adjustBp: adjust ?? null },
        },
        {
          createdBy: actor.profileId,
          origin: actor.origin,
          reason: `Cópia de ${input.fiscalYear}`,
        },
        { session },
      )
      await record(
        actor,
        {
          action: 'reference_price.copy_year',
          entity: 'reference_price_table',
          entityId: String(target),
          before: null,
          after: { ...snapshot(created), copiedFrom: input.fiscalYear, adjustBp: input.adjustBp },
        },
        { session },
      )
    })
  },

  async history(
    actor: Actor,
    raw: ReferenceYearRef,
  ): Promise<RevisionDTO<ReferenceRevisionPayloadDTO>[]> {
    assertCan(actor, 'registry.view')
    const { fiscalYear: year } = ReferenceYearRef.parse(raw)
    const [plans, positions, names] = await Promise.all([
      referencePricesRepo.history(REFERENCE_TABLE_ID, year),
      positionsRepo.list({ includeArchived: true }),
      profileNames(),
    ])
    const label = new Map(positions.map((p) => [p.id as string, labelOf(p)]))
    return plans.map((plan) =>
      toRevisionDTO(plan, names, (t) => ({
        lines: t.lines.map((l) => ({
          positionId: l.positionId,
          label: label.get(l.positionId) ?? 'Cargo removido',
          monthly: [...l.monthly],
        })),
      })),
    )
  },
}
