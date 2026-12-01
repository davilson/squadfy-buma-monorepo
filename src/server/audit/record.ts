import 'server-only'
import type { Actor } from '@/server/auth/actor'
import type { DbSession } from '@/server/db/transaction'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { redact } from './redact'

export interface AuditEntry {
  action: string
  entity: string
  entityId: string
  /** BUs afetadas. Passar a união de antes e depois para que todos os diretores envolvidos vejam. */
  buIds?: readonly string[]
  before: unknown
  after: unknown
  idempotencyKey?: string | null
}

/**
 * Grava o evento de auditoria. `session` é obrigatória: o evento entra na MESMA transação da
 * escrita (ADR-009, regra crítica 5); se a auditoria falhar, a escrita é desfeita.
 */
export async function record(
  actor: Actor,
  entry: AuditEntry,
  opts: { session: DbSession },
): Promise<void> {
  await auditEventsRepo.insert(
    {
      at: new Date(),
      actorId: actor.profileId,
      actorEmail: actor.email,
      origin: actor.origin,
      mcpClient: actor.mcpClient ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      buIds: [...new Set(entry.buIds ?? [])],
      before: redact(entry.before),
      after: redact(entry.after),
      requestId: actor.requestId,
      idempotencyKey: entry.idempotencyKey ?? null,
    },
    { session: opts.session },
  )
}

/** Escrita feita pelo sistema (seed, jobs), sem usuário. */
export async function recordSystem(
  entry: AuditEntry & { requestId: string },
  opts: { session: DbSession },
): Promise<void> {
  await auditEventsRepo.insert(
    {
      at: new Date(),
      actorId: null,
      actorEmail: null,
      origin: 'system',
      mcpClient: null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      buIds: [...new Set(entry.buIds ?? [])],
      before: redact(entry.before),
      after: redact(entry.after),
      requestId: entry.requestId,
      idempotencyKey: null,
    },
    { session: opts.session },
  )
}
