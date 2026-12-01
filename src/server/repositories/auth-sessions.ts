import 'server-only'
import { ObjectId } from 'mongodb'
import { getMongoClient } from '@/server/db/connection'
import type { DbSession } from '@/server/db/transaction'

/**
 * Sessões do Better Auth (coleção `session`, gerenciada pela lib). Só a revogação é feita aqui,
 * para entrar na mesma transação da desativação. O userId pode estar salvo como ObjectId ou string.
 */
export const authSessionsRepo = {
  async revokeAllForUser(authUserId: string, opts: { session?: DbSession } = {}): Promise<number> {
    const ids: (string | ObjectId)[] = [authUserId]
    if (ObjectId.isValid(authUserId)) ids.push(new ObjectId(authUserId))
    const result = await getMongoClient()
      .db()
      .collection('session')
      .deleteMany({ userId: { $in: ids } }, { session: opts.session })
    return result.deletedCount
  },
}
