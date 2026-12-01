import { beforeEach, describe, expect, it } from 'vitest'
import { providersService } from '@/server/services/providers'
import { actorFrom, bu, costWorld, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

/**
 * Regra crítica 4: valor de contrato e custo individual NUNCA saem do servidor sem
 * `person.salary.view` na BU — nem como campo vazio. Gestor tem registry.view (própria BU) sem salário.
 */
describe('prestador: contrato não vaza', () => {
  async function world() {
    const heineken = await bu('Heineken')
    const other = await bu('Varejo')
    const gd = actorFrom(await profile({ role: 'general_director' }))
    const { providerId } = await costWorld({ buId: heineken, actor: gd, contract: 987_654 })
    return { heineken, other, providerId }
  }

  it('Gestor (vê cadastros, não vê salário): sem `cost`, sem `contract`, sem total, sem histórico', async () => {
    const { heineken, providerId } = await world()
    const mgr = actorFrom(await profile({ role: 'manager', buIds: [heineken] }))
    const list = await providersService.list(mgr, { fiscalYear: 2027 })
    expect(list.providers).toHaveLength(1)
    expect(list.providers[0]).not.toHaveProperty('cost')
    expect(list.totalMonthly).toBeNull()
    expect(list.canSeeCosts).toBe(false)
    const detail = await providersService.get(mgr, { id: providerId, fiscalYear: 2027 })
    expect(detail).not.toHaveProperty('cost')
    expect(detail.plan).not.toHaveProperty('contract')
    expect(detail.canEdit).toBe(false)
    expect(JSON.stringify({ list, detail })).not.toContain('987654')
    await expect(providersService.history(mgr, { id: providerId, fiscalYear: 2027 })).rejects.toMatchObject({ code: 'forbidden' })
    await expect(providersService.copyYear(mgr, { id: providerId, fiscalYear: 2027 })).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('Diretor da BU vê o contrato dos prestadores da PRÓPRIA BU', async () => {
    const { heineken, providerId } = await world()
    const bud = actorFrom(await profile({ role: 'bu_director', buIds: [heineken] }))
    const detail = await providersService.get(bud, { id: providerId, fiscalYear: 2027 })
    expect(detail.plan?.contract?.[0]).toBe(987_654)
    expect(detail.canEdit).toBe(true)
  })

  it('Diretor de OUTRA BU: prestador "não existe" (not_found, igual a id inexistente)', async () => {
    const { other, providerId } = await world()
    const bud = actorFrom(await profile({ role: 'bu_director', buIds: [other] }))
    const real = await providersService.get(bud, { id: providerId, fiscalYear: 2027 }).catch((e: unknown) => e)
    const ghost = await providersService.get(bud, { id: '0000000000000000000000ff', fiscalYear: 2027 }).catch((e: unknown) => e)
    expect(real).toMatchObject({ code: 'not_found' })
    expect(ghost).toMatchObject({ code: 'not_found' })
    expect((await providersService.list(bud, { fiscalYear: 2027 })).providers).toEqual([])
  })

  it('Leitura não vê cadastros', async () => {
    const { heineken } = await world()
    const viewer = actorFrom(await profile({ role: 'viewer', buIds: [heineken] }))
    await expect(providersService.list(viewer, { fiscalYear: 2027 })).rejects.toMatchObject({ code: 'forbidden' })
  })
})
