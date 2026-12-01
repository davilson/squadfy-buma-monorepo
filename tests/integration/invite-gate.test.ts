import { beforeEach, describe, expect, it } from 'vitest'
import { assertMayCreateAuthUser } from '@/server/auth/invite-gate'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

describe('invite gate (user.create.before)', () => {
  it('recusa domínio errado mesmo com convite', async () => {
    await profile({ email: 'ana@gmail.com', status: 'invited' })
    await expect(assertMayCreateAuthUser({ email: 'ana@gmail.com', emailVerified: true })).rejects.toMatchObject({
      code: 'email_domain_not_allowed',
    })
  })

  it('recusa subdomínio que imita o domínio', async () => {
    await expect(assertMayCreateAuthUser({ email: 'ana@x.squadfy.com.br', emailVerified: true })).rejects.toMatchObject({
      code: 'email_domain_not_allowed',
    })
  })

  it('recusa e-mail não verificado', async () => {
    await profile({ email: 'ana@squadfy.com.br', status: 'invited' })
    await expect(assertMayCreateAuthUser({ email: 'ana@squadfy.com.br', emailVerified: false })).rejects.toMatchObject({
      code: 'email_domain_not_allowed',
    })
  })

  it('recusa quem não tem convite', async () => {
    await expect(assertMayCreateAuthUser({ email: 'ana@squadfy.com.br', emailVerified: true })).rejects.toMatchObject({
      code: 'not_invited',
    })
  })

  it('recusa perfil desativado', async () => {
    await profile({ email: 'ana@squadfy.com.br', status: 'deactivated' })
    await expect(assertMayCreateAuthUser({ email: 'ana@squadfy.com.br', emailVerified: true })).rejects.toMatchObject({
      code: 'profile_deactivated',
    })
  })

  it('aceita convite válido, com qualquer caixa no e-mail', async () => {
    await profile({ email: 'ana@squadfy.com.br', status: 'invited' })
    await expect(assertMayCreateAuthUser({ email: 'Ana@Squadfy.com.br', emailVerified: true })).resolves.toBeUndefined()
  })
})

describe('Better Auth: hooks ligados ao gate', () => {
  it('instancia com a configuração real e recusa criação sem convite com o código do domínio', async () => {
    const { buildAuthOptions, getAuth } = await import('@/server/auth/auth')
    expect(() => getAuth()).not.toThrow()
    const before = buildAuthOptions().databaseHooks?.user?.create?.before
    expect(before).toBeTypeOf('function')
    const user = { id: 'u1', email: 'ninguem@squadfy.com.br', emailVerified: true, name: 'X', createdAt: new Date(), updatedAt: new Date() }
    await expect(before!(user, null)).rejects.toMatchObject({ body: expect.objectContaining({ code: 'not_invited' }) })
    await profile({ email: 'ninguem@squadfy.com.br', status: 'invited' })
    await expect(before!(user, null)).resolves.toBeUndefined()
  })

  it('telemetria desligada e sem cache de sessão em cookie', async () => {
    const { buildAuthOptions } = await import('@/server/auth/auth')
    const opts = buildAuthOptions()
    expect(opts.telemetry?.enabled).toBe(false)
    expect(opts.session?.cookieCache?.enabled).toBe(false)
    expect(opts.emailAndPassword?.enabled).toBe(false)
  })
})

describe('Better Auth: hook session.create.before', () => {
  type AuthUser = { id: string; email: string; name: string | null }
  const sessionBefore = async (user: AuthUser | null, requestId?: string) => {
    const { buildAuthOptions } = await import('@/server/auth/auth')
    const hook = buildAuthOptions().databaseHooks?.session?.create?.before
    if (!hook) throw new Error('hook ausente')
    const ctx = {
      context: { internalAdapter: { findUserById: async () => user } },
      request: new Request('http://x', { headers: requestId === undefined ? {} : { 'x-request-id': requestId } }),
    }
    return hook({ userId: user?.id ?? 'ghost' } as never, ctx as never)
  }
  const ana: AuthUser = { id: 'auth-ana', email: 'ana@squadfy.com.br', name: 'Ana' }
  const activateEvents = async () => (await auditEventsRepo.list({ limit: 10 })).items.filter((e) => e.action === 'user.activate')

  it('perfil desativado → rejeita com code profile_deactivated', async () => {
    await profile({ email: ana.email, status: 'deactivated', authUserId: ana.id })
    await expect(sessionBefore(ana)).rejects.toMatchObject({ body: expect.objectContaining({ code: 'profile_deactivated' }) })
  })

  it('findUserById → null → rejeita com code internal_error', async () => {
    await expect(sessionBefore(null)).rejects.toMatchObject({ body: expect.objectContaining({ code: 'internal_error' }) })
  })

  it('convite válido resolve e o evento carrega o x-request-id recebido', async () => {
    await profile({ email: ana.email, status: 'invited' })
    await expect(sessionBefore(ana, 'req-abc-12345')).resolves.toBeUndefined()
    const [event] = await activateEvents()
    expect(event).toMatchObject({ requestId: 'req-abc-12345' })
  })

  it('x-request-id malformado ("a b") é trocado por um UUID', async () => {
    await profile({ email: ana.email, status: 'invited' })
    await sessionBefore(ana, 'a b')
    const [event] = await activateEvents()
    expect(event?.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
  })
})
