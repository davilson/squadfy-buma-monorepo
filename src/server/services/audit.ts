import 'server-only'
import { z } from 'zod'
import type { Actor } from '@/server/auth/actor'
import { assertCan, visibleBuIds } from '@/server/authz/can'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { toAuditEventDTO, type AuditEventDTO } from './dto/audit-event'

export const PAGE_SIZE = 50

const isoDate = z.iso.date()

export const AuditListInput = z.object({
  origin: z.enum(['all', 'screen', 'agent']).default('all'),
  /** Datas no formato AAAA-MM-DD, interpretadas no fuso de Brasília. */
  from: isoDate.optional(),
  to: isoDate.optional(),
  cursor: z.string().max(80).optional(),
})
export type AuditListInput = z.input<typeof AuditListInput>

const BRT = '-03:00'

type RawSearchParams = Record<string, string | string[] | undefined>

/**
 * searchParams da URL → filtros válidos. Campo inválido é descartado sozinho (os demais filtros
 * continuam valendo); a tela nunca quebra por URL adulterada.
 */
export function parseAuditSearchParams(raw: RawSearchParams): z.output<typeof AuditListInput> {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
  const shape = AuditListInput.shape
  const candidate: Record<string, string | undefined> = {}
  for (const key of Object.keys(shape) as (keyof typeof shape)[]) {
    const value = first(raw[key])
    candidate[key] = shape[key].safeParse(value).success ? value : undefined
  }
  return AuditListInput.parse(candidate)
}

export const auditService = {
  /** Diretoria geral vê tudo; Diretor da BU vê eventos das suas BUs e os próprios (regra 11). */
  async list(
    actor: Actor,
    raw: AuditListInput,
  ): Promise<{ items: AuditEventDTO[]; nextCursor: string | null }> {
    assertCan(actor, 'audit.view')
    const input = AuditListInput.parse(raw)
    const buIds = visibleBuIds(actor, 'audit.view')
    const result = await auditEventsRepo.list({
      origin: input.origin === 'all' ? undefined : input.origin,
      from: input.from ? new Date(`${input.from}T00:00:00${BRT}`) : undefined,
      to: input.to ? new Date(`${input.to}T23:59:59.999${BRT}`) : undefined,
      scope: buIds === null ? undefined : { buIds, actorId: actor.profileId },
      cursor: input.cursor,
      limit: PAGE_SIZE,
    })
    return { items: result.items.map(toAuditEventDTO), nextCursor: result.nextCursor }
  },
}
