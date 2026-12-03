import { test as base, expect, type BrowserContext } from '@playwright/test'
import { betterAuth } from 'better-auth'
import { mongodbAdapter } from 'better-auth/adapters/mongodb'
import { testUtils } from 'better-auth/plugins'
import { MongoClient, ObjectId, type Db } from 'mongodb'
import { E2E_BASE_URL, E2E_MONGO_URI, E2E_SECRET } from '../env'

/**
 * Sessão criada pela API de teste do Better Auth (plugin testUtils), numa instância SÓ DE TESTE
 * no processo do Playwright, com o mesmo banco e segredo do app E2E. O app de produção não tem
 * o plugin. Não testa o consent do Google (teste manual documentado no CONTRIBUTING).
 */
type Role = 'general_director' | 'bu_director'
type Status = 'invited' | 'active' | 'deactivated'

export interface Seeded {
  profileId: string
  authUserId: string
  email: string
}

export interface E2E {
  db: Db
  bu(name: string): Promise<string>
  /** Cria perfil; com `login`, cria usuário + sessão e injeta o cookie no navegador. */
  person(opts: { email: string; name: string; role: Role; buIds?: string[]; status?: Status; login?: boolean }): Promise<Seeded>
  /** Cliente ativo direto no banco (dados fictícios). */
  client(name: string): Promise<string>
  /**
   * Mundo de custo fictício (ADR-011): cargo + pessoa ativa da BU com plano anual de contrato
   * (sem itens) e meta de margem da BU no ano. Contrato R$ 8.400/mês → custo R$ 9.100,00/mês.
   */
  costWorld(opts: { buId: string; year: number; person: string; position: string; contractCents?: number; marginTargetBp?: number }): Promise<{ positionId: string; providerId: string }>
}

const client = new MongoClient(E2E_MONGO_URI)
const auth = betterAuth({
  baseURL: E2E_BASE_URL,
  secret: E2E_SECRET,
  database: mongodbAdapter(client.db(), { client }),
  telemetry: { enabled: false },
  plugins: [testUtils()],
})

async function reset(db: Db) {
  const collections = await db.listCollections({}, { nameOnly: true }).toArray()
  await Promise.all(collections.map((c) => db.collection(c.name).deleteMany({})))
}

async function seedHelpers(db: Db, context: BrowserContext): Promise<E2E> {
  const ctx = await auth.$context
  const t = ctx.test
  return {
    db,
    async client(name) {
      const { insertedId } = await db.collection('clients').insertOne({
        name,
        legalName: `${name} Ltda.`,
        cnpj: String(10_000_000_000_000 + Math.floor(Math.random() * 1_000_000_000)).padStart(14, '0'),
        contacts: [],
        version: 0,
        archivedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      return insertedId.toHexString()
    },
    async costWorld({ buId, year, person, position, contractCents = 840_000, marginTargetBp = 3_500 }) {
      const now = new Date()
      const base = { version: 0, archivedAt: null, createdAt: now, updatedAt: now }
      const pos = await db.collection('positions').insertOne({ name: position, level: 'senior', key: `${position.toLowerCase()}|senior`, ...base })
      const prov = await db.collection('providers').insertOne({ name: person, email: null, positionId: pos.insertedId, buId: new ObjectId(buId), status: 'active', startDate: null, endDate: null, ...base })
      const plan = { fiscalYear: year, revision: 1, isCurrent: true, supersededAt: null, reason: null, createdBy: null, origin: 'system', createdAt: now }
      await db.collection('provider_plans').insertOne({ providerId: prov.insertedId, buId: new ObjectId(buId), contract: Array(12).fill(contractCents), items: Array.from({ length: 12 }, () => []), ...plan })
      const thr = (ok: number, warn: number) => ({ ok, warn })
      await db.collection('bu_goal_plans').insertOne({
        buId: new ObjectId(buId),
        revenue: Array(12).fill(0),
        marginTargetBp,
        thresholds: { margin: thr(3500, 3000), occupancy: thr(8000, 7000), revenue: thr(9000, 7500), overdue: thr(5_000_000, 20_000_000) },
        ...plan,
      })
      return { positionId: pos.insertedId.toHexString(), providerId: prov.insertedId.toHexString() }
    },
    async bu(name) {
      const { insertedId } = await db.collection('business_units').insertOne({
        name,
        slug: name.toLowerCase().replace(/\s+/g, '-'),
        version: 0,
        archivedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      return insertedId.toHexString()
    },
    async person({ email, name, role, buIds = [], status = 'active', login = false }) {
      let authUserId: string | null = null
      if (status !== 'invited' || login) {
        const user = t.createUser({ email, name, emailVerified: true })
        await t.saveUser(user)
        authUserId = user.id
      }
      const { insertedId } = await db.collection('user_profiles').insertOne({
        email,
        name,
        role,
        buIds: buIds.map((id) => new ObjectId(id)),
        status,
        authUserId,
        invitedBy: null,
        invitedAt: new Date(),
        activatedAt: status === 'invited' ? null : new Date(),
        archivedAt: status === 'deactivated' ? new Date() : null,
        version: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      if (login && authUserId) {
        const cookies = await t.getCookies({ userId: authUserId, domain: 'localhost' })
        await context.addCookies(cookies)
      }
      return { profileId: insertedId.toHexString(), authUserId: authUserId ?? '', email }
    },
  }
}

export const test = base.extend<{ e2e: E2E }>({
  e2e: async ({ context }, use) => {
    await client.connect()
    const db = client.db()
    await reset(db)
    await use(await seedHelpers(db, context))
  },
})

test.afterAll(async () => {
  await client.close()
})

export { expect }
