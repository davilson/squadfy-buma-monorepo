import { beforeEach, describe, expect, it } from 'vitest'
import { getConnection } from '@/server/db/connection'
import { businessUnitModel } from '@/server/db/models/business-unit'
import { businessUnitsService } from '@/server/services/business-units'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

async function archive(id: string) {
  const conn = await getConnection()
  await businessUnitModel(conn).updateOne({ _id: id }, { $set: { archivedAt: new Date() } })
}

describe('businessUnitsService.listForActor', () => {
  it('Diretoria geral → todas as ativas, por nome, sem arquivadas', async () => {
    const z = await bu('Zeta')
    const a = await bu('Alfa')
    const old = await bu('Morta')
    await archive(old)
    const me = await profile({ role: 'general_director' })
    const list = await businessUnitsService.listForActor(actorFrom(me))
    expect(list).toEqual([
      { id: a, name: 'Alfa' },
      { id: z, name: 'Zeta' },
    ])
  })

  it('Diretor da BU com [A] → só A', async () => {
    const a = await bu('Alfa')
    await bu('Beta')
    const me = await profile({ role: 'bu_director', buIds: [a] })
    expect(await businessUnitsService.listForActor(actorFrom(me))).toEqual([{ id: a, name: 'Alfa' }])
  })

  it('Diretor da BU com [A arquivada] → []', async () => {
    const a = await bu('Alfa')
    await archive(a)
    const me = await profile({ role: 'bu_director', buIds: [a] })
    expect(await businessUnitsService.listForActor(actorFrom(me))).toEqual([])
  })

  it.each(['manager', 'viewer'] as const)('%s com [A] → [A]', async (role) => {
    const a = await bu('Alfa')
    await bu('Beta')
    const me = await profile({ role, buIds: [a] })
    expect(await businessUnitsService.listForActor(actorFrom(me))).toEqual([{ id: a, name: 'Alfa' }])
  })
})

describe('businessUnitsService.listAssignable', () => {
  it('Diretor da BU → forbidden', async () => {
    const a = await bu('Alfa')
    const me = await profile({ role: 'bu_director', buIds: [a] })
    await expect(businessUnitsService.listAssignable(actorFrom(me))).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('Diretoria geral → todas as ativas', async () => {
    const z = await bu('Zeta')
    const a = await bu('Alfa')
    const old = await bu('Morta')
    await archive(old)
    const me = await profile({ role: 'general_director' })
    expect(await businessUnitsService.listAssignable(actorFrom(me))).toEqual([
      { id: a, name: 'Alfa' },
      { id: z, name: 'Zeta' },
    ])
  })
})
