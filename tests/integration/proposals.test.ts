import { beforeEach, describe, expect, it } from 'vitest'
import { auditEventsRepo } from '@/server/repositories/audit-events'
import { proposalsService } from '@/server/services/proposals'
import { proposalWorkflowService } from '@/server/services/proposal-workflow'
import { actorFrom, bu, profile, resetDb } from '../setup/factories'
import { clientFor, proposalInput, proposalWorld, savePrimary, squadAndInfra } from '../setup/proposals'

beforeEach(resetDb)

describe('proposalsService · criação e leitura', () => {
  it('cria a proposta com versão 1, cenário "Completo" principal e Squad com os padrões do ano', async () => {
    const { director, proposalId } = await proposalWorld()
    const d = await proposalsService.get(director, proposalId)
    expect(d.status).toBe('draft')
    expect(d.currentVersion).toMatchObject({ number: 1, frozenAt: null })
    expect(d.scenarios).toHaveLength(1)
    expect(d.scenarios[0]).toMatchObject({ name: 'Completo', isPrimary: true })
    expect(d.scenarios[0]?.components[0]).toMatchObject({ kind: 'squad', markupBp: 5_000, taxRateBp: 2_000 })
    expect(d.periodLabel).toBe('jan/27 a dez/27')
    expect(d.decisions.map((x) => x.kind)).toEqual(['created'])
    const { items } = await auditEventsRepo.list({ limit: 1 })
    expect(items[0]).toMatchObject({ action: 'proposal.create', after: { title: 'MyBar 2027', status: 'draft' } })
  })

  it('rascunho novo tem bloqueio de envio por falta de custo', async () => {
    const { director, proposalId } = await proposalWorld()
    expect((await proposalsService.get(director, proposalId)).blockers).toContainEqual({ code: 'no_cost' })
  })

  it('cliente arquivado ou inexistente não cria proposta', async () => {
    const { heineken, director } = await proposalWorld()
    await expect(proposalsService.create(director, proposalInput(heineken, '0000000000000000000000ab'))).rejects.toMatchObject({ code: 'not_found' })
  })

  it('lista é escopada pela BU do diretor; Diretoria geral vê todas', async () => {
    const { gd, director, proposalId } = await proposalWorld()
    const outra = await bu('Varejo')
    const other = actorFrom(await profile({ role: 'bu_director', buIds: [outra] }))
    expect((await proposalsService.list(director, {})).cards.map((c) => c.id)).toEqual([proposalId])
    expect((await proposalsService.list(other, {})).cards).toEqual([])
    expect((await proposalsService.list(gd, {})).cards).toHaveLength(1)
    await expect(proposalsService.get(other, proposalId)).rejects.toMatchObject({ code: 'forbidden' })
  })

  it('KPIs: pipeline aberto e ponderado pelo cenário principal', async () => {
    const { director, proposalId, cost } = await proposalWorld()
    await savePrimary(director, proposalId, squadAndInfra(cost.providerId, cost.position.id))
    const list = await proposalsService.list(director, {})
    // (139.200 + 10.000) × 1,5 ÷ 0,8 = 279.750 · ponderado 60%
    expect(list.cards[0]?.grossCents).toBe(27_975_000)
    expect(list.kpis.openGrossCents).toBe(27_975_000)
    expect(list.kpis.weightedGrossCents).toBe(16_785_000)
  })

  it('filtros de busca e de desfecho', async () => {
    const { director, gd, heineken, proposalId } = await proposalWorld()
    const other = await clientFor(gd, 'Ambev')
    await proposalsService.create(director, proposalInput(heineken, other, { title: 'Portal B2B' }))
    expect((await proposalsService.list(director, { search: 'ambev' })).cards.map((c) => c.title)).toEqual(['Portal B2B'])
    await proposalWorkflowService.markLost(director, { id: proposalId, expectedVersion: (await proposalsService.get(director, proposalId)).version, reason: 'price', comment: null })
    const lost = await proposalsService.list(director, { scope: 'lost' })
    expect(lost.cards.map((c) => c.id)).toEqual([proposalId])
    expect(lost.outcomes.lostCount).toBe(1)
  })
})

describe('proposalsService · cabeçalho e arquivamento', () => {
  it('edita o cabeçalho do rascunho e audita antes/depois', async () => {
    const { director, proposalId } = await proposalWorld()
    const d = await proposalsService.get(director, proposalId)
    await proposalsService.updateHeader(director, { id: proposalId, expectedVersion: d.version, title: 'MyBar 2027 · v2', winProbabilityBp: 7_000 })
    const after = await proposalsService.get(director, proposalId)
    expect(after).toMatchObject({ title: 'MyBar 2027 · v2', winProbabilityBp: 7_000 })
    const { items } = await auditEventsRepo.list({ limit: 1 })
    expect(items[0]).toMatchObject({ action: 'proposal.update', before: { title: 'MyBar 2027' }, after: { title: 'MyBar 2027 · v2' } })
  })

  it('reduzir a duração ajusta os itens que passariam do fim', async () => {
    const { director, proposalId, cost } = await proposalWorld()
    await savePrimary(director, proposalId, squadAndInfra(cost.providerId, cost.position.id))
    const d = await proposalsService.get(director, proposalId)
    await proposalsService.updateHeader(director, { id: proposalId, expectedVersion: d.version, durationMonths: 6 })
    const item = (await proposalsService.get(director, proposalId)).scenarios[0]?.components[0]?.items[0]
    expect(item).toMatchObject({ startOffset: 0, months: 6, periodLabel: 'jan/27 a jun/27' })
  })

  it('versão desatualizada → conflict', async () => {
    const { director, proposalId } = await proposalWorld()
    await expect(proposalsService.updateHeader(director, { id: proposalId, expectedVersion: 99, title: 'x' })).rejects.toMatchObject({ code: 'conflict' })
  })

  it('arquiva só rascunho; arquivada sai da lista aberta', async () => {
    const { director, proposalId } = await proposalWorld()
    const d = await proposalsService.get(director, proposalId)
    await proposalsService.archive(director, { id: proposalId, expectedVersion: d.version })
    expect((await proposalsService.list(director, {})).cards).toEqual([])
    expect((await proposalsService.list(director, { scope: 'archived' })).cards).toHaveLength(1)
    expect((await proposalsService.get(director, proposalId)).permissions.canEdit).toBe(false)
  })
})
