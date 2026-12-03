import { beforeEach, describe, expect, it } from 'vitest'
import type { Actor } from '@/server/auth/actor'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { proposalScenariosService } from '@/server/services/proposal-scenarios'
import { proposalWorkflowService as wf } from '@/server/services/proposal-workflow'
import { proposalsService } from '@/server/services/proposals'
import { providersService } from '@/server/services/providers'
import { resetDb } from '../setup/factories'
import { clientFor, proposalInput, proposalWorld, savePrimary, squadAndInfra } from '../setup/proposals'

beforeEach(resetDb)

const ver = async (actor: Actor, id: string) => (await proposalsService.get(actor, id)).version

/** Proposta pronta para enviar: Squad + infra (margem 33,3%, abaixo da meta de 35%). */
async function ready() {
  const w = await proposalWorld()
  await savePrimary(w.director, w.proposalId, squadAndInfra(w.cost.providerId, w.cost.position.id))
  return w
}

describe('proposalWorkflowService · envio e congelamento', () => {
  it('bloqueios impedem o envio e nada é gravado (rollback)', async () => {
    const { director, proposalId } = await proposalWorld()
    const auditBefore = (await auditEventsRepo.list({ limit: 50 })).items.length
    await expect(wf.submit(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })).rejects.toMatchObject({
      code: 'submission_blocked',
      details: { blockers: ['no_cost'] },
    })
    const d = await proposalsService.get(director, proposalId)
    expect(d.status).toBe('draft')
    expect(d.currentVersion.frozenAt).toBeNull()
    expect((await auditEventsRepo.list({ limit: 50 })).items.length).toBe(auditBefore)
  })

  it('envio congela a versão; cenário não edita mais; número não muda quando o cadastro muda', async () => {
    const { director, gd, proposalId, cost } = await ready()
    await wf.submit(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })
    const d = await proposalsService.get(director, proposalId)
    expect(d.status).toBe('in_approval')
    expect(d.currentVersion.frozenAt).not.toBeNull()
    const gross = d.scenarios[0]?.summary?.totals.grossCents
    expect(gross).toBe(27_975_000)

    // Contrato da pessoa sobe depois do envio: a versão congelada mantém o número (ADR-008)
    await providersService.savePlan(gd, {
      providerId: cost.providerId,
      fiscalYear: 2027,
      expectedRevision: 1,
      contract: Array(12).fill(2_000_000),
      items: Array(12).fill([cost.tools, cost.perks]),
    })
    expect((await proposalsService.get(director, proposalId)).scenarios[0]?.summary?.totals.grossCents).toBe(gross)

    await expect(
      proposalScenariosService.save(director, {
        proposalId,
        versionId: d.currentVersion.id,
        expectedRev: d.currentVersion.rev,
        scenarioId: d.primaryScenarioId,
        components: [],
      }),
    ).rejects.toMatchObject({ code: 'invalid_transition' })

    const { items } = await auditEventsRepo.list({ limit: 20 })
    const submit = items.find((e) => e.action === 'proposal.submit')
    expect(submit).toMatchObject({ after: { status: 'in_approval', grossCents: 27_975_000, marginOnNetBp: 3_333 } })
    // A auditoria nunca leva o snapshot nem custo por pessoa (context regra 20)
    expect(JSON.stringify(submit)).not.toContain('monthlyCents')
    expect(JSON.stringify(submit)).not.toContain('1160000')
  })

  it('renovação com valor menor exige motivo; com motivo no envio, passa', async () => {
    const w = await proposalWorld()
    const r = await proposalsService.create(
      w.director,
      proposalInput(w.heineken, w.clientId, { title: 'MyBar 2028', renewal: { kind: 'manual', label: 'MyBar 2027', previousGrossCents: 50_000_000 } }),
    )
    await savePrimary(w.director, r.id, squadAndInfra(w.cost.providerId, w.cost.position.id))
    await expect(wf.submit(w.director, { id: r.id, expectedVersion: await ver(w.director, r.id) })).rejects.toMatchObject({
      details: { blockers: ['decrease_reason_missing'] },
    })
    await wf.submit(w.director, { id: r.id, expectedVersion: await ver(w.director, r.id), decreaseReason: 'Time menor' })
    const d = await proposalsService.get(w.director, r.id)
    expect(d.status).toBe('in_approval')
    expect(d.renewal).toMatchObject({ label: 'MyBar 2027', previousGrossCents: 50_000_000, deltaCents: 27_975_000 - 50_000_000 })
    expect(d.decreaseReason).toBe('Time menor')
  })
})

