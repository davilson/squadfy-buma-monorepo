import { randomUUID } from 'node:crypto'
import type { Actor } from '@/server/auth/actor'
import { clientsService } from '@/server/services/clients'
import { goalsService } from '@/server/services/goals'
import { proposalScenariosService } from '@/server/services/proposal-scenarios'
import { proposalsService } from '@/server/services/proposals'
import type { CreateProposalInput, SaveScenarioInput } from '@/server/services/schemas/proposal'
import { actorFrom, bu, costWorld, goalInput, profile } from './factories'

let cnpjSeq = 0
/** CNPJ válido (dígitos verificadores calculados) e único por teste. */
export function validCnpj(): string {
  cnpjSeq += 1
  const base = `${String(11_222_333 + cnpjSeq).padStart(8, '0')}0001`.split('').map(Number)
  const dv = (digits: number[], weights: number[]) => {
    const r = digits.reduce((acc, d, i) => acc + d * (weights[i] ?? 0), 0) % 11
    return r < 2 ? 0 : 11 - r
  }
  const d1 = dv(base, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
  const d2 = dv([...base, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
  return [...base, d1, d2].join('')
}

export async function clientFor(actor: Actor, name = 'Heineken'): Promise<string> {
  return clientsService.create(actor, { name, legalName: `${name} Brasil Ltda.`, cnpj: validCnpj(), contacts: [] })
}

export function proposalInput(buId: string, clientId: string, over: Partial<CreateProposalInput> = {}): CreateProposalInput {
  return {
    buId,
    clientId,
    title: 'MyBar 2027',
    billingModel: 'monthly_allocation',
    startYear: 2027,
    startMonth: 0,
    durationMonths: 12,
    winProbabilityBp: 6_000,
    validUntil: '2026-12-18',
    links: { docsUrl: null, commercialUrl: null },
    renewal: null,
    ...over,
  }
}

/**
 * Mundo de proposta: BU Heineken com meta de margem 35%, Diretoria geral, Diretor da BU, cliente,
 * prestador "Ana Souza" (R$ 11.600,00/mês em 2027) e uma proposta em rascunho.
 * Dados fictícios (ADR-011 pendente).
 */
export async function proposalWorld(opts: { withGoal?: boolean } = {}) {
  const heineken = await bu('Heineken')
  const gd = actorFrom(await profile({ role: 'general_director', name: 'Dora Geral' }))
  const director = actorFrom(await profile({ role: 'bu_director', buIds: [heineken], name: 'Bia Diretora' }))
  if (opts.withGoal !== false) await goalsService.save(gd, goalInput(heineken, 2027))
  const cost = await costWorld({ buId: heineken, actor: gd })
  const clientId = await clientFor(gd)
  const { id } = await proposalsService.create(director, proposalInput(heineken, clientId))
  return { heineken, gd, director, clientId, cost, proposalId: id }
}

/** Squad com a pessoa nomeada a 100% por 12 meses (custo R$ 139.200,00) + infra única de R$ 10.000. */
export function squadAndInfra(providerId: string, positionId: string, over: { markupBp?: number; discountBp?: number } = {}): SaveScenarioInput['components'] {
  return [
    {
      kind: 'squad',
      markupBp: over.markupBp ?? 5_000,
      taxRateBp: 2_000,
      discount: { kind: 'bp', value: over.discountBp ?? 0 },
      squadItems: [{ id: randomUUID(), kind: 'provider', providerId, positionId, dedicationBp: 10_000, startOffset: 0, months: 12 }],
      directCosts: [],
    },
    {
      kind: 'infra',
      markupBp: 5_000,
      taxRateBp: 2_000,
      discount: { kind: 'bp', value: 0 },
      squadItems: [],
      directCosts: [{ id: randomUUID(), description: 'Servidores', amountCents: 1_000_000, recurrence: 'one_time' }],
    },
  ]
}

/** Salva o cenário principal da versão atual. */
export async function savePrimary(actor: Actor, proposalId: string, components: SaveScenarioInput['components']) {
  const detail = await proposalsService.get(actor, proposalId)
  return proposalScenariosService.save(actor, {
    proposalId,
    versionId: detail.currentVersion.id,
    expectedRev: detail.currentVersion.rev,
    scenarioId: detail.primaryScenarioId,
    components,
  })
}
