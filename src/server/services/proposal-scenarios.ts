import 'server-only'
import { randomUUID } from 'node:crypto'
import { bp } from '@/domain/money/bp'
import { cents } from '@/domain/money/cents'
import { COMPONENT_KINDS, type ComponentInput, type Discount } from '@/domain/pricing/components'
import { DomainError } from '@/domain/shared/errors'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { withTransaction } from '@/server/db/transaction'
import { proposalVersionsRepo, type ProposalVersion, type Scenario } from '@/server/repositories/proposal-versions'
import type { Proposal } from '@/server/repositories/proposals'
import { positionsRepo } from '@/server/repositories/positions'
import { providersRepo } from '@/server/repositories/providers'
import { profileNames } from './authors'
import { canSeeContract } from './dto/provider'
import { serializeScenario, serializeSummary, type PricingSummaryDTO, type ScenarioDTO } from './dto/proposal'
import { pricingDefaultsService } from './pricing-defaults'
import { activeScenarios, nameMaps, periodOf, priceVersion } from './proposal-pricing'
import { currentVersion, loadProposal } from './proposals'
import {
  AddScenarioInput,
  RenameScenarioInput,
  SaveScenarioInput,
  ScenarioRefInput,
  SimulateScenarioInput,
} from './schemas/proposal'

/** Limite de cenários ativos por versão (context regra 12). */
export const MAX_SCENARIOS = 4

type ParsedComponents = SaveScenarioInput['components']

/** Rascunho editável: permissão, status `draft`, versão atual e não congelada. */
async function loadEditable(actor: Actor, proposalId: string, versionId?: string) {
  const p = await loadProposal(actor, proposalId, 'proposal.edit')
  if (p.status !== 'draft' || p.archivedAt) throw new DomainError('invalid_transition', 'only drafts are editable')
  const v = await currentVersion(p)
  if (versionId && v.id !== versionId) throw new DomainError('conflict', 'version changed')
  if (v.frozenAt) throw new DomainError('version_frozen', 'version is frozen')
  return { p, v }
}

/**
 * Converte a entrada em componentes do domínio. Pessoa nomeada: só da BU da proposta (D9 fora do
 * escopo) e o cargo vem do cadastro (o client não escolhe o cargo de uma pessoa).
 */
async function toComponents(p: Proposal, raw: ParsedComponents): Promise<ComponentInput[]> {
  const named = raw.flatMap((c) => c.squadItems.flatMap((i) => (i.providerId ? [i.providerId] : [])))
  const people = named.length > 0 ? await providersRepo.list({ buIds: [p.buId] }) : []
  const positionOf = new Map(people.map((x) => [x.id as string, x.positionId as string]))
  return raw.map((c) => ({
    kind: c.kind,
    markupBp: bp(c.markupBp),
    taxRateBp: bp(c.taxRateBp),
    discount: (c.discount.kind === 'bp' ? { kind: 'bp', value: bp(c.discount.value) } : { kind: 'cents', value: cents(c.discount.value) }) as Discount,
    squadItems: c.squadItems.map((i) => {
      let positionId = i.positionId
      if (i.kind === 'provider') {
        const pos = i.providerId ? positionOf.get(i.providerId) : undefined
        if (!pos) throw new DomainError('not_found', 'provider not in proposal business unit')
        positionId = pos
      }
      return { ...i, positionId, dedicationBp: bp(i.dedicationBp) }
    }),
    directCosts: c.directCosts.map((d) => ({ ...d, amountCents: cents(d.amountCents) })),
  }))
}

/** Preço do cenário editado; erro de cálculo (desconto > valor, item fora do período) sobe como erro de domínio. */
async function priceDraft(actor: Actor, p: Proposal, v: ProposalVersion, scenario: Scenario) {
  const canSee = canSeeContract(actor, p.buId)
  const priced = await priceVersion(p, v, { withReference: canSee, scenarios: [scenario] })
  const s = priced.scenarios[0]
  if (!s?.result) throw new DomainError((s?.error as 'discount_exceeds_value' | undefined) ?? 'validation_error', 'scenario cannot be priced')
  return { result: s.result, canSee }
}

const totalsAudit = (summary: PricingSummaryDTO) => ({
  grossCents: summary.totals.grossCents,
  netCents: summary.totals.netCents,
  marginOnNetBp: summary.marginOnNetBp,
})

const assertUniqueName = (scenarios: readonly Scenario[], name: string, except?: string) => {
  const key = name.trim().toLocaleLowerCase('pt-BR')
  if (activeOf(scenarios).some((s) => s.id !== except && s.name.trim().toLocaleLowerCase('pt-BR') === key)) {
    throw new DomainError('validation_error', 'duplicate scenario name', { field: 'name' })
  }
}

const activeOf = (scenarios: readonly Scenario[]) => scenarios.filter((s) => s.archivedAt === null)

