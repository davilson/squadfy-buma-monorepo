import 'server-only'
import type { ClientSession } from 'mongoose'
import { getConnection } from './connection'

export type DbSession = ClientSession

/**
 * Executa `fn` numa transação (ADR-002, regra crítica 6). A `session` precisa ser repassada a
 * todos os repositórios e ao audit.record. Erros de conflito transitório são re-tentados pelo driver.
 */
export async function withTransaction<T>(fn: (session: DbSession) => Promise<T>): Promise<T> {
  const connection = await getConnection()
  const session = await connection.startSession()
  try {
    let result: T | undefined
    await session.withTransaction(async () => {
      result = await fn(session)
    })
    return result as T
  } finally {
    await session.endSession()
  }
}
