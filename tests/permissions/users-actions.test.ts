import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ROLES, type Role } from '@/domain/access/roles'
import { DomainError } from '@/domain/shared/errors'
import type { Actor } from '@/server/auth/actor'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { userProfilesRepo } from '@/server/repositories/user-profiles'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

// O actor viria da sessão (next/headers). Aqui cada teste define quem está agindo.
let current: Actor | null = null
vi.mock('@/server/auth/get-actor', () => ({
  requireActorForAction: async () => {
    if (!current) throw new DomainError('unauthenticated', 'no actor')
    return current
  },
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

const { inviteUser, updateUserAccess, deactivateUser, reactivateUser } = await import('@/app/(app)/usuarios/actions')

beforeEach(async () => {
  await resetDb()
  current = null
})

async function world(role: Role) {
  const mine = await bu('Minha')
  const target = await profile({ role: 'bu_director', buIds: [mine], email: 'alvo@squadfy.com.br' })
  await profile({ role: 'general_director', email: 'dg-extra@squadfy.com.br' })
  const me = await profile({ role, buIds: role === 'general_director' ? [] : [mine] })
  current = actorFrom(me)
  return { mine, target }
}

const ATTEMPTS = {
  inviteUser: ({ mine }: { mine: string }) => inviteUser({ email: 'novo@squadfy.com.br', role: 'bu_director', buIds: [mine] }),
  updateUserAccess: ({ mine, target }: { mine: string; target: { id: string; version: number } }) =>
    updateUserAccess({ id: target.id, version: target.version, role: 'bu_director', buIds: [mine] }),
  deactivateUser: ({ target }: { target: { id: string; version: number } }) => deactivateUser({ id: target.id, version: target.version }),
  reactivateUser: ({ target }: { target: { id: string; version: number } }) => reactivateUser({ id: target.id, version: target.version }),
}

describe('Server Actions de usuários × perfil', () => {
  for (const role of ROLES) {
    for (const [name, attempt] of Object.entries(ATTEMPTS)) {
      const allowed = role === 'general_director'
      it(`${role} · ${name} → ${allowed ? 'permitido' : 'forbidden'}`, async () => {
        const w = await world(role)
        const before = await userProfilesRepo.findById(w.target.id)
        const result = await attempt(w as never)
        if (!allowed) {
          expect(result).toEqual({ ok: false, code: 'forbidden', message: 'Você não tem permissão para fazer isso.' })
          expect(await userProfilesRepo.findById(w.target.id)).toEqual(before)
          expect((await auditEventsRepo.list({ limit: 5 })).items).toHaveLength(0)
        } else if (name === 'reactivateUser') {
          // Alvo está ativo: a permissão passa e a regra de transição responde.
          expect(result).toMatchObject({ ok: false, code: 'invalid_transition' })
        } else {
          expect(result).toMatchObject({ ok: true })
        }
      })
    }
  }

  it('sem sessão → unauthenticated, sem tocar no banco', async () => {
    const result = await inviteUser({ email: 'x@squadfy.com.br', role: 'general_director', buIds: [] })
    expect(result).toMatchObject({ ok: false, code: 'unauthenticated' })
  })

  it('forbidden é idêntico para id existente e inexistente (não revela existência)', async () => {
    const w = await world('bu_director')
    const real = await deactivateUser({ id: w.target.id, version: w.target.version })
    const ghost = await deactivateUser({ id: '0000000000000000000000ff', version: 0 })
    expect(real).toEqual(ghost)
  })

  it('entrada inválida devolve validation_error com campo, sem detalhe interno', async () => {
    await world('general_director')
    const result = await inviteUser({ email: 'não-é-email', role: 'general_director', buIds: [] })
    expect(result).toMatchObject({ ok: false, code: 'validation_error', fieldErrors: { email: expect.any(String) } })
  })

  it('erro inesperado vira internal_error genérico', async () => {
    await world('general_director')
    const spy = vi.spyOn(userProfilesRepo, 'list').mockRejectedValueOnce(new Error('mongo exploded: secret detail'))
    const { usersService } = await import('@/server/services/users')
    const { runAction } = await import('@/app/(app)/_lib/run-action')
    const result = await runAction((a) => usersService.list(a))
    expect(result).toEqual({ ok: false, code: 'internal_error', message: expect.not.stringContaining('secret') })
    spy.mockRestore()
  })
})
