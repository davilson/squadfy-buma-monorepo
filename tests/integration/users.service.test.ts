import { beforeEach, describe, expect, it } from 'vitest'
import { getMongoClient } from '@/server/db/connection'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { userProfilesRepo } from '@/server/repositories/user-profiles'
import { usersService } from '@/server/services/users'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

async function auditActions() {
  return (await auditEventsRepo.list({ limit: 100 })).items.map((e) => e.action)
}

async function setup() {
  const heineken = await bu('Heineken')
  const gd = await profile({ role: 'general_director', email: 'dg@squadfy.com.br' })
  return { heineken, gd, actor: actorFrom(gd) }
}

describe('usersService', () => {
  it('convida com auditoria na mesma transação', async () => {
    const { heineken, actor } = await setup()
    const dto = await usersService.invite(actor, { email: ' Nova@Squadfy.com.br ', role: 'bu_director', buIds: [heineken] })
    expect(dto).toMatchObject({ email: 'nova@squadfy.com.br', status: 'invited', buNames: ['Heineken'] })
    expect(dto).not.toHaveProperty('authUserId')
    const [event] = (await auditEventsRepo.list({ limit: 10 })).items
    expect(event).toMatchObject({ action: 'user.invite', origin: 'screen', entityId: dto.id, buIds: [heineken], before: null })
  })

  it('recusa e-mail fora do domínio, BU inexistente e convite duplicado', async () => {
    const { heineken, actor } = await setup()
    await expect(usersService.invite(actor, { email: 'x@gmail.com', role: 'general_director' })).rejects.toMatchObject({
      code: 'email_domain_not_allowed',
    })
    await expect(
      usersService.invite(actor, { email: 'x@squadfy.com.br', role: 'bu_director', buIds: ['0000000000000000000000ff'] }),
    ).rejects.toMatchObject({ code: 'unknown_business_unit' })
    await expect(usersService.invite(actor, { email: 'x@squadfy.com.br', role: 'bu_director', buIds: [] })).rejects.toMatchObject({
      code: 'bu_required',
    })
    await usersService.invite(actor, { email: 'x@squadfy.com.br', role: 'bu_director', buIds: [heineken] })
    await expect(
      usersService.invite(actor, { email: 'X@squadfy.com.br', role: 'bu_director', buIds: [heineken] }),
    ).rejects.toMatchObject({ code: 'already_invited' })
    await expect(usersService.invite(actor, { email: 'y@squadfy.com.br', role: 'manager' as never })).rejects.toMatchObject({
      name: 'ZodError',
    })
    expect(await auditActions()).toEqual(['user.invite'])
  })

  it('altera perfil/BUs; versão desatualizada → conflict', async () => {
    const { heineken, actor } = await setup()
    const other = await bu('Outra')
    const target = await profile({ role: 'bu_director', buIds: [heineken] })
    await usersService.updateAccess(actor, { id: target.id, version: target.version, role: 'bu_director', buIds: [heineken, other] })
    expect((await userProfilesRepo.findById(target.id))?.buIds).toEqual([heineken, other])
    await expect(
      usersService.updateAccess(actor, { id: target.id, version: target.version, role: 'general_director' }),
    ).rejects.toMatchObject({ code: 'conflict' })
    expect(await auditActions()).toEqual(['user.update_access'])
  })

  it('não rebaixa nem desativa a última Diretoria geral; não desativa a si mesmo', async () => {
    const { actor, gd } = await setup()
    await expect(usersService.updateAccess(actor, { id: gd.id, version: gd.version, role: 'bu_director', buIds: [] })).rejects.toMatchObject({
      code: 'bu_required',
    })
    const heineken = await bu('H2')
    await expect(
      usersService.updateAccess(actor, { id: gd.id, version: gd.version, role: 'bu_director', buIds: [heineken] }),
    ).rejects.toMatchObject({ code: 'last_general_director' })
    await expect(usersService.deactivate(actor, { id: gd.id, version: gd.version })).rejects.toMatchObject({
      code: 'cannot_deactivate_self',
    })
    const gd2 = await profile({ role: 'general_director' })
    await usersService.deactivate(actor, { id: gd2.id, version: gd2.version })
    expect(await auditActions()).toEqual(['user.deactivate'])
  })

  it('desativa revogando todas as sessões e reativa sem apagar nada', async () => {
    const { actor, heineken } = await setup()
    const target = await profile({ role: 'bu_director', buIds: [heineken], authUserId: 'auth-target' })
    const sessions = getMongoClient().db().collection('session')
    await sessions.insertMany([{ userId: 'auth-target', token: 't1' }, { userId: 'auth-target', token: 't2' }, { userId: 'other', token: 't3' }])

    await usersService.deactivate(actor, { id: target.id, version: target.version })
    const after = await userProfilesRepo.findById(target.id)
    expect(after).toMatchObject({ status: 'deactivated' })
    expect(after?.archivedAt).toBeInstanceOf(Date)
    expect(await sessions.countDocuments({ userId: 'auth-target' })).toBe(0)
    expect(await sessions.countDocuments({ userId: 'other' })).toBe(1)

    await usersService.reactivate(actor, { id: target.id, version: after!.version })
    expect(await userProfilesRepo.findById(target.id)).toMatchObject({ status: 'active', archivedAt: null })
    const events = (await auditEventsRepo.list({ limit: 10 })).items
    expect(events.map((e) => e.action)).toEqual(['user.reactivate', 'user.deactivate'])
    expect(events[1]?.after).toMatchObject({ status: 'deactivated', sessionsRevoked: 2 })
  })

  it('rollback: se a auditoria falhar, a escrita é desfeita', async () => {
    const { actor, heineken } = await setup()
    const target = await profile({ role: 'bu_director', buIds: [heineken] })
    // requestId é obrigatório no audit_events: força falha na gravação da auditoria.
    const broken = { ...actor, requestId: undefined as unknown as string }
    await expect(usersService.deactivate(broken, { id: target.id, version: target.version })).rejects.toThrow()
    expect(await userProfilesRepo.findById(target.id)).toMatchObject({ status: 'active', version: target.version })
    expect(await auditActions()).toEqual([])
  })
})

