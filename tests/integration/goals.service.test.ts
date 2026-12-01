import { beforeEach, describe, expect, it } from 'vitest'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { goalsService } from '@/server/services/goals'
import { actorFrom, bu, goalInput, profile, resetDb } from '../setup/factories'

beforeEach(resetDb)

async function gd() {
  return actorFrom(await profile({ role: 'general_director' }))
}

describe('goalsService', () => {
  it('ano sem metas: plan null, limites sugeridos e canEdit para a Diretoria geral', async () => {
    const heineken = await bu('Heineken')
    const view = await goalsService.get(await gd(), { buId: heineken, fiscalYear: 2027 })
    expect(view.plan).toBeNull()
    expect(view.defaults.margin).toEqual({ ok: 3500, warn: 3000 })
    expect(view.canEdit).toBe(true)
  })

  it('salva revisão 1 com auditoria na transação e receita anual = soma', async () => {
    const heineken = await bu('Heineken')
    const actor = await gd()
    const saved = await goalsService.save(actor, goalInput(heineken, 2027))
    expect(saved.meta.revision).toBe(1)
    expect(saved.annualRevenue).toBe(900_000_000)
    expect(saved.meta.savedBy).toBeTruthy()
    const { items } = await auditEventsRepo.list({ limit: 10 })
    expect(items.map((e) => e.action)).toEqual(['goal_plan.save'])
    expect(items[0]?.after).toMatchObject({ revision: 1, annualRevenue: 900_000_000 })
  })

  it('revisão desatualizada → conflict', async () => {
    const heineken = await bu('Heineken')
    const actor = await gd()
    await goalsService.save(actor, goalInput(heineken, 2027))
    await goalsService.save(actor, goalInput(heineken, 2027, 1))
    await expect(goalsService.save(actor, goalInput(heineken, 2027, 1))).rejects.toMatchObject({ code: 'conflict' })
  })

  it('limites inválidos → invalid_thresholds e nada é gravado', async () => {
    const heineken = await bu('Heineken')
    const actor = await gd()
    const bad = goalInput(heineken, 2027)
    bad.thresholds.margin = { ok: 3000, warn: 3500 }
    await expect(goalsService.save(actor, bad)).rejects.toMatchObject({ code: 'invalid_thresholds' })
    expect((await goalsService.get(actor, { buId: heineken, fiscalYear: 2027 })).plan).toBeNull()
  })

  it('valor em float é recusado na borda (Zod)', async () => {
    const heineken = await bu('Heineken')
    const bad = goalInput(heineken, 2027)
    bad.revenue[0] = 10.5
    await expect(goalsService.save(await gd(), bad)).rejects.toMatchObject({ name: 'ZodError' })
  })

  it('copia o ano: cria N+1 igual a N; não sobrescreve', async () => {
    const heineken = await bu('Heineken')
    const actor = await gd()
    await goalsService.save(actor, goalInput(heineken, 2027))
    await goalsService.copyYear(actor, { buId: heineken, fiscalYear: 2027 })
    const next = await goalsService.get(actor, { buId: heineken, fiscalYear: 2028 })
    expect(next.plan?.annualRevenue).toBe(900_000_000)
    expect(next.years).toEqual([2027, 2028])
    await expect(goalsService.copyYear(actor, { buId: heineken, fiscalYear: 2027 })).rejects.toMatchObject({ code: 'year_exists' })
  })

  it('histórico traz as revisões com autor, da mais nova para a mais antiga', async () => {
    const heineken = await bu('Heineken')
    const actor = await gd()
    await goalsService.save(actor, goalInput(heineken, 2027))
    await goalsService.save(actor, { ...goalInput(heineken, 2027, 1), marginTargetBp: 3600 })
    const history = await goalsService.history(actor, { buId: heineken, fiscalYear: 2027 })
    expect(history.map((h) => [h.revision, h.isCurrent, h.payload.marginTargetBp])).toEqual([
      [2, true, 3600],
      [1, false, 3500],
    ])
    expect(history[0]?.origin).toBe('screen')
  })

  it('Diretor da BU lê as metas da própria BU, mas não edita', async () => {
    const heineken = await bu('Heineken')
    await goalsService.save(await gd(), goalInput(heineken, 2027))
    const me = actorFrom(await profile({ role: 'bu_director', buIds: [heineken] }))
    const view = await goalsService.get(me, { buId: heineken, fiscalYear: 2027 })
    expect(view.plan?.meta.revision).toBe(1)
    expect(view.canEdit).toBe(false)
    await expect(goalsService.save(me, goalInput(heineken, 2027, 1))).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('Diretor da BU não lê metas de outra BU', async () => {
    const heineken = await bu('Heineken')
    const other = await bu('Varejo')
    const me = actorFrom(await profile({ role: 'bu_director', buIds: [heineken] }))
    await expect(goalsService.get(me, { buId: other, fiscalYear: 2027 })).rejects.toMatchObject({ code: 'forbidden' })
  })
})

describe('goalsService — conflito com autor', () => {
  it('revisão desatualizada devolve quem salvou e quando (sem dado sensível)', async () => {
    const heineken = await bu('Heineken')
    const ana = actorFrom(await profile({ role: 'general_director', name: 'Ana S.' }))
    await goalsService.save(ana, goalInput(heineken, 2027))
    const err = await goalsService.save(ana, goalInput(heineken, 2027, 0)).catch((e: unknown) => e)
    expect(err).toMatchObject({ code: 'conflict', details: { savedBy: 'Ana S.', savedAt: expect.any(String) } })
    const { toActionError } = await import('@/server/services/errors')
    expect(toActionError(err)).toMatchObject({ code: 'conflict', details: { savedBy: 'Ana S.' } })
  })
})
