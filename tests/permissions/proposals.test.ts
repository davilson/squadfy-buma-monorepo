import { beforeEach, describe, expect, it } from 'vitest'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { proposalScenariosService } from '@/server/services/proposal-scenarios'
import { proposalWorkflowService as wf } from '@/server/services/proposal-workflow'
import { proposalsService } from '@/server/services/proposals'
import { referencePricesService } from '@/server/services/reference-prices'
import { bu, fakeActor, resetDb } from '../setup/factories'
import { proposalInput, proposalWorld, savePrimary, squadAndInfra } from '../setup/proposals'

beforeEach(resetDb)

/**
 * Proposta com pessoa nomeada e preço de referência alto (R$ 30.000/mês): o item fica "abaixo da
 * referência" — alerta que é dado derivado de salário (context regra 11).
 */
async function worldWithReference() {
  const w = await proposalWorld()
  await referencePricesService.save(w.gd, {
    fiscalYear: 2027,
    expectedRevision: 0,
    lines: [{ positionId: w.cost.position.id, monthly: Array(12).fill(3_000_000) }],
  })
  await savePrimary(w.director, w.proposalId, squadAndInfra(w.cost.providerId, w.cost.position.id))
  return w
}

describe('propostas · perfil × ação', () => {
  it('Diretor da BU vê, edita e aprova só na própria BU; Diretoria geral vê e edita mas não aprova', async () => {
    const w = await proposalWorld()
    const outra = await bu('Varejo')
    const otherDirector = fakeActor('bu_director', [outra])
    await expect(proposalsService.get(otherDirector, w.proposalId)).rejects.toMatchObject({ code: 'forbidden' })
    await expect(proposalsService.create(otherDirector, proposalInput(w.heineken, w.clientId))).rejects.toMatchObject({ code: 'forbidden' })

    const gdView = await proposalsService.get(w.gd, w.proposalId)
    expect(gdView.permissions).toMatchObject({ canEdit: true, canApprove: false, canSetOutcome: true, canSeeCosts: true })
    const dirView = await proposalsService.get(w.director, w.proposalId)
    expect(dirView.permissions).toMatchObject({ canEdit: true, canApprove: true, canSetOutcome: true, canSeeCosts: true })
  })

  it('Leitura vê a proposta da BU, sem editar nem decidir', async () => {
    const w = await proposalWorld()
    const viewer = fakeActor('viewer', [w.heineken])
    const d = await proposalsService.get(viewer, w.proposalId)
    expect(d.permissions).toMatchObject({ canEdit: false, canApprove: false, canSetOutcome: false, canSeeCosts: false })
    await expect(wf.submit(viewer, { id: w.proposalId, expectedVersion: d.version })).rejects.toMatchObject({ code: 'forbidden' })
    await expect(
      proposalScenariosService.simulate(viewer, { proposalId: w.proposalId, components: [] }),
    ).rejects.toMatchObject({ code: 'forbidden' })
  })
})

describe('propostas · custo de pessoa não sai do servidor sem person.salary.view', () => {
  it('com permissão: custo por pessoa, custo por ano e alerta de referência presentes', async () => {
    const w = await worldWithReference()
    const item = (await proposalsService.get(w.director, w.proposalId)).scenarios[0]?.components[0]?.items[0]
    expect(item?.costCents).toBe(13_920_000)
    expect(item?.monthlyByYear).toEqual([{ year: 2027, sourceYear: 2027, monthlyCents: 1_160_000 }])
    expect(item?.referenceAlert).toMatchObject({ referenceCents: 3_000_000 })
  })

  it('sem permissão (Gestor, Leitura): nem custo por pessoa, nem alerta de referência — no detalhe e na comparação', async () => {
    const w = await worldWithReference()
    for (const role of ['manager', 'viewer'] as const) {
      const actor = fakeActor(role, [w.heineken])
      const d = await proposalsService.get(actor, w.proposalId)
      const cmp = await proposalScenariosService.compare(actor, w.proposalId)
      for (const scenario of [...d.scenarios, ...cmp.scenarios]) {
        const json = JSON.stringify(scenario)
        for (const item of scenario.components.flatMap((c) => c.items)) expect(item.costCents).toBeUndefined()
        expect(json).not.toContain('monthlyByYear')
        expect(json).not.toContain('referenceAlert')
        expect(json).not.toContain('1160000')
        expect(scenario.summary?.alerts.some((a) => a.code === 'below_reference')).toBe(false)
        // Agregados continuam. Com uma só pessoa no Squad, o agregado = custo dela: risco aceito
        // (design.md, Nota 3) porque Gestor/Leitura não são atribuíveis no MVP. Regra de agregação
        // mínima antes de habilitá-los.
        expect(scenario.summary?.totals.grossCents).toBeGreaterThan(0)
      }
    }
  })

  it('versão congelada: o snapshot (com custo por pessoa) também não vaza', async () => {
    const w = await worldWithReference()
    await wf.submit(w.director, { id: w.proposalId, expectedVersion: (await proposalsService.get(w.director, w.proposalId)).version })
    const json = JSON.stringify(await proposalsService.get(fakeActor('viewer', [w.heineken]), w.proposalId))
    expect(json).not.toContain('1160000')
    expect(json).not.toContain('referenceAlert')
    expect(json).not.toContain('snapshot')
  })

  it('auditoria das propostas não contém custo por pessoa', async () => {
    const w = await worldWithReference()
    await wf.submit(w.director, { id: w.proposalId, expectedVersion: (await proposalsService.get(w.director, w.proposalId)).version })
    const { items } = await auditEventsRepo.list({ limit: 50 })
    const proposalEvents = items.filter((e) => e.action.startsWith('proposal.'))
    expect(proposalEvents.length).toBeGreaterThanOrEqual(3)
    for (const e of proposalEvents) {
      expect(JSON.stringify(e)).not.toContain('1160000')
      expect(JSON.stringify(e)).not.toContain('monthlyCents')
    }
  })
})
