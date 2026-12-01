import { beforeEach, describe, expect, it } from 'vitest'
import { ObjectId } from 'mongodb'
import { getMongoClient } from '@/server/db/connection'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { userProfilesRepo } from '@/server/repositories/user-profiles'
import { activateOnFirstLogin, handleSessionCreate } from '@/server/services/access'
import { usersService } from '@/server/services/users'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

const login = (email: string, authUserId = 'auth-ana') =>
  handleSessionCreate({ authUserId, email, name: 'Ana Silva', requestId: 'req-login-0001' })

describe('primeiro login (session.create.before)', () => {
  it('invited → active, vincula a conta e audita como origem Tela', async () => {
    const heineken = await bu()
    const p = await profile({ email: 'ana@squadfy.com.br', status: 'invited', buIds: [heineken] })
    await login('ana@squadfy.com.br')
    const after = await userProfilesRepo.findById(p.id)
    expect(after).toMatchObject({ status: 'active', authUserId: 'auth-ana', name: 'Ana Silva' })
    expect(after?.activatedAt).toBeInstanceOf(Date)
    const [event] = (await auditEventsRepo.list({ limit: 5 })).items
    expect(event).toMatchObject({ action: 'user.activate', origin: 'screen', actorId: p.id, buIds: [heineken] })
  })

  it('é idempotente: logins seguintes não geram novos eventos', async () => {
    await profile({ email: 'ana@squadfy.com.br', status: 'invited' })
    await login('ana@squadfy.com.br')
    await login('ana@squadfy.com.br')
    expect((await auditEventsRepo.list({ limit: 5 })).items).toHaveLength(1)
  })

  it('recusa desativado e sem convite', async () => {
    await profile({ email: 'off@squadfy.com.br', status: 'deactivated', authUserId: 'auth-off' })
    await expect(login('off@squadfy.com.br', 'auth-off')).rejects.toMatchObject({ code: 'profile_deactivated' })
    await expect(login('ninguem@squadfy.com.br', 'auth-x')).rejects.toMatchObject({ code: 'not_invited' })
  })

  it('não religa perfil já vinculado a outra conta', async () => {
    await profile({ email: 'ana@squadfy.com.br', status: 'active', authUserId: 'auth-original' })
    await expect(login('ana@squadfy.com.br', 'auth-intruso')).rejects.toMatchObject({ code: 'forbidden' })
  })
})

const direct = (id: string, authUserId: string) =>
  activateOnFirstLogin(id, { authUserId, name: 'Ana Silva', requestId: 'req-direct-0001' })

const events = async () => (await auditEventsRepo.list({ limit: 50 })).items

describe('activateOnFirstLogin (chamada direta, revalidação dentro da transação)', () => {
  it('perfil desativado → profile_deactivated e nenhum evento', async () => {
    const p = await profile({ status: 'deactivated', authUserId: 'auth-off' })
    await expect(direct(p.id, 'auth-off')).rejects.toMatchObject({ code: 'profile_deactivated' })
    expect(await events()).toHaveLength(0)
  })

  it('perfil vinculado a auth-B, chamado com auth-A → forbidden', async () => {
    const p = await profile({ status: 'active', authUserId: 'auth-B' })
    await expect(direct(p.id, 'auth-A')).rejects.toMatchObject({ code: 'forbidden' })
    expect(await userProfilesRepo.findById(p.id)).toMatchObject({ authUserId: 'auth-B' })
    expect(await events()).toHaveLength(0)
  })

  it('perfil active com authUserId nulo → invalid_transition', async () => {
    // A factory troca null por um id gerado (`??`); o estado inconsistente é forçado pelo driver.
    const p = await profile({ status: 'active' })
    await getMongoClient()
      .db()
      .collection('user_profiles')
      .updateOne({ _id: new ObjectId(p.id) }, { $set: { authUserId: null } })
    await expect(direct(p.id, 'auth-A')).rejects.toMatchObject({ code: 'invalid_transition' })
    expect(await events()).toHaveLength(0)
  })

  it('perfil active já vinculado ao mesmo id → resolve sem evento', async () => {
    const p = await profile({ status: 'active', authUserId: 'auth-A' })
    await expect(direct(p.id, 'auth-A')).resolves.toBeUndefined()
    expect(await events()).toHaveLength(0)
    expect((await userProfilesRepo.findById(p.id))?.version).toBe(p.version)
  })

  it('id inexistente → not_invited', async () => {
    await expect(direct('0000000000000000000000ff', 'auth-A')).rejects.toMatchObject({ code: 'not_invited' })
  })
})

describe('concorrência no primeiro login', () => {
  const ROUNDS = 5

  it('2× handleSessionCreate, mesmo convite e mesma conta → 1 evento user.activate', async () => {
    for (let i = 0; i < ROUNDS; i++) {
      await resetDb()
      const p = await profile({ email: 'ana@squadfy.com.br', status: 'invited' })
      const results = await Promise.allSettled([login('ana@squadfy.com.br', 'auth-ana'), login('ana@squadfy.com.br', 'auth-ana')])
      for (const r of results) {
        if (r.status === 'rejected') expect(r.reason).toMatchObject({ code: 'conflict' })
      }
      expect(results.some((r) => r.status === 'fulfilled')).toBe(true)
      const evts = (await events()).filter((e) => e.action === 'user.activate')
      expect(evts).toHaveLength(1)
      expect(await userProfilesRepo.findById(p.id)).toMatchObject({ status: 'active', authUserId: 'auth-ana' })
    }
  })

  it('mesmo convite com contas diferentes → exatamente 1 vinculada, nunca religada', async () => {
    for (let i = 0; i < ROUNDS; i++) {
      await resetDb()
      const p = await profile({ email: 'ana@squadfy.com.br', status: 'invited' })
      const results = await Promise.allSettled([login('ana@squadfy.com.br', 'auth-1'), login('ana@squadfy.com.br', 'auth-2')])
      const fulfilled = results.filter((r) => r.status === 'fulfilled')
      expect(fulfilled).toHaveLength(1)
      const after = await userProfilesRepo.findById(p.id)
      expect(['auth-1', 'auth-2']).toContain(after?.authUserId)
      const winner = results[0]?.status === 'fulfilled' ? 'auth-1' : 'auth-2'
      expect(after?.authUserId).toBe(winner)
      expect((await events()).filter((e) => e.action === 'user.activate')).toHaveLength(1)
    }
  })

  it('desativar em paralelo com o primeiro login nunca deixa ativo após o commit da desativação', async () => {
    for (let i = 0; i < ROUNDS; i++) {
      await resetDb()
      const admin = await profile({ role: 'general_director' })
      const invited = await profile({ email: 'ana@squadfy.com.br', status: 'invited' })
      const [deact, signin] = await Promise.allSettled([
        usersService.deactivate(actorFrom(admin), { id: invited.id, version: invited.version }),
        login('ana@squadfy.com.br', 'auth-ana'),
      ])
      const final = await userProfilesRepo.findById(invited.id)
      if (deact.status === 'fulfilled') {
        expect(final?.status).toBe('deactivated')
      } else {
        expect(deact.reason).toMatchObject({ code: 'conflict' })
        expect(final?.status).toBe('active')
        expect(signin.status).toBe('fulfilled')
      }
    }
  })
})
