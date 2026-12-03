import 'server-only'
import { randomUUID } from 'node:crypto'
import { bp } from '@/domain/money/bp'
import { cents, type Cents } from '@/domain/money/cents'
import type { ComponentInput } from '@/domain/pricing/components'
import type { PricingDefaults } from '@/domain/pricing/defaults'
import { clampItemToPeriod, periodLabel } from '@/domain/pricing/period'
import type { PricingResult } from '@/domain/pricing/proposal-pricing'
import { renewalDelta, type RenewalDelta } from '@/domain/proposal/renewal'
import {
  availableEvents,
  canArchive,
  canEditHeader,
  canEditProbabilityAndValidity,
  isOpen,
  type ProposalEvent,
  type ProposalStatus,
} from '@/domain/proposal/status'
import { submissionBlockers } from '@/domain/proposal/submission'
import { validityState, type Validity } from '@/domain/proposal/validity'
import { DomainError } from '@/domain/shared/errors'
import { record } from '@/server/audit/record'
import type { Actor } from '@/server/auth/actor'
import { assertCan, can, visibleBuIds } from '@/server/authz/can'
import type { BillingModel } from '@/server/db/models/proposal'
import { withTransaction, type DbSession } from '@/server/db/transaction'
import { businessUnitsRepo } from '@/server/repositories/business-units'
import { clientsRepo } from '@/server/repositories/clients'
import { proposalVersionsRepo, type ProposalVersion, type Scenario } from '@/server/repositories/proposal-versions'
import { proposalsRepo, type Decision, type Proposal, type ProposalHeader } from '@/server/repositories/proposals'
import { profileNames } from './authors'
import { canSeeContract } from './dto/provider'
import { serializeScenario, type ScenarioDTO } from './dto/proposal'
import { pricingDefaultsService } from './pricing-defaults'
import { nameMaps, periodOf, priceVersion, primaryOf } from './proposal-pricing'
import {
  ArchiveProposalInput,
  CreateProposalInput,
  DecreaseReasonInput,
  ListProposalsInput,
  UpdateHeaderInput,
} from './schemas/proposal'

type Opts = { session?: DbSession }

const dateOf = (s: string | null | undefined) => (s ? new Date(`${s}T00:00:00.000Z`) : null)
const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null)

/** Componente novo com os padrões do ano (regra 8): copia markup e alíquota, sem desconto. */
export function newComponent(kind: ComponentInput['kind'], defaults: PricingDefaults): ComponentInput {
  return { kind, markupBp: defaults.markupBp[kind], taxRateBp: defaults.taxRateBp, discount: { kind: 'bp', value: bp(0) }, squadItems: [], directCosts: [] }
}

export function decision(actor: Actor, kind: Decision['kind'], versionNumber: number, comment: string | null = null): Decision {
  return { kind, versionNumber, by: actor.profileId, origin: actor.origin, at: new Date(), comment }
}

/** Snapshot auditável do cabeçalho (nunca custo; valor do contrato só em `grossCents`). */
export const headerSnapshot = (p: Proposal) => ({
  title: p.title,
  clientId: p.clientId,
  billingModel: p.billingModel,
  start: `${p.startYear}-${String(p.startMonth + 1).padStart(2, '0')}`,
  durationMonths: p.durationMonths,
  winProbabilityBp: p.winProbabilityBp,
  validUntil: isoDate(p.validUntil),
  renewal: p.renewal,
  status: p.status,
})

/** Carrega a proposta e checa a permissão; fora do escopo → `forbidden` (a tela responde 404). */
export async function loadProposal(actor: Actor, id: string, action: 'proposal.view' | 'proposal.edit' | 'proposal.approve' | 'proposal.set_outcome', opts: Opts = {}): Promise<Proposal> {
  const p = await proposalsRepo.findById(id, opts)
  if (!p) throw new DomainError('not_found', 'proposal not found')
  assertCan(actor, 'proposal.view', { buId: p.buId })
  if (action !== 'proposal.view') assertCan(actor, action, { buId: p.buId })
  return p
}

