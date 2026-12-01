import { beforeEach, describe, expect, it } from 'vitest'
import { PROVIDER_COST_REFERENCE as REF } from '../fixtures/reference/provider-cost'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { costItemsService } from '@/server/services/cost-items'
import { providersService } from '@/server/services/providers'
import { actorFrom, bu, costWorld, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

const twelve = (v: number) => Array.from({ length: 12 }, () => v)

describe('providersService — custo e plano', () => {
  it('caso de referência ponta a ponta: R$ 11.600,00/mês e R$ 72,50/h', async () => {
    const heineken = await bu('Heineken')
    const gd = actorFrom(await profile({ role: 'general_director' }))
    const { providerId } = await costWorld({ buId: heineken, actor: gd })
    const detail = await providersService.get(gd, { id: providerId, fiscalYear: 2027 })
    expect(detail.cost).toMatchObject(REF.expected)
    expect(detail.plan?.contract?.[0]).toBe(840_000)
    const list = await providersService.list(gd, { fiscalYear: 2027 })
    expect(list.providers[0]?.cost?.monthly).toBe(1_160_000)
    expect(list.totalMonthly).toBe(1_160_000)
  })

  it('auditoria do plano redige o contrato (regra 18)', async () => {
    const heineken = await bu('Heineken')
    const gd = actorFrom(await profile({ role: 'general_director' }))
    await costWorld({ buId: heineken, actor: gd, contract: 777_123 })
    const { items } = await auditEventsRepo.list({ limit: 20 })
    const plan = items.find((e) => e.action === 'provider_plan.save')
    expect(plan).toBeTruthy()
    expect(JSON.stringify(plan)).not.toContain('777123')
    expect(plan?.after).toMatchObject({ contract: '[redacted]', revision: 1 })
  })

  it('item sem preço no mês → item_not_priced; desligado: meses após o fim precisam ficar vazios', async () => {
    const heineken = await bu('Heineken')
    const gd = actorFrom(await profile({ role: 'general_director' }))
    const { providerId, position } = await costWorld({ buId: heineken, actor: gd })
    const figma = await costItemsService.create(gd, { name: 'Figma', type: 'tool' })
    await expect(
      providersService.savePlan(gd, { providerId, fiscalYear: 2027, expectedRevision: 1, contract: twelve(1), items: twelve(0).map(() => [figma]) }),
    ).rejects.toMatchObject({ code: 'item_not_priced' })

    const leaver = await providersService.create(gd, {
      name: 'Bruno',
      positionId: position.id,
      buId: heineken,
      status: 'offboarded',
      startDate: '2026-01-01',
      endDate: '2027-08-31',
    })
    const detail = await providersService.get(gd, { id: leaver, fiscalYear: 2027 })
    expect(detail.disabledMonths).toEqual([false, false, false, false, false, false, false, false, true, true, true, true])
    expect(detail.canCopy).toBe(false)
    await expect(
      providersService.savePlan(gd, { providerId: leaver, fiscalYear: 2027, expectedRevision: 0, contract: twelve(1), items: twelve(0).map(() => []) }),
    ).rejects.toMatchObject({ code: 'validation_error' })
  })

  it('copia o plano para N+1 (contrato e itens com preço no ano novo)', async () => {
    const heineken = await bu('Heineken')
    const gd = actorFrom(await profile({ role: 'general_director' }))
    const { providerId, tools } = await costWorld({ buId: heineken, actor: gd })
    // Só a ferramenta tem preço em 2028: o benefício fica de fora em todos os meses.
    await costItemsService.savePrices(gd, { fiscalYear: 2028, rows: [{ costItemId: tools, expectedRevision: 0, monthly: twelve(210_000) }] })
    expect(await providersService.copyYear(gd, { id: providerId, fiscalYear: 2027 })).toEqual({ droppedItemMonths: 12 })
    const next = await providersService.get(gd, { id: providerId, fiscalYear: 2028 })
    expect(next.plan?.items[0]).toEqual([tools])
    expect(next.plan?.contract?.[11]).toBe(840_000)
  })

  it('custo médio por cargo considera só ativos e só BUs com permissão de salário', async () => {
    const heineken = await bu('Heineken')
    const gd = actorFrom(await profile({ role: 'general_director' }))
    const { position } = await costWorld({ buId: heineken, actor: gd })
    const avg = await providersService.averageCostsByPosition(gd, { fiscalYear: 2027 })
    expect(avg?.[position.id]).toBe(1_160_000)
    const mgr = actorFrom(await profile({ role: 'manager', buIds: [heineken] }))
    expect(await providersService.averageCostsByPosition(mgr, { fiscalYear: 2027 })).toBeNull()
  })

  it('conflito de revisão do plano devolve quem salvou', async () => {
    const heineken = await bu('Heineken')
    const gd = actorFrom(await profile({ role: 'general_director', name: 'Ana S.' }))
    const { providerId } = await costWorld({ buId: heineken, actor: gd })
    await expect(
      providersService.savePlan(gd, { providerId, fiscalYear: 2027, expectedRevision: 0, contract: twelve(1), items: twelve(0).map(() => []) }),
    ).rejects.toMatchObject({ code: 'conflict', details: { savedBy: 'Ana S.' } })
  })
})
