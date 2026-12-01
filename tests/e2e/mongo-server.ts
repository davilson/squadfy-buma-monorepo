/** Sobe um replica set em memória na porta do E2E e fica no ar até o Playwright encerrar o processo. */
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { E2E_MONGO_PORT } from './env'

async function main() {
  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, name: 'rs-e2e', storageEngine: 'wiredTiger' },
    instanceOpts: [{ port: E2E_MONGO_PORT }],
  })
  console.log(`e2e mongo ready on ${E2E_MONGO_PORT}`)
  const stop = async () => {
    await replSet.stop()
    process.exit(0)
  }
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
}

void main()