describe('proposalWorkflowService · aprovação', () => {
  it('abaixo da meta exige comentário; Diretoria geral não aprova', async () => {
    const { director, gd, proposalId } = await ready()
    await wf.submit(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })
    await expect(wf.approve(gd, { id: proposalId, expectedVersion: await ver(director, proposalId), comment: 'ok' })).rejects.toMatchObject({ code: 'forbidden' })
    await expect(wf.approve(director, { id: proposalId, expectedVersion: await ver(director, proposalId), comment: '  ' })).rejects.toMatchObject({ code: 'comment_required' })
    await wf.approve(director, { id: proposalId, expectedVersion: await ver(director, proposalId), comment: 'Cliente estratégico' })
    const d = await proposalsService.get(director, proposalId)
    expect(d.status).toBe('approved')
    expect(d.versions[0]?.outcome).toBe('approved')
    expect(d.decisions.at(-1)).toMatchObject({ kind: 'approved', comment: 'Cliente estratégico', authorName: 'Bia Diretora' })
  })

  it('BU sem meta: aprovar também exige comentário', async () => {
    const w = await proposalWorld({ withGoal: false })
    await savePrimary(w.director, w.proposalId, squadAndInfra(w.cost.providerId, w.cost.position.id, { markupBp: 9_000 }))
    await wf.submit(w.director, { id: w.proposalId, expectedVersion: await ver(w.director, w.proposalId) })
    await expect(wf.approve(w.director, { id: w.proposalId, expectedVersion: await ver(w.director, w.proposalId), comment: null })).rejects.toMatchObject({
      code: 'comment_required',
    })
  })

  it('acima da meta aprova sem comentário', async () => {
    const w = await proposalWorld()
    await savePrimary(w.director, w.proposalId, squadAndInfra(w.cost.providerId, w.cost.position.id, { markupBp: 9_000 }))
    await wf.submit(w.director, { id: w.proposalId, expectedVersion: await ver(w.director, w.proposalId) })
    await wf.approve(w.director, { id: w.proposalId, expectedVersion: await ver(w.director, w.proposalId), comment: null })
    expect((await proposalsService.get(w.director, w.proposalId)).status).toBe('approved')
  })

  it('reprovar: comentário obrigatório; v1 reprovada e congelada, v2 em rascunho copiada', async () => {
    const { director, proposalId } = await ready()
    await wf.submit(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })
    await expect(wf.reject(director, { id: proposalId, expectedVersion: await ver(director, proposalId), comment: null })).rejects.toMatchObject({ code: 'comment_required' })
    const r = await wf.reject(director, { id: proposalId, expectedVersion: await ver(director, proposalId), comment: 'Time grande demais' })
    expect(r.versionNumber).toBe(2)
    const d = await proposalsService.get(director, proposalId)
    expect(d.status).toBe('draft')
    expect(d.currentVersion).toMatchObject({ number: 2, frozenAt: null })
    expect(d.versions.map((v) => [v.number, v.outcome])).toEqual([
      [1, 'rejected'],
      [2, null],
    ])
    expect(d.scenarios[0]?.summary?.totals.grossCents).toBe(27_975_000)
  })
})

describe('proposalWorkflowService · funil até o desfecho', () => {
  it('aprovada → enviada → em negociação → ganha', async () => {
    const { director, proposalId } = await ready()
    await wf.submit(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })
    await wf.approve(director, { id: proposalId, expectedVersion: await ver(director, proposalId), comment: 'Estratégico' })
    await expect(wf.markWon(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })).rejects.toMatchObject({ code: 'invalid_transition' })
    await wf.markSent(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })
    await wf.markNegotiating(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })
    await wf.markWon(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })
    const d = await proposalsService.get(director, proposalId)
    expect(d.status).toBe('won')
    expect(d.outcome).toMatchObject({ kind: 'won' })
    expect(d.events).toEqual([])
    expect(d.decisions.map((x) => x.kind)).toEqual(['created', 'submitted', 'approved', 'sent', 'negotiating', 'won'])
  })

  it('revisar uma aprovada: v1 substituída, v2 em rascunho, nova aprovação', async () => {
    const { director, proposalId } = await ready()
    await wf.submit(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })
    await wf.approve(director, { id: proposalId, expectedVersion: await ver(director, proposalId), comment: 'ok' })
    await wf.revise(director, { id: proposalId, expectedVersion: await ver(director, proposalId) })
    const d = await proposalsService.get(director, proposalId)
    expect(d.status).toBe('draft')
    expect(d.versions.map((v) => v.outcome)).toEqual(['superseded', null])
  })

  it('perdida: motivo "outro" exige comentário; renovação de ganha aponta para ela', async () => {
    const w = await ready()
    await expect(wf.markLost(w.director, { id: w.proposalId, expectedVersion: await ver(w.director, w.proposalId), reason: 'other', comment: null })).rejects.toMatchObject({
      code: 'comment_required',
    })
    await wf.markLost(w.director, { id: w.proposalId, expectedVersion: await ver(w.director, w.proposalId), reason: 'competition', comment: null })
    expect((await proposalsService.get(w.director, w.proposalId)).outcome).toMatchObject({ kind: 'lost', reason: 'competition' })
    // Renovação só aponta para proposta **ganha** da mesma BU e cliente
    await expect(
      proposalsService.create(w.director, proposalInput(w.heineken, w.clientId, { renewal: { kind: 'proposal', proposalId: w.proposalId } })),
    ).rejects.toMatchObject({ code: 'validation_error' })
    const other = await clientFor(w.gd, 'Ambev')
    expect(await proposalsService.renewalCandidates(w.director, { buId: w.heineken, clientId: other })).toEqual([])
  })

  it('transição com versão desatualizada → conflict', async () => {
    const { director, proposalId } = await ready()
    await expect(wf.submit(director, { id: proposalId, expectedVersion: 0 })).rejects.toMatchObject({ code: 'conflict' })
  })
})
