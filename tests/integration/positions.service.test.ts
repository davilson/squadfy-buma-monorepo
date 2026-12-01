import { beforeEach, describe, expect, it } from 'vitest'
import { positionsService } from '@/server/services/positions'
import { actorFrom, bu, profile, providerDoc, resetDb } from '../setup/factories'

beforeEach(resetDb)

const gd = async () => actorFrom(await profile({ role: 'general_director' }))

describe('positionsService', () => {
  it('cria cargo + nível e lista em ordem de nome e nível', async () => {
    const actor = await gd()
    await positionsService.create(actor, { name: 'Eng. de dados', level: 'senior' })
    await positionsService.create(actor, { name: 'Eng. de dados', level: 'mid' })
    await positionsService.create(actor, { name: 'Analista de BI', level: 'mid' })
    const { positions, canEdit } = await positionsService.list(actor)
    expect(positions.map((p) => `${p.name}/${p.level}`)).toEqual(['Analista de BI/mid', 'Eng. de dados/mid', 'Eng. de dados/senior'])
    expect(canEdit).toBe(true)
  })

  it('mesmo cargo + nível (ignorando acento e caixa) → duplicate_position', async () => {
    const actor = await gd()
    await positionsService.create(actor, { name: 'Eng. de Dados', level: 'mid' })
    await expect(positionsService.create(actor, { name: '  eng. de dados ', level: 'mid' })).rejects.toMatchObject({ code: 'duplicate_position' })
  })

  it('arquivado libera o nome para um novo cargo igual', async () => {
    const actor = await gd()
    const p = await positionsService.create(actor, { name: 'QA', level: 'mid' })
    await positionsService.archive(actor, { id: p.id, version: p.version })
    await expect(positionsService.create(actor, { name: 'QA', level: 'mid' })).resolves.toMatchObject({ name: 'QA' })
  })

  it('arquivar com prestador ativo no cargo → archive_blocked', async () => {
    const actor = await gd()
    const heineken = await bu('Heineken')
    const p = await positionsService.create(actor, { name: 'QA', level: 'mid' })
    await providerDoc({ buId: heineken, positionId: p.id })
    await expect(positionsService.archive(actor, { id: p.id, version: p.version })).rejects.toMatchObject({ code: 'archive_blocked' })
    const { positions } = await positionsService.list(actor)
    expect(positions[0]).toMatchObject({ activeProviders: 1, archived: false })
  })

  it('Diretor da BU edita o catálogo global; Gestor só lê; Leitura não vê', async () => {
    const heineken = await bu('Heineken')
    const bud = actorFrom(await profile({ role: 'bu_director', buIds: [heineken] }))
    await expect(positionsService.create(bud, { name: 'Dev', level: 'mid' })).resolves.toBeTruthy()
    const mgr = actorFrom(await profile({ role: 'manager', buIds: [heineken] }))
    expect((await positionsService.list(mgr)).canEdit).toBe(false)
    await expect(positionsService.create(mgr, { name: 'Dev', level: 'senior' })).rejects.toMatchObject({ code: 'forbidden' })
    const viewer = actorFrom(await profile({ role: 'viewer', buIds: [heineken] }))
    await expect(positionsService.list(viewer)).rejects.toMatchObject({ code: 'forbidden' })
  })
})
