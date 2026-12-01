import 'server-only'
import { MongoClient } from 'mongodb'
import mongoose from 'mongoose'
import { getEnv } from '@/server/env'

/**
 * Um único MongoClient por processo, compartilhado por Mongoose e Better Auth (um pool só).
 * Cache em globalThis para sobreviver ao hot reload e às invocações quentes no Amplify (ADR-007).
 */
interface DbCache {
  client: MongoClient
  connection: mongoose.Connection
  ready: Promise<void>
}

const globalForDb = globalThis as typeof globalThis & { __bumaDb?: DbCache }

function init(): DbCache {
  const client = new MongoClient(getEnv().MONGODB_URI, { maxPoolSize: 10 })
  const connection = mongoose.createConnection()
  const ready = client.connect().then(() => {
    connection.setClient(client)
  })
  ready.catch(() => {
    // Falha de conexão: fecha e descarta o cliente para a próxima tentativa recriar tudo, inclusive
    // a instância do Better Auth que guardava este cliente (senão ficariam dois pools).
    delete globalForDb.__bumaDb
    delete (globalThis as { __bumaAuth?: unknown }).__bumaAuth
    void client.close().catch(() => undefined)
  })
  return { client, connection, ready }
}

function cache(): DbCache {
  globalForDb.__bumaDb ??= init()
  return globalForDb.__bumaDb
}

/** MongoClient (pode ainda estar conectando; o driver espera a conexão nas operações). */
export function getMongoClient(): MongoClient {
  return cache().client
}

/** Conexão Mongoose pronta para uso. */
export async function getConnection(): Promise<mongoose.Connection> {
  const c = cache()
  await c.ready
  return c.connection
}

export async function closeDb(): Promise<void> {
  const c = globalForDb.__bumaDb
  if (!c) return
  delete globalForDb.__bumaDb
  await c.ready.catch(() => undefined)
  await c.connection.close().catch(() => undefined)
  await c.client.close()
}
