/** Cria/ajusta os índices declarados nos schemas. Rodar: pnpm db:indexes. */
import { closeDb } from '@/server/db/connection'
import { syncAllIndexes } from '@/server/db/indexes'

syncAllIndexes()
  .then(() => console.log('Índices sincronizados.'))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => closeDb())
