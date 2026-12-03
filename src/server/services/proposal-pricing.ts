import 'server-only'
import type { Bp } from '@/domain/money/bp'
import { POSITION_LEVELS } from '@/domain/registry/positions'
import type { ScenarioInput } from '@/domain/pricing/components'
import { period, yearMonth, type YearMonth } from '@/domain/pricing/period'
import { proposalPricing, type PricingResult } from '@/domain/pricing/proposal-pricing'
import { CURRENT_ROUNDING_POLICY } from '@/domain/pricing/rounding'
import { snapshotCostsOf, type VersionSnapshot } from '@/domain/proposal/snapshot'
import { DomainError, isDomainError } from '@/domain/shared/errors'
import type { DbSession } from '@/server/db/transaction'
import { buGoalsRepo } from '@/server/repositories/bu-goals'
import { positionsRepo } from '@/server/repositories/positions'
import type { ProposalVersion, Scenario } from '@/server/repositories/proposal-versions'
import type { Proposal } from '@/server/repositories/proposals'
import { providersRepo } from '@/server/repositories/providers'
import { loadCostInputs, type CostInputs } from './cost-inputs'
import type { NameMaps } from './dto/proposal'
import { pricingDefaultsService } from './pricing-defaults'

type Opts = { session?: DbSession }

/** Erros de cálculo que um cenário salvo pode passar a ter quando o cadastro muda (rascunho vivo). */
const SCENARIO_ERRORS = new Set(['discount_exceeds_value', 'item_outside_period', 'invalid_tax_rate', 'validation_error'])

export function periodOf(p: Pick<Proposal, 'startYear' | 'startMonth' | 'durationMonths'>): readonly YearMonth[] {
  return period(yearMonth(p.startYear, p.startMonth), p.durationMonths)
}

export const activeScenarios = (v: ProposalVersion): Scenario[] => v.scenarios.filter((s) => s.archivedAt === null)

export function primaryOf(v: ProposalVersion): Scenario {
  const primary = v.scenarios.find((s) => s.isPrimary && s.archivedAt === null)
  if (!primary) throw new DomainError('primary_scenario_required', 'version without primary scenario')
  return primary
}

export interface MarginTarget {
  bp: Bp
  fiscalYear: number
  revision: number
}

/** Meta de margem da BU no ano fiscal do mês de início (regra 7). */
export async function marginTargetOf(p: Pick<Proposal, 'buId' | 'startYear'>, opts: Opts = {}): Promise<MarginTarget | null> {
  const plan = await buGoalsRepo.current(p.buId, p.startYear, opts)
  return plan ? { bp: plan.payload.marginTargetBp, fiscalYear: plan.fiscalYear, revision: plan.revision } : null
}

export interface PricedScenario {
  scenario: Scenario
  result: PricingResult | null
  error: string | null
}

export interface PricedVersion {
  scenarios: PricedScenario[]
  target: MarginTarget | null
  /** Insumos usados (só no cálculo ao vivo): o envio os grava no snapshot. */
  inputs: CostInputs | null
}

function priceOne(scenario: ScenarioInput, ctx: Parameters<typeof proposalPricing>[1]): { result: PricingResult | null; error: string | null } {
  try {
    return { result: proposalPricing(scenario, ctx), error: null }
  } catch (error) {
    if (isDomainError(error) && SCENARIO_ERRORS.has(error.code)) return { result: null, error: error.code }
    throw error
  }
}

/**
 * Calcula os cenários de uma versão. Congelada → resultado gravado no snapshot (número do passado
 * não muda — ADR-008). Rascunho → custos vigentes (rascunho é vivo).
 * `withReference` só para quem tem `person.salary.view` (alerta de referência é dado de salário).
 */
export async function priceVersion(
  p: Proposal,
  v: ProposalVersion,
  o: { withReference: boolean; scenarios?: Scenario[] } & Opts,
): Promise<PricedVersion> {
  const list = o.scenarios ?? activeScenarios(v)
  if (v.frozenAt && v.snapshot) {
    const byId = new Map(v.snapshot.scenarios.map((s) => [s.scenarioId, s.result]))
    return {
      scenarios: list.map((s) => ({ scenario: s, result: byId.get(s.id) ?? null, error: null })),
      target: v.snapshot.marginTarget
        ? { bp: v.snapshot.marginTarget.bp, fiscalYear: v.snapshot.marginTarget.fiscalYear, revision: v.snapshot.marginTarget.revision }
        : null,
      inputs: null,
    }
  }
  const proposalPeriod = periodOf(p)
  const [inputs, target] = await Promise.all([
    loadCostInputs(
      { buId: p.buId, period: proposalPeriod, items: list.flatMap((s) => s.components.flatMap((c) => c.squadItems)), withReference: o.withReference },
      o,
    ),
    marginTargetOf(p, o),
  ])
  return {
    inputs,
    target,
    scenarios: list.map((s) => ({
      scenario: s,
      ...priceOne(s, {
        period: proposalPeriod,
        resolveCost: inputs.resolveCost,
        marginTargetBp: target?.bp ?? null,
        ...(inputs.referencePrice ? { referencePrice: inputs.referencePrice } : {}),
      }),
    })),
  }
}

/** Snapshot completo da versão no envio (regra 13). Sempre com referência (é auditoria, fica no banco). */
export async function buildSnapshot(p: Proposal, v: ProposalVersion, opts: Opts = {}): Promise<{ snapshot: VersionSnapshot; priced: PricedVersion }> {
  const priced = await priceVersion(p, v, { withReference: true, ...opts })
  const inputs = priced.inputs
  if (!inputs) throw new DomainError('version_frozen', 'version already frozen')
  const failed = priced.scenarios.find((s) => !s.result)
  if (failed) throw new DomainError(failed.error === 'discount_exceeds_value' ? 'discount_exceeds_value' : 'submission_blocked', 'scenario cannot be priced')
  const defaults = await pricingDefaultsService.resolve(p.startYear, opts)
  return {
    priced,
    snapshot: {
      referenceDate: new Date().toISOString().slice(0, 10),
      rounding: CURRENT_ROUNDING_POLICY,
      marginTarget: priced.target ? { buId: p.buId, fiscalYear: priced.target.fiscalYear, revision: priced.target.revision, bp: priced.target.bp } : null,
      defaults: v.defaultsRef ?? (defaults.source ? { fiscalYear: defaults.source.fiscalYear, revision: defaults.source.revision } : null),
      referenceTable: [...inputs.referenceTable],
      referencePrices: [...inputs.referencePrices],
      scenarios: priced.scenarios.map((s) => ({
        scenarioId: s.scenario.id,
        costs: snapshotCostsOf(s.scenario, s.result as PricingResult, inputs.sourceOf),
        result: s.result as PricingResult,
      })),
    },
  }
}

const LEVEL_LABEL: Record<(typeof POSITION_LEVELS)[number], string> = { junior: 'Júnior', mid: 'Pleno', senior: 'Sênior' }

/** Nomes de pessoas (da BU) e de cargos para os DTOs. Nome de pessoa não é dado sensível. */
export async function nameMaps(buIds: readonly string[], opts: Opts = {}): Promise<NameMaps> {
  const [providers, positions] = await Promise.all([
    providersRepo.list({ buIds: [...new Set(buIds)] }, opts),
    positionsRepo.list({ ...opts, includeArchived: true }),
  ])
  return {
    providers: new Map(providers.map((p) => [p.id as string, p.name])),
    positions: new Map(positions.map((p) => [p.id as string, `${p.name} · ${LEVEL_LABEL[p.level]}`])),
  }
}
