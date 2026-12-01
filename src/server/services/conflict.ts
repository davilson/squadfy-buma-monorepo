import 'server-only'
import { DomainError, isDomainError } from '@/domain/shared/errors'
import type { YearPlan } from '@/server/repositories/year-plans'
import { profileNames } from './authors'

/**
 * Revisão desatualizada: relança o `conflict` com quem salvou a revisão vigente e quando,
 * para a UI montar "Esta grade foi alterada por Ana S. às 10:14…" (design.md).
 */
export async function withConflictDetails<T>(
  fn: () => Promise<T>,
  current: () => Promise<YearPlan<unknown> | null>,
): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (!isDomainError(error) || error.code !== 'conflict') throw error
    const plan = await current()
    if (!plan) throw error
    const names = await profileNames()
    throw new DomainError('conflict', error.message, {
      savedBy: plan.createdBy ? (names.get(plan.createdBy) ?? null) : null,
      savedAt: plan.createdAt.toISOString(),
    })
  }
}
