import { bp, BP_PER_UNIT, ratioToBp, type Bp } from '../money/bp'
import { Decimal } from '../money/decimal'
import { DomainError } from '../shared/errors'
import { COMPONENT_KINDS, type ComponentKind } from './components'

/** Padrões de precificação de um ano fiscal (D5/D6, 01/12/2026). */
export interface PricingDefaults {
  readonly taxRateBp: Bp
  readonly markupBp: Readonly<Record<ComponentKind, Bp>>
}

/** Alíquota 20% e markup 50% em todos os componentes (seed e ano sem padrões). */
export const INITIAL_DEFAULTS: PricingDefaults = {
  taxRateBp: bp(2000),
  markupBp: { squad: bp(5000), infra: bp(5000), licenses: bp(5000), vendors: bp(5000), media_other: bp(5000) },
}

/** Markup acima disso (1.000%) é quase certamente erro de digitação. */
export const MAX_MARKUP_BP = bp(100_000)

export function validateDefaults(d: PricingDefaults): void {
  if (d.taxRateBp < 0 || d.taxRateBp >= BP_PER_UNIT) {
    throw new DomainError('invalid_tax_rate', 'tax rate must be in [0, 100%)', { taxRateBp: d.taxRateBp })
  }
  for (const kind of COMPONENT_KINDS) {
    const m = d.markupBp[kind]
    if (m < 0 || m > MAX_MARKUP_BP) throw new DomainError('validation_error', 'markup out of range', { kind })
  }
}

/** "Margem equivalente": o que o markup vira sobre o valor sem imposto, sem desconto (T8). */
export function equivalentMarginBp(markupBp: Bp): Bp {
  return ratioToBp(new Decimal(markupBp), new Decimal(BP_PER_UNIT + markupBp)) ?? bp(0)
}