/** Conflito de `rev`: relança com quem salvou a versão e quando (D11 cita o nome da pessoa). */
async function withConflictWho<T>(versionId: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (!(error instanceof DomainError) || error.code !== 'conflict') throw error
    const v = await proposalVersionsRepo.findById(versionId)
    const names = await profileNames()
    throw new DomainError('conflict', error.message, {
      savedBy: v?.updatedBy ? (names.get(v.updatedBy) ?? null) : null,
      savedAt: (v?.updatedAt ?? new Date()).toISOString(),
    })
  }
}

export interface EditorOptionsDTO {
  people: { id: string; name: string; positionId: string; positionLabel: string; status: 'active' | 'hiring' }[]
  positions: { id: string; label: string }[]
  defaults: { fiscalYear: number | null; taxRateBp: number; markupBp: Record<(typeof COMPONENT_KINDS)[number], number> }
}

export const proposalScenariosService = {
  /** Substitui o cenário inteiro (architecture trade-off 2) com controle por `rev`. */
  async save(actor: Actor, raw: SaveScenarioInput): Promise<{ rev: number; scenario: ScenarioDTO }> {
    const input = SaveScenarioInput.parse(raw)
    const { p, v } = await loadEditable(actor, input.proposalId, input.versionId)
    const current = activeOf(v.scenarios).find((s) => s.id === input.scenarioId)
    if (!current) throw new DomainError('not_found', 'scenario not found')
    const next: Scenario = { ...current, components: await toComponents(p, input.components) }
    const { result, canSee } = await priceDraft(actor, p, v, next)
    const summary = serializeSummary(result, canSee)
    const saved = await withConflictWho(v.id, () => withTransaction(async (session) => {
      const after = await proposalVersionsRepo.saveScenarios(
        v.id,
        input.expectedRev,
        v.scenarios.map((s) => (s.id === next.id ? next : s)),
        actor.profileId,
        { session },
      )
      await record(
        actor,
        {
          action: 'proposal.scenario_save',
          entity: 'proposal',
          entityId: p.id,
          buIds: [p.buId],
          before: null,
          after: {
            versionNumber: v.number,
            scenario: next.name,
            components: next.components.map((c) => ({
              kind: c.kind,
              markupBp: c.markupBp,
              taxRateBp: c.taxRateBp,
              discount: c.discount,
              items: c.squadItems.length,
              directCosts: c.directCosts.length,
            })),
            ...totalsAudit(summary),
          },
        },
        { session },
      )
      return after
    }))
    const names = await nameMaps([p.buId])
    return { rev: saved.rev, scenario: serializeScenario(actor, p.buId, next, result, periodOf(p), names) }
  },

  /**
   * Prévia da edição: calcula no servidor sem gravar e devolve o cenário já serializado conforme a
   * permissão (o client nunca recebe custo por pessoa sem `person.salary.view`).
   */
  async simulate(actor: Actor, raw: SimulateScenarioInput): Promise<ScenarioDTO> {
    const input = SimulateScenarioInput.parse(raw)
    const { p, v } = await loadEditable(actor, input.proposalId)
    const draft: Scenario = { id: 'simulation', name: 'simulation', isPrimary: false, archivedAt: null, components: await toComponents(p, input.components) }
    const { result } = await priceDraft(actor, p, v, draft)
    return serializeScenario(actor, p.buId, draft, result, periodOf(p), await nameMaps([p.buId]))
  },

  async add(actor: Actor, raw: AddScenarioInput): Promise<{ scenarioId: string }> {
    const input = AddScenarioInput.parse(raw)
    const { p, v } = await loadEditable(actor, input.proposalId, input.versionId)
    if (activeOf(v.scenarios).length >= MAX_SCENARIOS) throw new DomainError('scenario_limit', 'max scenarios')
    assertUniqueName(v.scenarios, input.name)
    let components: ComponentInput[]
    if (input.fromScenarioId) {
      const from = activeOf(v.scenarios).find((s) => s.id === input.fromScenarioId)
      if (!from) throw new DomainError('not_found', 'source scenario not found')
      components = from.components.map((c) => ({ ...c, squadItems: c.squadItems.map((i) => ({ ...i, id: randomUUID() })), directCosts: c.directCosts.map((d) => ({ ...d, id: randomUUID() })) }))
    } else {
      const { defaults } = await pricingDefaultsService.resolve(p.startYear)
      components = [{ kind: 'squad', markupBp: defaults.markupBp.squad, taxRateBp: defaults.taxRateBp, discount: { kind: 'bp', value: bp(0) }, squadItems: [], directCosts: [] }]
    }
    const scenario: Scenario = { id: randomUUID(), name: input.name, isPrimary: false, archivedAt: null, components }
    await withTransaction(async (session) => {
      await proposalVersionsRepo.saveScenarios(v.id, input.expectedRev, [...v.scenarios, scenario], actor.profileId, { session })
      await record(
        actor,
        { action: 'proposal.scenario_add', entity: 'proposal', entityId: p.id, buIds: [p.buId], before: null, after: { versionNumber: v.number, scenario: scenario.name, copiedFrom: input.fromScenarioId } },
        { session },
      )
    })
    return { scenarioId: scenario.id }
  },

  async rename(actor: Actor, raw: RenameScenarioInput): Promise<void> {
    const input = RenameScenarioInput.parse(raw)
    const { p, v } = await loadEditable(actor, input.proposalId, input.versionId)
    const target = activeOf(v.scenarios).find((s) => s.id === input.scenarioId)
    if (!target) throw new DomainError('not_found', 'scenario not found')
    assertUniqueName(v.scenarios, input.name, target.id)
    await withTransaction(async (session) => {
      await proposalVersionsRepo.saveScenarios(v.id, input.expectedRev, v.scenarios.map((s) => (s.id === target.id ? { ...s, name: input.name } : s)), actor.profileId, { session })
      await record(
        actor,
        { action: 'proposal.scenario_rename', entity: 'proposal', entityId: p.id, buIds: [p.buId], before: { scenario: target.name }, after: { scenario: input.name } },
        { session },
      )
    })
  },

  async setPrimary(actor: Actor, raw: ScenarioRefInput): Promise<void> {
    const input = ScenarioRefInput.parse(raw)
    const { p, v } = await loadEditable(actor, input.proposalId, input.versionId)
    const target = activeOf(v.scenarios).find((s) => s.id === input.scenarioId)
    if (!target) throw new DomainError('not_found', 'scenario not found')
    const before = v.scenarios.find((s) => s.isPrimary)
    await withTransaction(async (session) => {
      await proposalVersionsRepo.saveScenarios(v.id, input.expectedRev, v.scenarios.map((s) => ({ ...s, isPrimary: s.id === target.id })), actor.profileId, { session })
      await record(
        actor,
        { action: 'proposal.scenario_primary', entity: 'proposal', entityId: p.id, buIds: [p.buId], before: { primary: before?.name ?? null }, after: { primary: target.name } },
        { session },
      )
    })
  },

  /** O principal não é arquivado (regra 12): defina outro principal antes. */
  async archive(actor: Actor, raw: ScenarioRefInput): Promise<void> {
    const input = ScenarioRefInput.parse(raw)
    const { p, v } = await loadEditable(actor, input.proposalId, input.versionId)
    const target = activeOf(v.scenarios).find((s) => s.id === input.scenarioId)
    if (!target) throw new DomainError('not_found', 'scenario not found')
    if (target.isPrimary) throw new DomainError('primary_scenario_required', 'cannot archive primary')
    await withTransaction(async (session) => {
      await proposalVersionsRepo.saveScenarios(v.id, input.expectedRev, v.scenarios.map((s) => (s.id === target.id ? { ...s, archivedAt: new Date() } : s)), actor.profileId, { session })
      await record(
        actor,
        { action: 'proposal.scenario_archive', entity: 'proposal', entityId: p.id, buIds: [p.buId], before: { scenario: target.name }, after: { archived: true } },
        { session },
      )
    })
  },

  /** Comparação lado a lado dos cenários ativos da versão atual (T7). */
  async compare(actor: Actor, proposalId: string): Promise<{ scenarios: ScenarioDTO[]; marginTargetBp: number | null }> {
    const p = await loadProposal(actor, proposalId, 'proposal.view')
    const v = await currentVersion(p)
    const canSee = canSeeContract(actor, p.buId)
    const [priced, names] = await Promise.all([priceVersion(p, v, { withReference: canSee, scenarios: activeScenarios(v) }), nameMaps([p.buId])])
    return {
      marginTargetBp: priced.target?.bp ?? null,
      scenarios: priced.scenarios.map((s) => serializeScenario(actor, p.buId, s.scenario, s.result, periodOf(p), names, s.error)),
    }
  },

  /** Opções do editor (T6): pessoas da BU (ativas e em contratação), cargos e padrões do ano. */
  async editorOptions(actor: Actor, proposalId: string): Promise<EditorOptionsDTO> {
    const p = await loadProposal(actor, proposalId, 'proposal.edit')
    const [people, names, resolved, activePositions] = await Promise.all([
      providersRepo.list({ buIds: [p.buId], statuses: ['active', 'hiring'] }),
      nameMaps([p.buId]),
      pricingDefaultsService.resolve(p.startYear),
      positionsRepo.list(),
    ])
    return {
      people: people.map((x) => ({
        id: x.id,
        name: x.name,
        positionId: x.positionId,
        positionLabel: names.positions.get(x.positionId) ?? '',
        status: x.status as 'active' | 'hiring',
      })),
      positions: activePositions
        .map((x) => ({ id: x.id as string, label: names.positions.get(x.id) ?? x.name }))
        .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
      defaults: {
        fiscalYear: resolved.source?.fiscalYear ?? null,
        taxRateBp: resolved.defaults.taxRateBp,
        markupBp: { ...resolved.defaults.markupBp },
      },
    }
  },
}
