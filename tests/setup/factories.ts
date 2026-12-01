import { randomUUID } from 'node:crypto'
import type { Role } from '@/domain/access/roles'
import type { UserProfile } from '@/domain/access/profile'
import { asAuthUserId, asBusinessUnitId, asUserProfileId, type BusinessUnitId } from '@/domain/shared/ids'
import type { Actor } from '@/server/auth/actor'
import { getConnection } from '@/server/db/connection'
import { syncAllIndexes } from '@/server/db/indexes'
import { businessUnitModel } from '@/server/db/models/business-unit'
import { userProfileModel } from '@/server/db/models/user-profile'

/** Limpa as coleções direto pelo driver (os models bloqueiam delete de propósito). */
export async function resetDb(): Promise<void> {
  const conn = await getConnection()
  const db = conn.db
  if (!db) throw new Error('db not ready')
  const collections = await db.listCollections({}, { nameOnly: true }).toArray()
  await Promise.all(collections.map((c) => db.collection(c.name).deleteMany({})))
  await syncAllIndexes()
}

export async function bu(name = 'Heineken'): Promise<BusinessUnitId> {
  const conn = await getConnection()
  const doc = await businessUnitModel(conn).create({ name, slug: `${name.toLowerCase()}-${randomUUID().slice(0, 6)}` })
  return asBusinessUnitId(doc._id.toHexString())
}

let seq = 0

export async function profile(
  overrides: Partial<Pick<UserProfile, 'email' | 'role' | 'buIds' | 'status' | 'name'>> & { authUserId?: string | null } = {},
): Promise<UserProfile> {
  const conn = await getConnection()
  seq += 1
  const status = overrides.status ?? 'active'
  const doc = await userProfileModel(conn).create({
    email: overrides.email ?? `user${seq}@squadfy.com.br`,
    role: overrides.role ?? 'bu_director',
    buIds: overrides.buIds ?? [],
    status,
    authUserId: overrides.authUserId ?? (status === 'invited' ? null : `auth-${seq}`),
    name: overrides.name ?? `Pessoa ${seq}`,
    invitedAt: new Date(),
    activatedAt: status === 'invited' ? null : new Date(),
    archivedAt: status === 'deactivated' ? new Date() : null,
  })
  return {
    id: asUserProfileId(doc._id.toHexString()),
    email: doc.email,
    authUserId: doc.authUserId ? asAuthUserId(doc.authUserId) : null,
    name: doc.name ?? null,
    role: doc.role,
    buIds: doc.buIds.map((b) => asBusinessUnitId(b.toHexString())),
    status: doc.status,
    invitedBy: null,
    invitedAt: doc.invitedAt,
    activatedAt: doc.activatedAt ?? null,
    archivedAt: doc.archivedAt ?? null,
    version: doc.version,
  }
}

export function actorFrom(p: UserProfile, origin: Actor['origin'] = 'screen'): Actor {
  return {
    userId: p.authUserId ?? asAuthUserId('none'),
    profileId: p.id,
    email: p.email,
    name: p.name,
    role: p.role,
    buIds: p.buIds,
    origin,
    requestId: randomUUID(),
  }
}

/** Actor sintético (sem persistir) para testes de matriz. */
export function fakeActor(role: Role, buIds: string[] = []): Actor {
  return {
    userId: asAuthUserId('u'),
    profileId: asUserProfileId('000000000000000000000001'),
    email: 'x@squadfy.com.br',
    name: null,
    role,
    buIds: buIds.map(asBusinessUnitId),
    origin: 'screen',
    requestId: 'req-test-0001',
  }
}

/** Prestador direto no banco (sem plano). `positionId` fictício quando não informado. */
export async function providerDoc(
  input: { buId: string; status?: 'active' | 'hiring' | 'offboarded'; positionId?: string; name?: string } = { buId: '' },
): Promise<string> {
  const conn = await getConnection()
  const { providerModel } = await import('@/server/db/models/provider')
  seq += 1
  const doc = await providerModel(conn).create({
    name: input.name ?? `Prestador ${seq}`,
    buId: input.buId,
    positionId: input.positionId ?? '0000000000000000000000ff',
    status: input.status ?? 'active',
  })
  return doc._id.toHexString()
}

/** Payload válido de metas (R$ 750 mil/mês, margem 35%). */
export function goalInput(buId: string, fiscalYear: number, expectedRevision = 0) {
  return {
    buId,
    fiscalYear,
    expectedRevision,
    revenue: Array.from({ length: 12 }, () => 75_000_000),
    marginTargetBp: 3500,
    thresholds: {
      margin: { ok: 3500, warn: 3000 },
      occupancy: { ok: 8000, warn: 7000 },
      revenue: { ok: 9000, warn: 7500 },
      overdue: { ok: 5_000_000, warn: 20_000_000 },
    },
  }
}