export async function currentVersion(p: Proposal, opts: Opts = {}): Promise<ProposalVersion> {
  const v = p.currentVersionId ? await proposalVersionsRepo.findById(p.currentVersionId, opts) : null
  if (!v) throw new DomainError('not_found', 'proposal without version')
  return v
}

async function assertActiveClient(clientId: string, opts: Opts = {}) {
  const c = await clientsRepo.findById(clientId, opts)
  if (!c || c.archivedAt) throw new DomainError('not_found', 'client not found')
  return c
}

async function assertRenewal(
  input: { renewal: { kind: 'proposal'; proposalId: string } | { kind: 'manual' } | null | undefined },
  buId: string,
  clientId: string,
  opts: Opts = {},
) {
  const r = input.renewal
  if (!r || r.kind !== 'proposal') return
  const prev = await proposalsRepo.findById(r.proposalId, opts)
  if (!prev || prev.status !== 'won' || prev.buId !== buId || prev.clientId !== clientId) {
    throw new DomainError('validation_error', 'renewal must point to a won proposal of the same BU and client')
  }
}

/** Valor do contrato do cenário principal da versão final de uma proposta ganha (renovação). */
async function wonGross(p: Proposal, opts: Opts = {}): Promise<Cents | null> {
  const vid = p.outcome?.versionId ?? p.currentVersionId
  const v = vid ? await proposalVersionsRepo.findById(vid, opts) : null
  const primary = v?.scenarios.find((s) => s.isPrimary)
  const result = v?.snapshot?.scenarios.find((s) => s.scenarioId === primary?.id)?.result
  return result ? result.totals.grossCents : null
}

export interface RenewalInfo {
  kind: 'proposal' | 'manual'
  proposalId: string | null
  label: string
  previousGrossCents: number | null
  deltaCents: number | null
  deltaBp: number | null
}

export async function renewalInfo(p: Proposal, currentGross: Cents | null, opts: Opts = {}): Promise<{ info: RenewalInfo | null; delta: RenewalDelta | null }> {
  if (!p.renewal) return { info: null, delta: null }
  let label: string
  let previous: Cents | null
  let proposalId: string | null = null
  if (p.renewal.kind === 'proposal') {
    const prev = await proposalsRepo.findById(p.renewal.proposalId, opts)
    label = prev?.title ?? 'Proposta anterior'
    previous = prev ? await wonGross(prev, opts) : null
    proposalId = p.renewal.proposalId
  } else {
    label = p.renewal.label
    previous = p.renewal.previousGrossCents
  }
  const delta = previous !== null && currentGross !== null ? renewalDelta(currentGross, previous) : null
  return {
    delta,
    info: { kind: p.renewal.kind, proposalId, label, previousGrossCents: previous, deltaCents: delta?.deltaCents ?? null, deltaBp: delta?.deltaBp ?? null },
  }
}

// ── DTOs ────────────────────────────────────────────────────────────────────────────────────────

export interface ProposalCardDTO {
  id: string
  title: string
  buId: string
  buName: string
  clientId: string
  clientName: string
  status: ProposalStatus
  versionNumber: number
  billingModel: BillingModel
  grossCents: number | null
  marginOnNetBp: number | null
  marginTargetBp: number | null
  winProbabilityBp: number | null
  validUntil: string | null
  validity: Validity
  updatedAt: string
  isRenewal: boolean
  archived: boolean
  /** Em aprovação e o actor aprova nesta BU. */
  awaitingYou: boolean
  /** Rascunho com bloqueio de envio, para quem edita ("Revise para enviar"). */
  needsReview: boolean
}

export interface ProposalListDTO {
  cards: ProposalCardDTO[]
  kpis: {
    openGrossCents: number
    weightedGrossCents: number
    approvalCount: number
    approvalGrossCents: number
    expiringCount: number
    expiredCount: number
  }
  outcomes: { fiscalYear: number; wonCount: number; wonGrossCents: number; lostCount: number; lostGrossCents: number }
  canCreate: boolean
  canApprove: boolean
  clients: { id: string; name: string }[]
}

export type BlockerCode =
  | 'no_cost'
  | 'cost_not_available'
  | 'client_inactive'
  | 'probability_missing'
  | 'validity_missing'
  | 'decrease_reason_missing'
  | 'pricing_error'

