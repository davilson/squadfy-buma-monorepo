import { MongoMemoryReplSet } from 'mongodb-memory-server'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  export interface ProvidedContext {
    mongoUri: string
  }
}

let replSet: MongoMemoryReplSet | undefined

/** Um replica set efêmero por execução (transações exigem replSet — ADR-002). Sem rede. */
export async function setup(project: TestProject) {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } })
  project.provide('mongoUri', replSet.getUri('buma-test'))
}

export async function teardown() {
  await replSet?.stop()
}
