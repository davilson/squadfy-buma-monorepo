import 'server-only'
import type { AuditEventRecord } from '@/server/repositories/audit-events'

/** before/after já chegam mascarados (redact na gravação). */
export interface AuditEventDTO {
  id: string
  at: string
  actorEmail: string | null
  origin: 'screen' | 'agent' | 'system'
  mcpClient: string | null
  action: string
  entity: string
  entityId: string
  before: unknown
  after: unknown
}

export function toAuditEventDTO(e: AuditEventRecord): AuditEventDTO {
  return {
    id: e.id,
    at: e.at.toISOString(),
    actorEmail: e.actorEmail,
    origin: e.origin,
    mcpClient: e.mcpClient,
    action: e.action,
    entity: e.entity,
    entityId: e.entityId,
    before: e.before,
    after: e.after,
  }
}
