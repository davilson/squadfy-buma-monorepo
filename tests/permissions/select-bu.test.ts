import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DomainError } from '@/domain/shared/errors'
import type { Actor } from '@/server/auth/actor'
import { getConnection } from '@/server/db/connection'
import { businessUnitModel } from '@/server/db/models/business-unit'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

let current: Actor | null = null
const set = vi.fn()
vi.mock('@/server/auth/get-actor', () => ({
  requireActorForAction: async () => {
    if (!current) throw new DomainError('unauthenticated', 'no actor')
    return current
  },
}))
vi.mock('next/headers', () => ({ cookies: async () => ({ set }) }))

const { selectBu } = await import('@/app/(app)/actions')

beforeEach(async () => {
  await resetDb()
  current = null
  set.mockClear()
})

describe('selectBu', () => {
  it('Diretor da BU escolhendo a própria BU → ok e cookie httpOnly/lax', async () => {
    const mine = await bu('Minha')
    current = actorFrom(await profile({ role: 'bu_director', buIds: [mine] }))
    expect(await selectBu(mine)).toEqual({ ok: true, data: undefined })
    expect(set).toHaveBeenCalledTimes(1)
    expect(set).toHaveBeenCalledWith('buma_bu', mine, expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }))
  })

  it('BU de outra pessoa → forbidden, sem cookie', async () => {
    const mine = await bu('Minha')
    const other = await bu('Outra')
    current = actorFrom(await profile({ role: 'bu_director', buIds: [mine] }))
    expect(await selectBu(other)).toMatchObject({ ok: false, code: 'forbidden' })
    expect(set).not.toHaveBeenCalled()
  })

  it('BU arquivada → forbidden', async () => {
    const mine = await bu('Minha')
    const conn = await getConnection()
    await businessUnitModel(conn).updateOne({ _id: mine }, { $set: { archivedAt: new Date() } })
    current = actorFrom(await profile({ role: 'bu_director', buIds: [mine] }))
    expect(await selectBu(mine)).toMatchObject({ ok: false, code: 'forbidden' })
    expect(set).not.toHaveBeenCalled()
  })

  it("id inválido 'xyz' → validation_error", async () => {
    current = actorFrom(await profile({ role: 'general_director' }))
    expect(await selectBu('xyz')).toMatchObject({ ok: false, code: 'validation_error' })
    expect(set).not.toHaveBeenCalled()
  })

  it('sem actor → unauthenticated', async () => {
    const b = await bu()
    expect(await selectBu(b)).toMatchObject({ ok: false, code: 'unauthenticated' })
    expect(set).not.toHaveBeenCalled()
  })

  it('Diretoria geral com qualquer BU ativa → ok', async () => {
    const b = await bu('Qualquer')
    current = actorFrom(await profile({ role: 'general_director' }))
    expect(await selectBu(b)).toMatchObject({ ok: true })
    expect(set).toHaveBeenCalledWith('buma_bu', b, expect.anything())
  })

  it('forbidden para BU existente de outra pessoa é idêntico ao de id inexistente', async () => {
    const mine = await bu('Minha')
    const other = await bu('Outra')
    current = actorFrom(await profile({ role: 'bu_director', buIds: [mine] }))
    const real = await selectBu(other)
    const ghost = await selectBu('0000000000000000000000ff')
    expect(real).toEqual(ghost)
    expect(real).toMatchObject({ ok: false, code: 'forbidden' })
  })
})
