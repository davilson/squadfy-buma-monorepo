import 'server-only'
import { z } from 'zod'
import { assertCanArchive } from '@/domain/registry/archive-rules'
import { DomainError } from '@/domain/shared/errors'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan, can, visibleBuIds } from '@/server/authz/can'
import { withTransaction, type DbSession } from '@/server/db/transaction'
import { businessUnitsRepo, type BusinessUnit } from '@/server/repositories/business-units'
import { providersRepo } from '@/server/repositories/providers'
import { userProfilesRepo } from '@/server/repositories/user-profiles'
import { profileNames } from './authors'
import { toBusinessUnitAdminDTO, type BusinessUnitAdminDTO } from './dto/business-unit'
import { nameSchema, objectId, versionSchema } from './schemas/registry'

export interface BusinessUnitDTO {
  id: string
  name: string
}

const toDTO = (bu: BusinessUnit): BusinessUnitDTO => ({ id: bu.id, name: bu.name })

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Use ao menos 2 caracteres')
  .max(60, 'Use no máximo 60 caracteres')
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use letras minúsculas, números e hífen')

export const CreateBusinessUnitInput = z.object({
  name: nameSchema(120),
  slug: slugSchema,
  directorProfileId: objectId.nullable().default(null),
})
export type CreateBusinessUnitInput = z.input<typeof CreateBusinessUnitInput>

export const UpdateBusinessUnitInput = z.object({
  id: objectId,
  version: versionSchema,
  name: nameSchema(120),
  directorProfileId: objectId.nullable().default(null),
})
export type UpdateBusinessUnitInput = z.input<typeof UpdateBusinessUnitInput>

export const ArchiveBusinessUnitInput = z.object({ id: objectId, version: versionSchema })
export type ArchiveBusinessUnitInput = z.input<typeof ArchiveBusinessUnitInput>

const snapshot = (bu: BusinessUnit) => ({
  name: bu.name,
  slug: bu.slug,
  directorProfileId: bu.directorProfileId,
  archived: bu.archivedAt !== null,
})

/** Diretor responsável precisa ser perfil ativo de Diretor da BU. */
async function assertDirector(id: string | null, session: DbSession): Promise<void> {
  if (!id) return
  const p = await userProfilesRepo.findById(id, { session })
  if (!p || p.role !== 'bu_director' || p.status === 'deactivated') {
    throw new DomainError('validation_error', 'director must be a bu_director')
  }
}

async function loadForUpdate(
  id: string,
  version: number,
  session: DbSession,
): Promise<BusinessUnit> {
  const current = await businessUnitsRepo.findById(id, { session })
  if (!current) throw new DomainError('not_found', 'business unit not found')
  if (current.version !== version) throw new DomainError('conflict', 'stale version')
  return current
}

export const businessUnitsService = {
  /** BUs que o actor enxerga (seletor do shell). Diretoria geral vê todas. */
  async listForActor(actor: Actor): Promise<BusinessUnitDTO[]> {
    assertCan(actor, 'dashboard.view')
    const ids = visibleBuIds(actor, 'dashboard.view')
    const bus =
      ids === null ? await businessUnitsRepo.listActive() : await businessUnitsRepo.listByIds(ids)
    return bus.map(toDTO)
  },

  /** Todas as BUs, para atribuir acesso (só quem gerencia usuários). */
  async listAssignable(actor: Actor): Promise<BusinessUnitDTO[]> {
    assertCan(actor, 'users.manage')
    return (await businessUnitsRepo.listActive()).map(toDTO)
  },

  /** Tela BUs e metas: Diretoria geral vê todas (inclusive arquivadas); Diretor da BU, as suas. */
  async listForRegistry(actor: Actor): Promise<BusinessUnitAdminDTO[]> {
    assertCan(actor, 'registry.view')
    const ids = visibleBuIds(actor, 'registry.view')
    const bus =
      ids === null ? await businessUnitsRepo.listAll() : await businessUnitsRepo.listByIds(ids)
    const [names, active] = await Promise.all([profileNames(), providersRepo.countActiveByBu()])
    return bus.map((bu) => toBusinessUnitAdminDTO(bu, names, active))
  },

  /** Opções de "Diretor responsável": perfis de Diretor da BU não desativados. */
  async listDirectorOptions(actor: Actor): Promise<{ id: string; name: string }[]> {
    assertCan(actor, 'pricing.edit')
    const profiles = await userProfilesRepo.list()
    return profiles
      .filter((p) => p.role === 'bu_director' && p.status !== 'deactivated')
      .map((p) => ({ id: p.id as string, name: p.name ?? p.email }))
  },

  canManage(actor: Actor): boolean {
    return can(actor, 'pricing.edit')
  },

  async create(actor: Actor, raw: CreateBusinessUnitInput): Promise<BusinessUnitAdminDTO> {
    assertCan(actor, 'pricing.edit')
    const input = CreateBusinessUnitInput.parse(raw)
    const created = await withTransaction(async (session) => {
      await assertDirector(input.directorProfileId, session)
      const bu = await businessUnitsRepo.insert(input, { session })
      await record(
        actor,
        {
          action: 'business_unit.create',
          entity: 'business_unit',
          entityId: bu.id,
          buIds: [bu.id],
          before: null,
          after: snapshot(bu),
        },
        { session },
      )
      return bu
    })
    return toBusinessUnitAdminDTO(created, await profileNames(), new Map())
  },

  async update(actor: Actor, raw: UpdateBusinessUnitInput): Promise<void> {
    assertCan(actor, 'pricing.edit')
    const input = UpdateBusinessUnitInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await loadForUpdate(input.id, input.version, session)
      await assertDirector(input.directorProfileId, session)
      const updated = await businessUnitsRepo.update(
        current.id,
        current.version,
        { name: input.name, directorProfileId: input.directorProfileId },
        { session },
      )
      await record(
        actor,
        {
          action: 'business_unit.update',
          entity: 'business_unit',
          entityId: updated.id,
          buIds: [updated.id],
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },

  /** Arquivar: bloqueado com prestador ativo ou em contratação na BU (regra 20). */
  async archive(actor: Actor, raw: ArchiveBusinessUnitInput): Promise<void> {
    assertCan(actor, 'pricing.edit')
    const input = ArchiveBusinessUnitInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await loadForUpdate(input.id, input.version, session)
      if (current.archivedAt) return
      assertCanArchive(
        'business_unit',
        await providersRepo.countBlocking({ buId: current.id }, { session }),
      )
      const updated = await businessUnitsRepo.update(
        current.id,
        current.version,
        { archivedAt: new Date() },
        { session },
      )
      await record(
        actor,
        {
          action: 'business_unit.archive',
          entity: 'business_unit',
          entityId: updated.id,
          buIds: [updated.id],
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },
}
