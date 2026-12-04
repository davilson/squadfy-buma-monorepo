import { beforeEach, describe, expect, it } from 'vitest'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { pricingDefaultsService, type SavePricingDefaultsInput } from '@/server/services/pricing-defaults'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

const gd = async () => actorFrom(await profile({ role: 'general_director' }))
const director = async () => actorFrom(await profile({ role: 'bu_director', buIds: [await bu('Heineken')] }))

const input = (fiscalYear: number, expectedRevision = 0, over: Partial<SavePricingDefaultsInput> = {}): SavePricingDefaultsInput => ({
  fiscalYear,
  expectedRevision,
  taxRateBp: 2_000,
  markupBp: { squad: 5_000, infra: 3_000, licenses: 2_000, vendors: 2_500, media_other: 1_000 },
  ...over,
})

describe('pricingDefaultsService', () => {
  it('ano sem padrões: plan null e nada herdado; Diretoria geral edita', async () => {
    const view = await pricingDefaultsService.get(await gd(), { fiscalYear: 2027 })
    expect(view).toMatchObject({ plan: null, years: [], inheritedFrom: null, canEdit: true })
  })

  it('salva revisão 1 com margem equivalente e auditoria na transação', async () => {
    const actor = await gd()
    const saved = await pricingDefaultsService.save(actor, input(2027))
    expect(saved.meta.revision).toBe(1)
    expect(saved.taxRateBp).toBe(2_000)
    expect(saved.markups.find((m) => m.kind === 'squad')).toEqual({ kind: 'squad', markupBp: 5_000, equivalentMarginBp: 3_333 })
    const { items } = await auditEventsRepo.list({ limit: 5 })
    expect(items.map((e) => e.action)).toEqual(['pricing_defaults.save'])
    expect(items[0]?.after).toMatchObject({ fiscalYear: 2027, revision: 1, taxRateBp: 2_000 })
  })

  it('revisão desatualizada → conflict com quem salvou', async () => {
    const actor = await gd()
    await pricingDefaultsService.save(actor, input(2027))
    await pricingDefaultsService.save(actor, input(2027, 1))
    await expect(pricingDefaultsService.save(actor, input(2027, 1))).rejects.toMatchObject({
      code: 'conflict',
      details: { savedAt: expect.any(String) },
    })
  })

  it('imposto de 100% é recusado na borda; markup negativo também', async () => {
    const actor = await gd()
    await expect(pricingDefaultsService.save(actor, input(2027, 0, { taxRateBp: 10_000 }))).rejects.toMatchObject({ name: 'ZodError' })
    await expect(
      pricingDefaultsService.save(actor, input(2027, 0, { markupBp: { squad: -1, infra: 0, licenses: 0, vendors: 0, media_other: 0 } })),
    ).rejects.toMatchObject({ name: 'ZodError' })
  })

  it('Diretor da BU vê mas não edita', async () => {
    const actor = await director()
    expect((await pricingDefaultsService.get(actor, { fiscalYear: 2027 })).canEdit).toBe(false)
    await expect(pricingDefaultsService.save(actor, input(2027))).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('copia o ano e não sobrescreve', async () => {
    const actor = await gd()
    await pricingDefaultsService.save(actor, input(2027))
    await pricingDefaultsService.copyYear(actor, { fiscalYear: 2027 })
    const next = await pricingDefaultsService.get(actor, { fiscalYear: 2028 })
    expect(next.plan?.taxRateBp).toBe(2_000)
    expect(next.years).toEqual([2027, 2028])
    await expect(pricingDefaultsService.copyYear(actor, { fiscalYear: 2027 })).rejects.toMatchObject({ code: 'year_exists' })
  })

  it('resolve: ano próprio, senão o último anterior, senão os valores iniciais (regra 8)', async () => {
    expect(await pricingDefaultsService.resolve(2027)).toMatchObject({ source: null, defaults: { taxRateBp: 2_000 } })
    await pricingDefaultsService.save(await gd(), input(2027, 0, { taxRateBp: 1_800 }))
    expect(await pricingDefaultsService.resolve(2029)).toMatchObject({ source: { fiscalYear: 2027, revision: 1 }, defaults: { taxRateBp: 1_800 } })
    expect(await pricingDefaultsService.resolve(2026)).toMatchObject({ source: null })
    expect((await pricingDefaultsService.get(await gd(), { fiscalYear: 2029 })).inheritedFrom).toBe(2027)
  })

  it('histórico da mais nova para a mais antiga', async () => {
    const actor = await gd()
    await pricingDefaultsService.save(actor, input(2027))
    await pricingDefaultsService.save(actor, input(2027, 1, { taxRateBp: 1_500 }))
    const h = await pricingDefaultsService.history(actor, { fiscalYear: 2027 })
    expect(h.map((r) => [r.revision, r.payload.taxRateBp])).toEqual([
      [2, 1_500],
      [1, 2_000],
    ])
  })
})
