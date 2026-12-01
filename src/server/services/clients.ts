import 'server-only'
import { z } from 'zod'
import { normalizeCnpj } from '@/domain/registry/cnpj'
import { DomainError } from '@/domain/shared/errors'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan, can } from '@/server/authz/can'
import { withTransaction, type DbSession } from '@/server/db/transaction'
import { clientsRepo, type Client } from '@/server/repositories/clients'
import { toClientDTO, type ClientDTO } from './dto/client'
import { nameSchema, objectId, optionalText, versionSchema } from './schemas/registry'

const contact = z.object({
  name: nameSchema(160),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine(
      (v) => v === '' || z.email().safeParse(v).success,
      'E-mail inválido. Confira o endereço.',
    )
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .default(null),
  phone: optionalText(40),
  role: optionalText(80),
})

const fields = z.object({
  name: nameSchema(160),
  legalName: nameSchema(200),
  cnpj: z.string().trim().min(1, 'Informe o CNPJ.'),
  contacts: z.array(contact).max(30).default([]),
})

export const CreateClientInput = fields
export type CreateClientInput = z.input<typeof CreateClientInput>
export const UpdateClientInput = fields.extend({ id: objectId, version: versionSchema })
export type UpdateClientInput = z.input<typeof UpdateClientInput>
export const ArchiveClientInput = z.object({ id: objectId, version: versionSchema })
export type ArchiveClientInput = z.input<typeof ArchiveClientInput>

const snapshot = (c: Client) => ({
  name: c.name,
  legalName: c.legalName,
  cnpj: c.cnpj,
  contacts: c.contacts.length,
  archived: c.archivedAt !== null,
})

/** CNPJ único entre não arquivados (regra 21); a mensagem cita o cliente que já usa. */
async function assertCnpjFree(
  cnpj: string,
  exceptId: string | null,
  session: DbSession,
): Promise<void> {
  const other = await clientsRepo.findActiveByCnpj(cnpj, { session })
  if (other && other.id !== exceptId)
    throw new DomainError('duplicate_cnpj', 'cnpj already used', { clientName: other.name })
}

/** Clientes: catálogo global; edita quem tem registry.edit (Diretoria geral e Diretor da BU). */
export const clientsService = {
  async list(actor: Actor): Promise<{ clients: ClientDTO[]; canEdit: boolean }> {
    assertCan(actor, 'registry.view')
    return {
      clients: (await clientsRepo.list()).map(toClientDTO),
      canEdit: can(actor, 'registry.edit'),
    }
  },

  async create(actor: Actor, raw: CreateClientInput): Promise<string> {
    assertCan(actor, 'registry.edit')
    const input = CreateClientInput.parse(raw)
    const cnpj = normalizeCnpj(input.cnpj)
    return withTransaction(async (session) => {
      await assertCnpjFree(cnpj, null, session)
      const c = await clientsRepo.insert({ ...input, cnpj }, { session })
      await record(
        actor,
        {
          action: 'client.create',
          entity: 'client',
          entityId: c.id,
          before: null,
          after: snapshot(c),
        },
        { session },
      )
      return c.id
    })
  },

  async update(actor: Actor, raw: UpdateClientInput): Promise<void> {
    assertCan(actor, 'registry.edit')
    const input = UpdateClientInput.parse(raw)
    const cnpj = normalizeCnpj(input.cnpj)
    await withTransaction(async (session) => {
      const current = await clientsRepo.findById(input.id, { session })
      if (!current) throw new DomainError('not_found', 'client not found')
      if (current.version !== input.version) throw new DomainError('conflict', 'stale version')
      await assertCnpjFree(cnpj, current.id, session)
      const updated = await clientsRepo.update(
        current.id,
        current.version,
        { name: input.name, legalName: input.legalName, cnpj, contacts: input.contacts },
        { session },
      )
      await record(
        actor,
        {
          action: 'client.update',
          entity: 'client',
          entityId: updated.id,
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },

  async archive(actor: Actor, raw: ArchiveClientInput): Promise<void> {
    assertCan(actor, 'registry.edit')
    const input = ArchiveClientInput.parse(raw)
    await withTransaction(async (session) => {
      const current = await clientsRepo.findById(input.id, { session })
      if (!current) throw new DomainError('not_found', 'client not found')
      if (current.version !== input.version) throw new DomainError('conflict', 'stale version')
      if (current.archivedAt) return
      const updated = await clientsRepo.update(
        current.id,
        current.version,
        { archivedAt: new Date() },
        { session },
      )
      await record(
        actor,
        {
          action: 'client.archive',
          entity: 'client',
          entityId: updated.id,
          before: snapshot(current),
          after: snapshot(updated),
        },
        { session },
      )
    })
  },
}
