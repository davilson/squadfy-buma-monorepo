import 'server-only'
import { DomainError } from '@/domain/shared/errors'
import { asClientId, type ClientId } from '@/domain/shared/ids'
import { getConnection } from '@/server/db/connection'
import { clientModel, type ClientDoc } from '@/server/db/models/client'
import type { DbSession } from '@/server/db/transaction'
import { isDuplicateKeyError, toObjectId } from './errors'

export interface ClientContact {
  name: string
  email: string | null
  phone: string | null
  role: string | null
}

export interface Client {
  id: ClientId
  name: string
  legalName: string
  cnpj: string
  contacts: ClientContact[]
  archivedAt: Date | null
  version: number
}

export type ClientInput = Omit<Client, 'id' | 'archivedAt' | 'version'>

type Opts = { session?: DbSession }

const toDomain = (d: ClientDoc): Client => ({
  id: asClientId(d._id.toHexString()),
  name: d.name,
  legalName: d.legalName,
  cnpj: d.cnpj,
  contacts: d.contacts.map((c) => ({
    name: c.name,
    email: c.email ?? null,
    phone: c.phone ?? null,
    role: c.role ?? null,
  })),
  archivedAt: d.archivedAt ?? null,
  version: d.version,
})

async function model() {
  return clientModel(await getConnection())
}

export const clientsRepo = {
  /** Ativos por nome; arquivados no fim. */
  async list(opts: Opts = {}): Promise<Client[]> {
    const M = await model()
    const docs = await M.find({})
      .sort({ archivedAt: 1, name: 1 })
      .collation({ locale: 'pt' })
      .session(opts.session ?? null)
      .lean<ClientDoc[]>()
    return docs.map(toDomain)
  },

  async findById(id: string, opts: Opts = {}): Promise<Client | null> {
    const M = await model()
    const doc = await M.findById(toObjectId(id))
      .session(opts.session ?? null)
      .lean<ClientDoc>()
    return doc ? toDomain(doc) : null
  },

  async findActiveByCnpj(cnpj: string, opts: Opts = {}): Promise<Client | null> {
    const M = await model()
    const doc = await M.findOne({ cnpj, archivedAt: null })
      .session(opts.session ?? null)
      .lean<ClientDoc>()
    return doc ? toDomain(doc) : null
  },

  async insert(input: ClientInput, opts: Opts = {}): Promise<Client> {
    const M = await model()
    try {
      const [doc] = await M.create([input], { session: opts.session })
      if (!doc) throw new Error('insert returned no document')
      return toDomain(doc.toObject() as ClientDoc)
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new DomainError('duplicate_cnpj', 'cnpj already used')
      throw error
    }
  },

  async update(
    id: string,
    expectedVersion: number,
    changes: Partial<ClientInput> & { archivedAt?: Date },
    opts: Opts = {},
  ): Promise<Client> {
    const M = await model()
    try {
      const doc = await M.findOneAndUpdate(
        { _id: toObjectId(id), version: expectedVersion },
        { $set: changes, $inc: { version: 1 } },
        { returnDocument: 'after', session: opts.session, runValidators: true },
      ).lean<ClientDoc>()
      if (!doc) {
        const exists = await M.exists({ _id: toObjectId(id) }).session(opts.session ?? null)
        throw new DomainError(exists ? 'conflict' : 'not_found', 'client update did not match')
      }
      return toDomain(doc)
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new DomainError('duplicate_cnpj', 'cnpj already used')
      throw error
    }
  },
}
