import type { Bp } from '../money/bp'
import type { Cents } from '../money/cents'

/** Tipos de componente de uma proposta (ADR-010; SALES_PROCESS). No máximo 1 de cada por cenário. */
export const COMPONENT_KINDS = ['squad', 'infra', 'licenses', 'vendors', 'media_other'] as const
export type ComponentKind = (typeof COMPONENT_KINDS)[number]

export function isComponentKind(value: unknown): value is ComponentKind {
  return typeof value === 'string' && (COMPONENT_KINDS as readonly string[]).includes(value)
}

/** Desconto em % (bp) **ou** em R$ (centavos), nunca os dois (context regra 2). */
export type Discount = { readonly kind: 'bp'; readonly value: Bp } | { readonly kind: 'cents'; readonly value: Cents }

export const NO_DISCOUNT: Discount = { kind: 'cents', value: 0 as Cents }

/** Tipo do item do Squad: pessoa nomeada, perfil genérico (custo médio) ou vaga (custo médio, "contratar"). */
export const SQUAD_ITEM_KINDS = ['provider', 'profile', 'hire'] as const
export type SquadItemKind = (typeof SQUAD_ITEM_KINDS)[number]

export interface SquadItemInput {
  readonly id: string
  readonly kind: SquadItemKind
  /** Obrigatório quando `kind === 'provider'`. */
  readonly providerId?: string | null
  /** Cargo + nível (no cadastro, um `Position` já carrega o nível). */
  readonly positionId: string
  readonly dedicationBp: Bp
  /** Mês de início relativo ao início da proposta (0 = primeiro mês). */
  readonly startOffset: number
  readonly months: number
}

export const DIRECT_COST_RECURRENCES = ['monthly', 'one_time'] as const
export type DirectCostRecurrence = (typeof DIRECT_COST_RECURRENCES)[number]

export interface DirectCostInput {
  readonly id: string
  readonly description: string
  readonly amountCents: Cents
  readonly recurrence: DirectCostRecurrence
}

export interface ComponentInput {
  readonly kind: ComponentKind
  readonly markupBp: Bp
  readonly discount: Discount
  readonly taxRateBp: Bp
  readonly squadItems: readonly SquadItemInput[]
  readonly directCosts: readonly DirectCostInput[]
}

export interface ScenarioInput {
  readonly components: readonly ComponentInput[]
}

/** Chave de custo: pessoa nomeada usa o próprio custo; perfil e vaga usam a média do cargo + nível. */
export function costKeyOf(item: Pick<SquadItemInput, 'kind' | 'providerId' | 'positionId'>): string {
  if (item.kind === 'provider') {
    if (!item.providerId) throw new RangeError('provider item needs providerId')
    return `provider:${item.providerId}`
  }
  return `average:${item.positionId}`
}
