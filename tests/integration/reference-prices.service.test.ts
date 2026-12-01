import { beforeEach, describe, expect, it } from 'vitest'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { positionsService } from '@/server/services/positions'
import { referencePricesService } from '@/server/services/reference-prices'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

const twelve = (v: number) => Array.from({ length: 12 }, () => v)

async function world() {
  const gd = actorFrom(await profile({ role: 'general_director', name: 'Ana S.' }))
  const dev = await positionsService.create(gd, { name: 'Dev', level: 'mid' })
  const qa = await positionsService.create(gd, { name: 'QA', level: 'mid' })
  return { gd, dev, qa }
}

describe('referencePricesService', () => {
  it('ano vazio: linhas dos cargos ativos sem preço; canEdit só para a Diretoria geral', async () => {
    const { gd } = await world()
    const view = await referencePricesService.view(gd, { fiscalYear: 2027 })
    expect(view.meta).toBeNull()
    expect(view.rows.map((r) => [r.name, r.monthly])).toEqual([
      ['Dev', null],
      ['QA', null],
    ])
    expect(view.canEdit).toBe(true)
    expect(view.hasPositions).toBe(true)
  })

  it('salva a tabela inteira como UMA revisão e audita', async () => {
    const { gd, dev, qa } = await world()
    const r1 = await referencePricesService.save(gd, {
      fiscalYear: 2027,
      expectedRevision: 0,
      lines: [
        { positionId: dev.id, monthly: twelve(2_400_000) },
        { positionId: qa.id, monthly: twelve(1_900_000) },
      ],
    })
    expect(r1.revision).toBe(1)
    const view = await referencePricesService.view(gd, { fiscalYear: 2027 })
    expect(view.meta).toMatchObject({ revision: 1, savedBy: 'Ana S.' })
    expect(view.rows[0]?.monthly?.[0]).toBe(2_400_000)
    const { items } = await auditEventsRepo.list({ limit: 5 })
    expect(items.filter((e) => e.action.startsWith('reference_price')).map((e) => e.action)).toEqual(['reference_price.save'])
  })

  it('conflito de revisão devolve quem salvou', async () => {
    const { gd, dev } = await world()
    const lines = [{ positionId: dev.id, monthly: twelve(1) }]
    await referencePricesService.save(gd, { fiscalYear: 2027, expectedRevision: 0, lines })
    await expect(referencePricesService.save(gd, { fiscalYear: 2027, expectedRevision: 0, lines })).rejects.toMatchObject({
      code: 'conflict',
      details: { savedBy: 'Ana S.' },
    })
  })

  it('cópia com reajuste de 6% arredonda por célula e marca a origem', async () => {
    const { gd, dev } = await world()
    await referencePricesService.save(gd, { fiscalYear: 2027, expectedRevision: 0, lines: [{ positionId: dev.id, monthly: twelve(1_555) }] })
    await referencePricesService.copyYear(gd, { fiscalYear: 2027, adjustBp: 600 })
    const next = await referencePricesService.view(gd, { fiscalYear: 2028 })
    expect(next.rows[0]?.monthly?.every((v) => v === 1_648)).toBe(true)
    expect(next.copiedFrom).toEqual({ year: 2027, adjustBp: 600 })
    expect(next.years).toEqual([2027, 2028])
    await expect(referencePricesService.copyYear(gd, { fiscalYear: 2027, adjustBp: null })).rejects.toMatchObject({ code: 'year_exists' })
  })

  it('histórico traz as linhas com rótulo cargo · nível', async () => {
    const { gd, dev } = await world()
    await referencePricesService.save(gd, { fiscalYear: 2027, expectedRevision: 0, lines: [{ positionId: dev.id, monthly: twelve(1) }] })
    await referencePricesService.save(gd, { fiscalYear: 2027, expectedRevision: 1, lines: [{ positionId: dev.id, monthly: twelve(2) }] })
    const h = await referencePricesService.history(gd, { fiscalYear: 2027 })
    expect(h.map((r) => [r.revision, r.payload.lines[0]?.label, r.payload.lines[0]?.monthly[0]])).toEqual([
      [2, 'Dev · Pleno', 2],
      [1, 'Dev · Pleno', 1],
    ])
  })

  it('Diretor da BU lê, mas não salva nem copia', async () => {
    const { dev } = await world()
    const heineken = await bu('Heineken')
    const bud = actorFrom(await profile({ role: 'bu_director', buIds: [heineken] }))
    expect((await referencePricesService.view(bud, { fiscalYear: 2027 })).canEdit).toBe(false)
    await expect(
      referencePricesService.save(bud, { fiscalYear: 2027, expectedRevision: 0, lines: [{ positionId: dev.id, monthly: twelve(1) }] }),
    ).rejects.toMatchObject({ code: 'forbidden' })
    await expect(referencePricesService.copyYear(bud, { fiscalYear: 2027, adjustBp: null })).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('cargo inexistente → not_found; cargo repetido → validation (Zod)', async () => {
    const { gd, dev } = await world()
    await expect(
      referencePricesService.save(gd, { fiscalYear: 2027, expectedRevision: 0, lines: [{ positionId: '0000000000000000000000ff', monthly: twelve(1) }] }),
    ).rejects.toMatchObject({ code: 'not_found' })
    await expect(
      referencePricesService.save(gd, {
        fiscalYear: 2027,
        expectedRevision: 0,
        lines: [
          { positionId: dev.id, monthly: twelve(1) },
          { positionId: dev.id, monthly: twelve(2) },
        ],
      }),
    ).rejects.toMatchObject({ name: 'ZodError' })
  })
})
