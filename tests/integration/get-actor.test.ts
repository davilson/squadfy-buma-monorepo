import { beforeEach, describe, expect, it, vi } from 'vitest'
import { userProfileModel } from '@/server/db/models/user-profile'
import { getConnection } from '@/server/db/connection'
import { bu, profile, resetDb } from '../setup/factories'

let headerMap: Record<string, string> = {}
let session: { user: { id: string } } | null = null

vi.mock('next/headers', () => ({ headers: async () => new Headers(headerMap) }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error('REDIRECT:' + url)
  },
}))
vi.mock('@/server/auth/auth', () => ({ getAuth: () => ({ api: { getSession: async () => session } }) }))
// `cache` do React memoriza por requisição; aqui cada chamada precisa ser independente.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), cache: <T>(fn: T) => fn }))

const { resolveActor, requireActor, requireActorForAction, getActor } = await import('@/server/auth/get-actor')

beforeEach(async () => {
  await resetDb()
  headerMap = {}
  session = null
})

describe('resolveActor / requireActor', () => {
  it('sem sessão → unauthenticated; requireActor redireciona para /login', async () => {
    expect(await resolveActor()).toEqual({ status: 'unauthenticated' })
    await expect(requireActor()).rejects.toThrow('REDIRECT:/login')
    expect(await getActor()).toBeNull()
  })

  it('sessão sem perfil → no_profile; redirect com error=not_invited', async () => {
    session = { user: { id: 'auth-ghost' } }
    expect(await resolveActor()).toEqual({ status: 'no_profile' })
    await expect(requireActor()).rejects.toThrow('REDIRECT:/login?error=not_invited')
  })

  it('perfil desativado → redirect error=profile_deactivated e action rejeita unauthenticated', async () => {
    const p = await profile({ status: 'deactivated', authUserId: 'auth-off' })
    session = { user: { id: 'auth-off' } }
    expect(await resolveActor()).toEqual({ status: 'deactivated' })
    await expect(requireActor()).rejects.toThrow('REDIRECT:/login?error=profile_deactivated')
    await expect(requireActorForAction()).rejects.toMatchObject({ code: 'unauthenticated' })
    expect(p.status).toBe('deactivated')
  })

  it('perfil ativo → actor com dados do banco, origem screen', async () => {
    const b = await bu()
    const p = await profile({ role: 'bu_director', buIds: [b], authUserId: 'auth-ok' })
    session = { user: { id: 'auth-ok' } }
    const result = await resolveActor()
    expect(result).toMatchObject({
      status: 'ok',
      actor: { profileId: p.id, role: 'bu_director', buIds: [b], origin: 'screen', userId: 'auth-ok' },
    })
  })

  it('role alterado no banco entre duas chamadas → o actor reflete o banco', async () => {
    const p = await profile({ role: 'general_director', authUserId: 'auth-ok' })
    session = { user: { id: 'auth-ok' } }
    expect((await getActor())?.role).toBe('general_director')
    const conn = await getConnection()
    await userProfileModel(conn).updateOne({ _id: p.id }, { $set: { role: 'viewer' } })
    expect((await getActor())?.role).toBe('viewer')
  })

  it('x-request-id válido é reaproveitado; inválido gera outro', async () => {
    await profile({ authUserId: 'auth-ok' })
    session = { user: { id: 'auth-ok' } }
    headerMap = { 'x-request-id': 'req-abc-12345' }
    expect((await getActor())?.requestId).toBe('req-abc-12345')
    headerMap = { 'x-request-id': 'a b' }
    const id = (await getActor())?.requestId
    expect(id).not.toBe('a b')
    expect(id).toMatch(/^[0-9a-f-]{36}$/)
  })
})
