import 'server-only'
import { z } from 'zod'
import { assertCanArchive } from '@/domain/registry/archive-rules'
import { POSITION_LEVELS } from '@/domain/registry/positions'
import { DomainError } from '@/domain/shared/errors'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan, can } from '@/server/authz/can'
import { withTransaction, type DbSession } from '@/server/db/transaction'
import { positionsRepo, type Position } from '@/server/repositories/positions'
import { providersRepo } from '@/server/repositories/providers'
import { toPositionDTO, type PositionDTO } from './dto/position'
import { nameSchema, objectId, versionSchema } from './schemas/registry'

const level = z.enum(POSITION_LEVELS, 'Escolha o nível')

export const CreatePositionInput = z.object({ name: nameSchema(120), level })
export type CreatePositionInput = z.input<typeof CreatePositionInput>
export const UpdatePositionInput = z.object({
  id: objectId,
  version: versionSchema,
  name: nameSchema(120),
  level,
})
export type UpdatePositionInput = z.input<typeof UpdatePositionInput>
export const ArchivePositionInput = z.object({ id: objectId, version: versionSchema })
export type ArchivePositionInput = z.input<typeof ArchivePositionInput>

const snapshot = (p: Position) => ({
  name: p.name,
  level: p.level,
  archived: p.archivedAt !== null,
})

async function loadForUpdate(id: string, version: number, session: DbSession): Promise<Position> {
  const current = await positionsRepo.findById(id, { session })
  if (!current) throw new DomainError('not_found', 'position not found')
  if (current.version !== version) throw new DomainError('conflict', 'stale version')
  return current
}

/** Cargos: catálogo global. Diretor da BU edita (registry.edit own_bu vale para recurso global). */
export const positionsService = {
  async list(actor: Actor): Promise<{ positions: PositionDTO[]; canEdit: boolean }> {
    assertCan(actor, 'registry.view')
    const [positions, active] = await Promise.all([
      positionsRepo.list({ includeArchived: true }),
      providersRepo.countActiveByPosition(),
    ])
    return {
      positions: positions.map((p) => toPositionDTO(p, active)),
      canEdit: can(actor, 'registry.edit'),
    }
  },

  async create(actor: Actor, raw: CreatePositionInput): Promise<PositionDTO> {
    assertCan(actor, 'registry.edit')
    const input = CreatePositionInput.parse(raw)
    const created = await withTransaction(async (session) => {
      const p = await positionsRepo.insert(input, { session })
      await record(
        actor,
        {
          action: 'position.create',
          entity: 'position',
          entityId: p.id,
          before: null,
          after: snapshot(p),
        },
        { session },
      )
      return p
    })
    return toPositionDTO(created, new Map())
  },

  async update(actor: Actor, raw: UpdatePositionInput): Promise<void> {
    assertCan(actor, 'registry.edit')
    const input = UpdatePositionInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await loadForUpdate(input.id, input.version, session)
      const updated = await positionsRepo.update(
        current.id,
        current.version,
        { name: input.name, level: input.level },
        current,
        { session },
      )
      await record(
        actor,
        {
          action: 'position.update',
          entity: 'position',
          entityId: updated.id,
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },

  /** Bloqueado com prestador ativo ou em contratação no cargo (regra 20). */
  async archive(actor: Actor, raw: ArchivePositionInput): Promise<void> {
    assertCan(actor, 'registry.edit')
    const input = ArchivePositionInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await loadForUpdate(input.id, input.version, session)
      if (current.archivedAt) return
      assertCanArchive(
        'position',
        await providersRepo.countBlocking({ positionId: current.id }, { session }),
      )
      const updated = await positionsRepo.update(
        current.id,
        current.version,
        { archivedAt: new Date() },
        current,
        { session },
      )
      await record(
        actor,
        {
          action: 'position.archive',
          entity: 'position',
          entityId: updated.id,
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },
}