describe('concorrência na regra da última Diretoria geral (write skew)', () => {
  it('duas desativações cruzadas em paralelo nunca deixam o sistema sem Diretoria geral', async () => {
    for (let i = 0; i < 5; i++) {
      await resetDb()
      const a = await profile({ role: 'general_director' })
      const b = await profile({ role: 'general_director' })
      const results = await Promise.allSettled([
        usersService.deactivate(actorFrom(a), { id: b.id, version: b.version }),
        usersService.deactivate(actorFrom(b), { id: a.id, version: a.version }),
      ])
      expect(await userProfilesRepo.countActiveGeneralDirectors()).toBe(1)
      const rejected = results.filter((r) => r.status === 'rejected')
      expect(rejected).toHaveLength(1)
      expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({ code: 'last_general_director' })
    }
  })

  it('rebaixar e desativar em paralelo também preserva uma Diretoria geral', async () => {
    const bu1 = await bu('Z')
    const a = await profile({ role: 'general_director' })
    const b = await profile({ role: 'general_director' })
    await Promise.allSettled([
      usersService.updateAccess(actorFrom(a), { id: a.id, version: a.version, role: 'bu_director', buIds: [bu1] }),
      usersService.deactivate(actorFrom(a), { id: b.id, version: b.version }),
    ])
    expect(await userProfilesRepo.countActiveGeneralDirectors()).toBe(1)
  })

  it('A rebaixa B e B rebaixa A em paralelo: sempre sobra uma Diretoria geral e 1 evento', async () => {
    for (let i = 0; i < 5; i++) {
      await resetDb()
      const bu2 = await bu('Y')
      const a = await profile({ role: 'general_director' })
      const b = await profile({ role: 'general_director' })
      const results = await Promise.allSettled([
        usersService.updateAccess(actorFrom(a), { id: b.id, version: b.version, role: 'bu_director', buIds: [bu2] }),
        usersService.updateAccess(actorFrom(b), { id: a.id, version: a.version, role: 'bu_director', buIds: [bu2] }),
      ])
      expect(await userProfilesRepo.countActiveGeneralDirectors()).toBe(1)
      const rejected = results.filter((r) => r.status === 'rejected')
      expect(rejected).toHaveLength(1)
      expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({ code: 'last_general_director' })
      const evts = (await auditEventsRepo.list({ limit: 50 })).items.filter((e) => e.action === 'user.update_access')
      expect(evts).toHaveLength(1)
    }
  })
})
