/**
 * Propostas FICTÍCIAS para dev/E2E manual (nunca em produção — ADR-011): padrões de precificação do
 * ano e do seguinte, uma proposta em rascunho com dois cenários (Completo e Enxuto) e uma em
 * aprovação. A aprovação fica para o Diretor da BU: o seed roda como Diretoria geral e não
 * registra decisão em nome de outra pessoa. Idempotente: não faz nada se já houver proposta.
 */
import { randomUUID } from 'node:crypto'
import type { UserProfile } from '@/domain/access/profile'
import { fiscalYearOf } from '@/domain/fiscal/fiscal-year'
import type { Actor } from '@/server/auth/actor'
import { clientsRepo } from '@/server/repositories/clients'
import { PRICING_DEFAULTS_ID, pricingDefaultsRepo } from '@/server/repositories/pricing-defaults'
import { positionsRepo } from '@/server/repositories/positions'
import { proposalsRepo } from '@/server/repositories/proposals'
import { providersRepo } from '@/server/repositories/providers'
import type { BusinessUnit } from '@/server/repositories/business-units'
import { pricingDefaultsService } from '@/server/services/pricing-defaults'
import { proposalScenariosService } from '@/server/services/proposal-scenarios'
import { proposalWorkflowService } from '@/server/services/proposal-workflow'
import { proposalsService } from '@/server/services/proposals'
import type { SaveScenarioInput } from '@/server/services/schemas/proposal'

const reais = (v: number) => Math.round(v * 100)
const DEFAULTS = { taxRateBp: 2_000, markupBp: { squad: 5_000, infra: 5_000, licenses: 4_000, vendors: 3_000, media_other: 2_000 } }

export async function seedProposalsDev(admin: UserProfile, bu: BusinessUnit): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    console.log('Propostas fictícias: ignorado em produção.')
    return
  }
  if ((await proposalsRepo.list({ buIds: null, includeArchived: true })).length > 0) {
    console.log('Propostas fictícias: já existem propostas, nada a fazer.')
    return
  }
  const actor: Actor = {
    userId: (admin.authUserId ?? 'seed') as Actor['userId'],
    profileId: admin.id,
    email: admin.email,
    name: admin.name ?? 'Seed',
    role: 'general_director',
    buIds: [],
    origin: 'screen',
    requestId: `seed-proposals-${randomUUID()}`,
  }
  const year = fiscalYearOf(new Date())
  for (const y of [year, year + 1]) {
    if (!(await pricingDefaultsRepo.current(PRICING_DEFAULTS_ID, y))) {
      await pricingDefaultsService.save(actor, { fiscalYear: y, expectedRevision: 0, ...DEFAULTS })
    }
  }

  const client = (await clientsRepo.list()).find((c) => !c.archivedAt)
  const people = await providersRepo.list({ buIds: [bu.id], statuses: ['active'] })
  const positions = await positionsRepo.list()
  const qa = positions.find((p) => p.name === 'QA')
  const [ana, bruno] = people
  if (!client || !ana || !bruno || !qa) {
    console.log('Propostas fictícias: rode antes o seed de cadastros (cliente, prestadores e cargos).')
    return
  }

  const base = {
    buId: bu.id,
    clientId: client.id,
    billingModel: 'monthly_allocation' as const,
    startYear: year,
    startMonth: 0,
    durationMonths: 12,
    winProbabilityBp: 6_000,
    validUntil: `${year}-12-31`,
    links: { docsUrl: null, commercialUrl: null },
    renewal: null,
  }
  const squad = (withQa: boolean): SaveScenarioInput['components'] => [
    {
      kind: 'squad',
      markupBp: 5_000,
      taxRateBp: 2_000,
      discount: { kind: 'bp', value: 0 },
      squadItems: [
        { id: randomUUID(), kind: 'provider', providerId: ana.id, positionId: ana.positionId, dedicationBp: 10_000, startOffset: 0, months: 12 },
        { id: randomUUID(), kind: 'provider', providerId: bruno.id, positionId: bruno.positionId, dedicationBp: 10_000, startOffset: 0, months: 12 },
        ...(withQa ? [{ id: randomUUID(), kind: 'profile' as const, providerId: null, positionId: qa.id, dedicationBp: 5_000, startOffset: 0, months: 12 }] : []),
      ],
      directCosts: [],
    },
    {
      kind: 'infra',
      markupBp: 5_000,
      taxRateBp: 2_000,
      discount: { kind: 'bp', value: 0 },
      squadItems: [],
      directCosts: [{ id: randomUUID(), description: 'Servidores AWS', amountCents: reais(4_705.92), recurrence: 'monthly' }],
    },
  ]

  // 1) Rascunho com dois cenários
  const draft = await proposalsService.create(actor, { ...base, title: 'Squad Dados (exemplo)' })
  let d = await proposalsService.get(actor, draft.id)
  await proposalScenariosService.save(actor, { proposalId: draft.id, versionId: d.currentVersion.id, expectedRev: d.currentVersion.rev, scenarioId: d.primaryScenarioId, components: squad(true) })
  d = await proposalsService.get(actor, draft.id)
  const { scenarioId } = await proposalScenariosService.add(actor, { proposalId: draft.id, versionId: d.currentVersion.id, expectedRev: d.currentVersion.rev, name: 'Enxuto', fromScenarioId: null })
  d = await proposalsService.get(actor, draft.id)
  await proposalScenariosService.save(actor, { proposalId: draft.id, versionId: d.currentVersion.id, expectedRev: d.currentVersion.rev, scenarioId, components: squad(false) })

  // 2) Em aprovação (aguarda o Diretor da BU)
  const sent = await proposalsService.create(actor, { ...base, title: 'Portal B2B (exemplo)', durationMonths: 6 })
  let s = await proposalsService.get(actor, sent.id)
  const six = squad(false).map((c) => ({ ...c, squadItems: c.squadItems.map((i) => ({ ...i, months: 6 })).slice(0, 1) }))
  await proposalScenariosService.save(actor, { proposalId: sent.id, versionId: s.currentVersion.id, expectedRev: s.currentVersion.rev, scenarioId: s.primaryScenarioId, components: six })
  s = await proposalsService.get(actor, sent.id)
  await proposalWorkflowService.submit(actor, { id: sent.id, expectedVersion: s.version })

  console.log(`Propostas fictícias de ${year}: padrões de ${year} e ${year + 1}, 1 rascunho com 2 cenários e 1 em aprovação.`)
}
