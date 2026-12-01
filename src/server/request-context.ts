import 'server-only'
import { randomUUID } from 'node:crypto'

const SAFE_ID = /^[A-Za-z0-9._-]{8,128}$/

/** Reaproveita o x-request-id de quem chama (se bem-formado) ou gera um novo. */
export function resolveRequestId(incoming: string | null | undefined): string {
  return incoming && SAFE_ID.test(incoming) ? incoming : randomUUID()
}
