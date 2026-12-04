import { randomUUID } from 'node:crypto'
import { beforeEach, describe, expect, it } from 'vitest'
import { proposalScenariosService } from '@/server/services/proposal-scenarios'
import { proposalsService } from '@/server/services/proposals'
import { providersService } from '@/server/services/providers'
import { bu, costWorld, resetDb } from '../setup/factories'
import { proposalWorld, savePrimary, squadAndInfra } from '../setup/proposals'

beforeEach(resetDb)

const ref = async (actor: Parameters<typeof proposalsService.get>[0], proposalId: string) => {
  const d = await proposalsService.get(actor, proposalId)
  return { proposalId, versionId: d.currentVersion.id, expectedRev: d.currentVersion.rev, d }
}

describe('proposalScenariosService', () => {
  it('salva o cenário e devolve a cascata: custo, valor sem imposto, contrato e margens', async () => {
    const { director, proposalId, cost } = await proposalWorld()
    const { scenario } = await savePrimary(director, proposalId, squadAndInfra(cost.providerId, cost.position.id))
    expect(scenario.summary?.totals).toMatchObject({ costCents: 14_920_000, netCents: 22_380_000, grossCents: 27_975_000 })
    expect(scenario.summary?.marginOnNetBp).toBe(3_333)
    expect(scenario.summary?.alerts).toContainEqual({ code: 'below_target', gapBp: -167 })
    // Diretor da BU vê salário da própria BU: custo por pessoa presente
    expect(scenario.components[0]?.items[0]).toMatchObject({ personName: 'Ana Souza', costCents: 13_920_000 })
  })

  it('rev desatualizada → conflict; nada muda', async () => {
    const { director, proposalId, cost } = await proposalWorld()
    const r = await ref(director, proposalId)
    await savePrimary(director, proposalId, squadAndInfra(cost.providerId, cost.position.id))
    await expect(
      proposalScenariosService.save(director, { ...r, scenarioId: r.d.primaryScenarioId, components: [] }),
    ).rejects.toMatchObject({ code: 'conflict', details: { savedBy: 'Bia Diretora', savedAt: expect.any(String) } })
  })

  it('desconto maior que o valor sem imposto é recusado', async () => {
    const { director, proposalId, cost } = await proposalWorld()
    const components = squadAndInfra(cost.providerId, cost.position.id)
    const first = components[0]
    if (!first) throw new Error('fixture')
    components[0] = { ...first, discount: { kind: 'cents', value: 999_999_999 } }
    await expect(savePrimary(director, proposalId, components)).rejects.toMatchObject({ code: 'discount_exceeds_value' })
  })

  it('pessoa de outra BU não entra (pessoa compartilhada fora do escopo)', async () => {
    const { director, gd, proposalId, cost } = await proposalWorld()
    const varejo = await bu('Varejo')
    const other = await costWorld({ buId: varejo, actor: gd })
    await expect(savePrimary(director, proposalId, squadAndInfra(other.providerId, cost.position.id))).rejects.toMatchObject({ code: 'not_found' })
  })

  it('perfil genérico usa a média só da BU da proposta (decisão de 03/12/2026)', async () => {
    const { director, gd, proposalId, cost } = await proposalWorld()
    // Mesma posição, pessoa em outra BU com custo diferente: não entra na média
    const varejo = await bu('Varejo')
    const p2 = await providersService.create(gd, { name: 'Caio Varejo', positionId: cost.position.id, buId: varejo, status: 'active' })
    await providersService.savePlan(gd, { providerId: p2, fiscalYear: 2027, expectedRevision: 0, contract: Array(12).fill(2_000_000), items: Array(12).fill([]) })
    const { scenario } = await savePrimary(director, proposalId, [
      {
        kind: 'squad',
        markupBp: 5_000,
        taxRateBp: 2_000,
        discount: { kind: 'bp', value: 0 },
        squadItems: [{ id: randomUUID(), kind: 'profile', providerId: null, positionId: cost.position.id, dedicationBp: 10_000, startOffset: 0, months: 12 }],
        directCosts: [],
      },
    ])
    expect(scenario.components[0]?.items[0]?.costCents).toBe(13_920_000)
  })

  it('perfil sem pessoa ativa na BU → sem custo e bloqueio de envio', async () => {
    const { director, gd, proposalId } = await proposalWorld()
    const { positionsService } = await import('@/server/services/positions')
    const pos = await positionsService.create(gd, { name: 'Designer', level: 'senior' })
    await savePrimary(director, proposalId, [
      {
        kind: 'squad',
        markupBp: 5_000,
        taxRateBp: 2_000,
        discount: { kind: 'bp', value: 0 },
        squadItems: [{ id: randomUUID(), kind: 'hire', providerId: null, positionId: pos.id, dedicationBp: 10_000, startOffset: 0, months: 12 }],
        directCosts: [{ id: randomUUID(), description: 'Licença', amountCents: 100_000, recurrence: 'one_time' }],
      },
    ])
    const d = await proposalsService.get(director, proposalId)
    expect(d.scenarios[0]?.components[0]?.items[0]?.missing).toBe(true)
    expect(d.blockers).toContainEqual({ code: 'cost_not_available', itemCount: 1 })
  })

  it('ano sem custo usa o anterior e avisa (fallback)', async () => {
    const { director, proposalId, cost } = await proposalWorld()
    const d = await proposalsService.get(director, proposalId)
    await proposalsService.updateHeader(director, { id: proposalId, expectedVersion: d.version, startMonth: 6 })
    const { scenario } = await savePrimary(director, proposalId, squadAndInfra(cost.providerId, cost.position.id))
    expect(scenario.summary?.alerts).toContainEqual(expect.objectContaining({ code: 'cost_fallback', years: [2028] }))
    expect(scenario.components[0]?.items[0]?.fallbackYears).toEqual([2028])
    expect(scenario.components[0]?.items[0]?.costCents).toBe(13_920_000)
  })

  it('simular não grava nada', async () => {
    const { director, proposalId, cost } = await proposalWorld()
    const before = await ref(director, proposalId)
    const sim = await proposalScenariosService.simulate(director, { proposalId, components: squadAndInfra(cost.providerId, cost.position.id) })
    expect(sim.summary?.totals.grossCents).toBe(27_975_000)
    expect(sim.components[0]?.items[0]?.costCents).toBe(13_920_000)
    expect((await ref(director, proposalId)).expectedRev).toBe(before.expectedRev)
  })

  it('cenários: limite de 4, nome único, principal não arquiva, troca de principal', async () => {
    const { director, proposalId } = await proposalWorld()
    let r = await ref(director, proposalId)
    const { scenarioId: enxuto } = await proposalScenariosService.add(director, { ...r, name: 'Enxuto', fromScenarioId: r.d.primaryScenarioId })
    r = await ref(director, proposalId)
    await expect(proposalScenariosService.add(director, { ...r, name: 'enxuto', fromScenarioId: null })).rejects.toMatchObject({ code: 'validation_error' })
    await proposalScenariosService.add(director, { ...r, name: 'Com desconto', fromScenarioId: null })
    r = await ref(director, proposalId)
    await proposalScenariosService.add(director, { ...r, name: 'Mínimo', fromScenarioId: null })
    r = await ref(director, proposalId)
    await expect(proposalScenariosService.add(director, { ...r, name: 'Quinto', fromScenarioId: null })).rejects.toMatchObject({ code: 'scenario_limit' })
    await expect(proposalScenariosService.archive(director, { ...r, scenarioId: r.d.primaryScenarioId })).rejects.toMatchObject({ code: 'primary_scenario_required' })
    await proposalScenariosService.setPrimary(director, { ...r, scenarioId: enxuto })
    r = await ref(director, proposalId)
    expect(r.d.primaryScenarioId).toBe(enxuto)
    await proposalScenariosService.archive(director, { ...r, scenarioId: r.d.scenarios.find((s) => s.name === 'Mínimo')?.id ?? '' })
    r = await ref(director, proposalId)
    await proposalScenariosService.rename(director, { ...r, scenarioId: enxuto, name: 'Time enxuto' })
    const cmp = await proposalScenariosService.compare(director, proposalId)
    expect(cmp.scenarios.map((s) => s.name).sort()).toEqual(['Com desconto', 'Completo', 'Time enxuto'])
  })
})
