import { DomainError } from '../shared/errors'

/**
 * Bloqueios de arquivamento (context.md regra 20): BU ou cargo com prestador `active` ou
 * `hiring` não pode ser arquivado. O motivo vai em `details.blockingCount` para a UI explicar.
 */
export function assertCanArchive(
  entity: 'business_unit' | 'position',
  blockingCount: number,
): void {
  if (blockingCount > 0) {
    throw new DomainError('archive_blocked', `${entity} has active providers`, { blockingCount })
  }
}
