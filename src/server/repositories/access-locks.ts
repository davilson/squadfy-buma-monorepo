import 'server-only'
import { getMongoClient } from '@/server/db/connection'
import type { DbSession } from '@/server/db/transaction'

type LockId = 'general_directors'

/**
 * Documento-guarda para invariantes que dependem de vários documentos (ex.: "sempre há uma
 * Diretoria geral ativa"). Escrever no guarda dentro da transação força WriteConflict entre
 * transações concorrentes; o withTransaction re-tenta e a segunda relê o estado já commitado.
 * Sem isso, o snapshot isolation do Mongo permite write skew (duas leituras de count=2 → 0).
 */
export const accessLocksRepo = {
  async touch(id: LockId, opts: { session: DbSession }): Promise<void> {
    await getMongoClient()
      .db()
      .collection<{ _id: string; seq: number }>('access_locks')
      .updateOne({ _id: id }, { $inc: { seq: 1 } }, { upsert: true, session: opts.session })
  },
}