export interface ProposalDetailDTO {
  id: string
  version: number
  title: string
  buId: string
  buName: string
  clientId: string
  clientName: string
  clientActive: boolean
  billingModel: BillingModel
  startYear: number
  startMonth: number
  durationMonths: number
  periodLabel: string
  winProbabilityBp: number | null
  validUntil: string | null
  validity: Validity
  links: { docsUrl: string | null; commercialUrl: string | null }
  renewal: RenewalInfo | null
  decreaseReason: string | null
  status: ProposalStatus
  archivedAt: string | null
  outcome: { kind: 'won' | 'lost'; at: string; reason: string | null; comment: string | null } | null
  currentVersion: { id: string; number: number; rev: number; frozenAt: string | null; outcome: string | null }
  versions: { id: string; number: number; frozenAt: string | null; outcome: string | null; primaryName: string; grossCents: number | null; marginOnNetBp: number | null }[]
  decisions: { kind: string; versionNumber: number; authorName: string | null; origin: string; at: string; comment: string | null }[]
  scenarios: ScenarioDTO[]
  primaryScenarioId: string
  marginTargetBp: number | null
  blockers: { code: BlockerCode; itemCount?: number }[]
  events: ProposalEvent[]
  permissions: {
    canEdit: boolean
    canEditHeader: boolean
    canEditProbabilityAndValidity: boolean
    canApprove: boolean
    canSetOutcome: boolean
    canSeeCosts: boolean
    canArchive: boolean
  }
}

function blockersOf(p: Proposal, primary: PricingResult | null, clientActive: boolean, delta: RenewalDelta | null): ProposalDetailDTO['blockers'] {
  if (!primary) return [{ code: 'pricing_error' }]
  return submissionBlockers({
    primary,
    clientActive,
    winProbabilityBp: p.winProbabilityBp,
    validUntil: p.validUntil,
    renewal: delta,
    decreaseReason: p.decreaseReason,
  }).map((b) => (b.code === 'cost_not_available' ? { code: b.code, itemCount: b.itemCount } : { code: b.code }))
}

// ── Serviço ─────────────────────────────────────────────────────────────────────────────────────

