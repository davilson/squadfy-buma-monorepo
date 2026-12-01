import { beforeEach, describe, expect, it } from 'vitest'
import { getConnection } from '@/server/db/connection'
import { businessUnitModel } from '@/server/db/models/business-unit'
import { businessUnitsService } from '@/server/services/business-units'
import { actorFrom, bu, profile, providerDoc, resetDb } from '../setup/factories'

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

describe('businessUnitsService — cadastro (épico 002)', () => {
  it('Diretoria geral cria BU com diretor responsável e audita', async () => {
    const me = await profile({ role: 'general_director' })
    const dir = await profile({ role: 'bu_director', name: 'Ana S.' })
    const created = await businessUnitsService.create(actorFrom(me), { name: 'Varejo', slug: 'Varejo', directorProfileId: dir.id })
    expect(created).toMatchObject({ name: 'Varejo', slug: 'varejo', directorName: 'Ana S.', archived: false, activeProviders: 0 })
  })

  it('slug duplicado → duplicate_slug', async () => {
    const me = actorFrom(await profile({ role: 'general_director' }))
    await businessUnitsService.create(me, { name: 'Varejo', slug: 'varejo' })
    await expect(businessUnitsService.create(me, { name: 'Outra', slug: 'varejo' })).rejects.toMatchObject({ code: 'duplicate_slug' })
  })

  it('diretor precisa ser perfil de Diretor da BU', async () => {
    const me = await profile({ role: 'general_director' })
    await expect(
      businessUnitsService.create(actorFrom(me), { name: 'Varejo', slug: 'varejo', directorProfileId: me.id }),
    ).rejects.toMatchObject({ code: 'validation_error' })
  })

  it('atualiza nome com controle de versão (versão velha → conflict)', async () => {
    const me = actorFrom(await profile({ role: 'general_director' }))
    const created = await businessUnitsService.create(me, { name: 'Varejo', slug: 'varejo' })
    await businessUnitsService.update(me, { id: created.id, version: created.version, name: 'Varejo BR' })
    await expect(businessUnitsService.update(me, { id: created.id, version: created.version, name: 'X' })).rejects.toMatchObject({
      code: 'conflict',
    })
  })

  it('arquivar BU com prestador ativo ou em contratação → archive_blocked', async () => {
    const me = actorFrom(await profile({ role: 'general_director' }))
    const created = await businessUnitsService.create(me, { name: 'Varejo', slug: 'varejo' })
    await providerDoc({ buId: created.id, status: 'hiring' })
    await expect(businessUnitsService.archive(me, { id: created.id, version: created.version })).rejects.toMatchObject({
      code: 'archive_blocked',
      details: { blockingCount: 1 },
    })
  })

  it('arquivar BU sem prestadores ativos (só desligado) → ok e some do seletor', async () => {
    const me = actorFrom(await profile({ role: 'general_director' }))
    const created = await businessUnitsService.create(me, { name: 'Varejo', slug: 'varejo' })
    await providerDoc({ buId: created.id, status: 'offboarded' })
    await businessUnitsService.archive(me, { id: created.id, version: created.version })
    expect(await businessUnitsService.listForActor(me)).toEqual([])
    expect((await businessUnitsService.listForRegistry(me))[0]).toMatchObject({ archived: true })
  })

  it('listForRegistry: Diretor da BU só vê as suas, com contagem de prestadores ativos', async () => {
    const a = await bu('Alfa')
    await bu('Beta')
    await providerDoc({ buId: a })
    await providerDoc({ buId: a, status: 'offboarded' })
    const me = actorFrom(await profile({ role: 'bu_director', buIds: [a] }))
    expect(await businessUnitsService.listForRegistry(me)).toEqual([expect.objectContaining({ id: a, activeProviders: 1 })])
  })

  it('Diretor da BU não cria, edita nem arquiva BU', async () => {
    const a = await bu('Alfa')
    const me = actorFrom(await profile({ role: 'bu_director', buIds: [a] }))
    await expect(businessUnitsService.create(me, { name: 'X', slug: 'x' })).rejects.toMatchObject({ code: 'forbidden' })
    await expect(businessUnitsService.archive(me, { id: a, version: 0 })).rejects.toMatchObject({ code: 'forbidden' })
  })
})
