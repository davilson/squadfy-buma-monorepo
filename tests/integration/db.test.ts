import { beforeEach, describe, expect, it } from 'vitest'
import { record } from '@/server/audit/record'
import { REDACTED } from '@/server/audit/redact'
import { getConnection } from '@/server/db/connection'
import { auditEventModel } from '@/server/db/models/audit-event'
import { userProfileModel } from '@/server/db/models/user-profile'
import { withTransaction } from '@/server/db/transaction'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { userProfilesRepo } from '@/server/repositories/user-profiles'
import { actorFrom, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

describe('camada de banco', () => {
  it('transação desfaz a escrita quando algo falha depois dela', async () => {
    const p = await profile({ role: 'general_director' })
    await expect(
      withTransaction(async (session) => {
        await userProfilesRepo.update(p.id, p.version, { name: 'Novo nome' }, { session })
        throw new Error('falha simulada')
      }),
    ).rejects.toThrow('falha simulada')
    expect((await userProfilesRepo.findById(p.id))?.name).toBe(p.name)
  })

  it('update com version desatualizada → conflict; id inexistente → not_found', async () => {
    const p = await profile()
    await userProfilesRepo.update(p.id, p.version, { name: 'A' })
    await expect(userProfilesRepo.update(p.id, p.version, { name: 'B' })).rejects.toMatchObject({ code: 'conflict' })
    await expect(userProfilesRepo.update('0000000000000000000000ff', 0, { name: 'B' })).rejects.toMatchObject({
      code: 'not_found',
    })
    await expect(userProfilesRepo.findById('nao-e-um-id')).rejects.toMatchObject({ code: 'not_found' })
  })

  it('user_profiles não aceita delete', async () => {
    const p = await profile()
    const M = userProfileModel(await getConnection())
    await expect(M.deleteOne({ _id: p.id })).rejects.toThrow(/not allowed/)
  })

  it('audit_events é append-only e mascara campos sensíveis', async () => {
    const p = await profile({ role: 'general_director' })
    await withTransaction((session) =>
      record(
        actorFrom(p),
        {
          action: 'test.write',
          entity: 'person',
          entityId: 'x',
          before: { salary: 1000000, nested: { benefitsCents: 5 }, name: 'A' },
          after: { salaryCents: 2000000, name: 'B' },
        },
        { session },
      ),
    )
    const { items } = await auditEventsRepo.list({ limit: 10 })
    expect(items).toHaveLength(1)
    expect(items[0]?.before).toEqual({ salary: REDACTED, nested: { benefitsCents: REDACTED }, name: 'A' })
    expect(items[0]?.after).toEqual({ salaryCents: REDACTED, name: 'B' })
    expect(JSON.stringify(items)).not.toMatch(/1000000|2000000/)

    const M = auditEventModel(await getConnection())
    await expect(M.updateOne({}, { $set: { action: 'x' } })).rejects.toThrow(/append-only/)
    await expect(M.deleteMany({})).rejects.toThrow(/append-only/)
  })
})
