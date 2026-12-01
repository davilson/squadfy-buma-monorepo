import { beforeEach, describe, expect, it } from 'vitest'
import { costItemsService } from '@/server/services/cost-items'
import { actorFrom, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

const twelve = (v: number) => Array.from({ length: 12 }, () => v)
const gd = async () => actorFrom(await profile({ role: 'general_director', name: 'Ana S.' }))

describe('costItemsService', () => {
  it('cadastra itens e lista ferramentas antes de benefícios, sem preço no ano', async () => {
    const actor = await gd()
    await costItemsService.create(actor, { name: 'Caju', type: 'benefit' })
    await costItemsService.create(actor, { name: 'Slack', type: 'tool', vendor: 'Salesforce' })
    const view = await costItemsService.view(actor, { fiscalYear: 2027 })
    expect(view.items.map((i) => [i.name, i.type, i.monthly])).toEqual([
      ['Slack', 'tool', null],
      ['Caju', 'benefit', null],
    ])
  })

  it('salva preços (uma revisão por item) e copia o ano com reajuste', async () => {
    const actor = await gd()
    const figma = await costItemsService.create(actor, { name: 'Figma', type: 'tool' })
    await costItemsService.savePrices(actor, { fiscalYear: 2027, rows: [{ costItemId: figma, expectedRevision: 0, monthly: twelve(1_555) }] })
    const view = await costItemsService.view(actor, { fiscalYear: 2027 })
    expect(view.items[0]).toMatchObject({ monthly: twelve(1_555), meta: { revision: 1, savedBy: 'Ana S.' } })
    expect(await costItemsService.copyYear(actor, { fiscalYear: 2027, adjustBp: 600 })).toEqual({ created: 1 })
    expect((await costItemsService.view(actor, { fiscalYear: 2028 })).items[0]?.monthly).toEqual(twelve(1_648))
    await expect(costItemsService.copyYear(actor, { fiscalYear: 2027, adjustBp: null })).rejects.toMatchObject({ code: 'year_exists' })
  })

  it('conflito em qualquer item → nada grava', async () => {
    const actor = await gd()
    const a = await costItemsService.create(actor, { name: 'A', type: 'tool' })
    const b = await costItemsService.create(actor, { name: 'B', type: 'tool' })
    await costItemsService.savePrices(actor, { fiscalYear: 2027, rows: [{ costItemId: b, expectedRevision: 0, monthly: twelve(1) }] })
    await expect(
      costItemsService.savePrices(actor, {
        fiscalYear: 2027,
        rows: [
          { costItemId: a, expectedRevision: 0, monthly: twelve(2) },
          { costItemId: b, expectedRevision: 0, monthly: twelve(2) },
        ],
      }),
    ).rejects.toMatchObject({ code: 'conflict' })
    expect((await costItemsService.view(actor, { fiscalYear: 2027 })).items.find((i) => i.id === a)?.monthly).toBeNull()
  })

  it('arquivado some da lista do ano sem preço e não bloqueia', async () => {
    const actor = await gd()
    const id = await costItemsService.create(actor, { name: 'Velho', type: 'tool' })
    await costItemsService.archive(actor, { id, version: 0 })
    expect((await costItemsService.view(actor, { fiscalYear: 2027 })).items).toEqual([])
  })
})