export const proposalsService = {
  async create(actor: Actor, raw: CreateProposalInput): Promise<{ id: string }> {
    const input = CreateProposalInput.parse(raw)
    assertCan(actor, 'proposal.edit', { buId: input.buId })
    const bu = await businessUnitsRepo.findById(input.buId)
    if (!bu || bu.archivedAt) throw new DomainError('not_found', 'business unit not found')
    await assertActiveClient(input.clientId)
    await assertRenewal(input, input.buId, input.clientId)
    const resolved = await pricingDefaultsService.resolve(input.startYear)
    const header: ProposalHeader = {
      clientId: input.clientId as Proposal['clientId'],
      title: input.title,
      billingModel: input.billingModel,
      startYear: input.startYear,
      startMonth: input.startMonth,
      durationMonths: input.durationMonths,
      winProbabilityBp: input.winProbabilityBp === null ? null : bp(input.winProbabilityBp),
      validUntil: dateOf(input.validUntil),
      links: input.links,
      renewal:
        input.renewal === null
          ? null
          : input.renewal.kind === 'proposal'
            ? { kind: 'proposal', proposalId: input.renewal.proposalId as Proposal['id'] }
            : { kind: 'manual', label: input.renewal.label, previousGrossCents: cents(input.renewal.previousGrossCents) },
    }
    return withTransaction(async (session) => {
      const created = await proposalsRepo.insert(
        { ...header, buId: input.buId, ownerProfileId: actor.profileId, decisions: [decision(actor, 'created', 1)] },
        { session },
      )
      const version = await proposalVersionsRepo.insert(
        {
          proposalId: created.id,
          number: 1,
          scenarios: [{ id: randomUUID(), name: 'Completo', isPrimary: true, archivedAt: null, components: [newComponent('squad', resolved.defaults)] }],
          defaultsRef: resolved.source,
          updatedBy: actor.profileId,
        },
        { session },
      )
      const p = await proposalsRepo.update(created.id, created.version, { currentVersionId: version.id, currentVersionNumber: 1 }, null, { session })
      await record(
        actor,
        { action: 'proposal.create', entity: 'proposal', entityId: p.id, buIds: [p.buId], before: null, after: headerSnapshot(p) },
        { session },
      )
      return { id: p.id }
    })
  },

  async list(actor: Actor, raw: ListProposalsInput): Promise<ProposalListDTO> {
    const input = ListProposalsInput.parse(raw)
    assertCan(actor, 'proposal.view')
    const visible = visibleBuIds(actor, 'proposal.view')
    if (input.buId && visible && !visible.includes(input.buId as (typeof visible)[number])) throw new DomainError('forbidden', 'bu out of scope')
    const buIds = input.buId ? [input.buId] : visible
    const all = await proposalsRepo.list({ buIds, includeArchived: input.scope === 'archived' })
    const today = new Date()
    const year = today.getUTCFullYear()

    const [clients, bus, versions] = await Promise.all([
      clientsRepo.list(),
      buIds === null ? businessUnitsRepo.listAll() : businessUnitsRepo.listByIds(buIds),
      proposalVersionsRepo.findByIds(all.flatMap((p) => (p.currentVersionId ? [p.currentVersionId] : []))),
    ])
    const clientName = new Map(clients.map((c) => [c.id as string, c.name]))
    const buName = new Map(bus.map((b) => [b.id as string, b.name]))
    const versionOf = new Map(versions.map((v) => [v.id as string, v]))

    const priced = await Promise.all(
      all.map(async (p) => {
        const v = p.currentVersionId ? versionOf.get(p.currentVersionId) : undefined
        if (!v) return { p, result: null as PricingResult | null, target: null as number | null }
        const primary = primaryOf(v)
        const pv = await priceVersion(p, v, { withReference: false, scenarios: [primary] })
        const s = pv.scenarios[0]
        return { p, result: s?.result ?? null, target: pv.target?.bp ?? null }
      }),
    )

    const cards: ProposalCardDTO[] = priced.map(({ p, result, target }) => {
      const validity = validityState(p.validUntil, today)
      const canEditThis = can(actor, 'proposal.edit', { buId: p.buId })
      const needsReview =
        p.status === 'draft' &&
        canEditThis &&
        blockersOf(p, result, clientsActive(clients, p.clientId), null).some((b) => b.code !== 'decrease_reason_missing')
      return {
        id: p.id,
        title: p.title,
        buId: p.buId,
        buName: buName.get(p.buId) ?? '',
        clientId: p.clientId,
        clientName: clientName.get(p.clientId) ?? '',
        status: p.status,
        versionNumber: p.currentVersionNumber,
        billingModel: p.billingModel,
        grossCents: result?.totals.grossCents ?? null,
        marginOnNetBp: result?.marginOnNetBp ?? null,
        marginTargetBp: target,
        winProbabilityBp: p.winProbabilityBp,
        validUntil: isoDate(p.validUntil),
        validity,
        updatedAt: p.updatedAt.toISOString(),
        isRenewal: p.renewal !== null,
        archived: p.archivedAt !== null,
        awaitingYou: p.status === 'in_approval' && can(actor, 'proposal.approve', { buId: p.buId }),
        needsReview,
      }
    })

    const open = cards.filter((c) => !c.archived && isOpen(c.status))
    const approver = can(actor, 'proposal.approve')
    const approval = open.filter((c) => (approver ? c.awaitingYou : c.status === 'in_approval'))
    const outcomeIn = (kind: 'won' | 'lost') =>
      priced.filter(({ p }) => p.status === kind && p.outcome && p.outcome.at.getUTCFullYear() === year && !p.archivedAt)
    const sum = (xs: { result: PricingResult | null }[]) => xs.reduce((acc, x) => acc + (x.result?.totals.grossCents ?? 0), 0)
    const won = outcomeIn('won')
    const lost = outcomeIn('lost')

    const outcomeYearOf = new Map(all.map((p) => [p.id as string, p.outcome?.at.getUTCFullYear() ?? null]))
    const search = input.search.toLocaleLowerCase('pt-BR')
    const filtered = cards.filter((c) => {
      if (input.scope === 'open' && !(isOpen(c.status) && !c.archived)) return false
      if (input.scope === 'won' && c.status !== 'won') return false
      if (input.scope === 'lost' && c.status !== 'lost') return false
      if (input.scope === 'archived' && !c.archived) return false
      if (input.scope === 'all' && c.archived) return false
      if (input.status && c.status !== input.status) return false
      if (input.clientId && c.clientId !== input.clientId) return false
      if (input.billingModel && c.billingModel !== input.billingModel) return false
      if (input.outcomeYear && (c.status === 'won' || c.status === 'lost') && outcomeYearOf.get(c.id) !== input.outcomeYear) return false
      if (search && !`${c.title} ${c.clientName}`.toLocaleLowerCase('pt-BR').includes(search)) return false
      return true
    })

    return {
      cards: filtered,
      kpis: {
        openGrossCents: open.reduce((acc, c) => acc + (c.grossCents ?? 0), 0),
        weightedGrossCents: open.reduce(
          (acc, c) => acc + Math.round(((c.grossCents ?? 0) * (c.winProbabilityBp ?? 0)) / 10_000),
          0,
        ),
        approvalCount: approval.length,
        approvalGrossCents: approval.reduce((acc, c) => acc + (c.grossCents ?? 0), 0),
        expiringCount: open.filter((c) => c.validity.state === 'expiring').length,
        expiredCount: open.filter((c) => c.validity.state === 'expired').length,
      },
      outcomes: { fiscalYear: year, wonCount: won.length, wonGrossCents: sum(won), lostCount: lost.length, lostGrossCents: sum(lost) },
      canCreate: can(actor, 'proposal.edit'),
      canApprove: approver,
      clients: [...new Map(all.map((p) => [p.clientId as string, clientName.get(p.clientId) ?? ''])).entries()]
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    }
  },

  async get(actor: Actor, id: string): Promise<ProposalDetailDTO> {
    const p = await loadProposal(actor, id, 'proposal.view')
    const canSee = canSeeContract(actor, p.buId)
    const [v, versions, client, bu, names, people] = await Promise.all([
      currentVersion(p),
      proposalVersionsRepo.listByProposal(p.id),
      clientsRepo.findById(p.clientId),
      businessUnitsRepo.findById(p.buId),
      nameMaps([p.buId]),
      profileNames(),
    ])
    const proposalPeriod = periodOf(p)
    const priced = await priceVersion(p, v, { withReference: canSee })
    const primary = primaryOf(v)
    const primaryResult = priced.scenarios.find((s) => s.scenario.id === primary.id)?.result ?? null
    const clientActive = !!client && client.archivedAt === null
    const { info, delta } = await renewalInfo(p, primaryResult?.totals.grossCents ?? null)

    const history = versions.map((x) => {
      const prim = x.scenarios.find((s) => s.isPrimary)
      const res = x.snapshot?.scenarios.find((s) => s.scenarioId === prim?.id)?.result ?? (x.id === v.id ? primaryResult : null)
      return {
        id: x.id,
        number: x.number,
        frozenAt: x.frozenAt?.toISOString() ?? null,
        outcome: x.outcome,
        primaryName: prim?.name ?? '',
        grossCents: res?.totals.grossCents ?? null,
        marginOnNetBp: res?.marginOnNetBp ?? null,
      }
    })

    const canEdit = can(actor, 'proposal.edit', { buId: p.buId }) && p.archivedAt === null
    return {
      id: p.id,
      version: p.version,
      title: p.title,
      buId: p.buId,
      buName: bu?.name ?? '',
      clientId: p.clientId,
      clientName: client?.name ?? '',
      clientActive,
      billingModel: p.billingModel,
      startYear: p.startYear,
      startMonth: p.startMonth,
      durationMonths: p.durationMonths,
      periodLabel: periodLabel(proposalPeriod),
      winProbabilityBp: p.winProbabilityBp,
      validUntil: isoDate(p.validUntil),
      validity: validityState(p.validUntil, new Date()),
      links: p.links,
      renewal: info,
      decreaseReason: p.decreaseReason,
      status: p.status,
      archivedAt: p.archivedAt?.toISOString() ?? null,
      outcome: p.outcome ? { kind: p.outcome.kind, at: p.outcome.at.toISOString(), reason: p.outcome.reason, comment: p.outcome.comment } : null,
      currentVersion: { id: v.id, number: v.number, rev: v.rev, frozenAt: v.frozenAt?.toISOString() ?? null, outcome: v.outcome },
      versions: history,
      decisions: p.decisions.map((d) => ({
        kind: d.kind,
        versionNumber: d.versionNumber,
        authorName: d.by ? (people.get(d.by) ?? null) : null,
        origin: d.origin,
        at: d.at.toISOString(),
        comment: d.comment,
      })),
      scenarios: priced.scenarios.map((s) => serializeScenario(actor, p.buId, s.scenario, s.result, proposalPeriod, names, s.error)),
      primaryScenarioId: primary.id,
      marginTargetBp: priced.target?.bp ?? null,
      blockers: p.status === 'draft' ? blockersOf(p, primaryResult, clientActive, delta) : [],
      events: p.archivedAt ? [] : availableEvents(p.status),
      permissions: {
        canEdit,
        canEditHeader: canEdit && canEditHeader(p.status),
        canEditProbabilityAndValidity: canEdit && canEditProbabilityAndValidity(p.status),
        canApprove: can(actor, 'proposal.approve', { buId: p.buId }) && p.archivedAt === null,
        canSetOutcome: can(actor, 'proposal.set_outcome', { buId: p.buId }) && p.archivedAt === null,
        canSeeCosts: canSee,
        canArchive: canEdit && canArchive(p.status),
      },
    }
  },

  /**
   * Rascunho: todos os campos. Aprovada/enviada/em negociação: só probabilidade e validade (não mudam
   * valor; D8 reduzido). Mudar início ou duração ajusta os itens que passariam do fim.
   */
  async updateHeader(actor: Actor, raw: UpdateHeaderInput): Promise<void> {
    const { id: proposalId, expectedVersion, ...fields } = UpdateHeaderInput.parse(raw)
    const p = await loadProposal(actor, proposalId, 'proposal.edit')
    const changed = Object.keys(fields).filter((k) => fields[k as keyof typeof fields] !== undefined)
    const valueOnly = changed.every((k) => k === 'winProbabilityBp' || k === 'validUntil')
    if (!(canEditHeader(p.status) || (valueOnly && canEditProbabilityAndValidity(p.status))) || p.archivedAt) {
      throw new DomainError('invalid_transition', 'header not editable in this status')
    }
    const clientId = fields.clientId ?? p.clientId
    if (fields.clientId && fields.clientId !== p.clientId) await assertActiveClient(fields.clientId)
    if (fields.renewal !== undefined || fields.clientId) await assertRenewal({ renewal: fields.renewal === undefined ? p.renewal : fields.renewal }, p.buId, clientId)

    const patch: Partial<ProposalHeader> = {}
    if (fields.clientId !== undefined) patch.clientId = fields.clientId as Proposal['clientId']
    if (fields.title !== undefined) patch.title = fields.title
    if (fields.billingModel !== undefined) patch.billingModel = fields.billingModel
    if (fields.startYear !== undefined) patch.startYear = fields.startYear
    if (fields.startMonth !== undefined) patch.startMonth = fields.startMonth
    if (fields.durationMonths !== undefined) patch.durationMonths = fields.durationMonths
    if (fields.winProbabilityBp !== undefined) patch.winProbabilityBp = fields.winProbabilityBp === null ? null : bp(fields.winProbabilityBp)
    if (fields.validUntil !== undefined) patch.validUntil = dateOf(fields.validUntil)
    if (fields.links !== undefined) patch.links = fields.links
    if (fields.renewal !== undefined)
      patch.renewal =
        fields.renewal === null
          ? null
          : fields.renewal.kind === 'proposal'
            ? { kind: 'proposal', proposalId: fields.renewal.proposalId as Proposal['id'] }
            : { kind: 'manual', label: fields.renewal.label, previousGrossCents: cents(fields.renewal.previousGrossCents) }

    await withTransaction(async (session) => {
      const after = await proposalsRepo.update(p.id, expectedVersion, patch, null, { session })
      if (patch.durationMonths !== undefined && patch.durationMonths !== p.durationMonths) {
        const v = await currentVersion(after, { session })
        if (!v.frozenAt) {
          const scenarios: Scenario[] = v.scenarios.map((s) => ({
            ...s,
            components: s.components.map((c) => ({
              ...c,
              squadItems: c.squadItems.map((i) => ({ ...i, ...clampItemToPeriod(i.startOffset, i.months, after.durationMonths) })),
            })),
          }))
          await proposalVersionsRepo.saveScenarios(v.id, v.rev, scenarios, actor.profileId, { session })
        }
      }
      await record(
        actor,
        { action: 'proposal.update', entity: 'proposal', entityId: p.id, buIds: [p.buId], before: headerSnapshot(p), after: headerSnapshot(after) },
        { session },
      )
    })
  },

  /** Motivo da redução da renovação (antes do envio). */
  async saveDecreaseReason(actor: Actor, raw: DecreaseReasonInput): Promise<void> {
    const input = DecreaseReasonInput.parse(raw)
    const p = await loadProposal(actor, input.id, 'proposal.edit')
    if (p.status !== 'draft' || p.archivedAt) throw new DomainError('invalid_transition', 'only drafts')
    await withTransaction(async (session) => {
      await proposalsRepo.update(p.id, input.expectedVersion, { decreaseReason: input.decreaseReason }, null, { session })
      await record(
        actor,
        { action: 'proposal.decrease_reason', entity: 'proposal', entityId: p.id, buIds: [p.buId], before: { decreaseReason: p.decreaseReason }, after: { decreaseReason: input.decreaseReason } },
        { session },
      )
    })
  },

  /** Só rascunho; nunca apaga (regra crítica 7). */
  async archive(actor: Actor, raw: ArchiveProposalInput): Promise<void> {
    const input = ArchiveProposalInput.parse(raw)
    const p = await loadProposal(actor, input.id, 'proposal.edit')
    if (!canArchive(p.status) || p.archivedAt) throw new DomainError('invalid_transition', 'only drafts can be archived')
    await withTransaction(async (session) => {
      await proposalsRepo.update(p.id, input.expectedVersion, { archivedAt: new Date() }, decision(actor, 'archived', p.currentVersionNumber), { session })
      await record(
        actor,
        { action: 'proposal.archive', entity: 'proposal', entityId: p.id, buIds: [p.buId], before: { archived: false }, after: { archived: true } },
        { session },
      )
    })
  },

  /** Propostas ganhas da mesma BU e cliente, com o valor do contrato (Select "Contrato anterior"). */
  async renewalCandidates(actor: Actor, raw: { buId: string; clientId: string }): Promise<{ id: string; title: string; grossCents: number | null }[]> {
    assertCan(actor, 'proposal.edit', { buId: raw.buId })
    const won = await proposalsRepo.listWon(raw.buId, raw.clientId)
    return Promise.all(won.map(async (p) => ({ id: p.id, title: p.title, grossCents: await wonGross(p) })))
  },

  /** Opções da criação: BUs em que o actor edita propostas e clientes ativos. */
  async formOptions(actor: Actor): Promise<{ businessUnits: { id: string; name: string }[]; clients: { id: string; name: string }[] }> {
    assertCan(actor, 'proposal.edit')
    const ids = visibleBuIds(actor, 'proposal.edit')
    const [bus, clients] = await Promise.all([
      ids === null ? businessUnitsRepo.listActive() : businessUnitsRepo.listByIds(ids),
      clientsRepo.list(),
    ])
    return {
      businessUnits: bus.filter((b) => !b.archivedAt).map((b) => ({ id: b.id, name: b.name })),
      clients: clients.filter((c) => !c.archivedAt).map((c) => ({ id: c.id, name: c.name })),
    }
  },
}

function clientsActive(clients: readonly { id: string; archivedAt: Date | null }[], id: string): boolean {
  const c = clients.find((x) => x.id === id)
  return !!c && c.archivedAt === null
}
