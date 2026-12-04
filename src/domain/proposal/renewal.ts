import { ratioToBp, type Bp } from '../money/bp'
import { cents, toDecimal, type Cents } from '../money/cents'

export interface RenewalDelta {
  /** contrato atual − contrato anterior (negativo = valor caiu). */
  readonly deltaCents: Cents
  /** Δ ÷ contrato anterior, em bp. `null` quando o anterior é zero. */
  readonly deltaBp: Bp | null
}

/** Renovação vs. contrato anterior (context regra 18). */
export function renewalDelta(currentGross: Cents, previousGross: Cents): RenewalDelta {
  const delta = cents(currentGross - previousGross)
  return { deltaCents: delta, deltaBp: ratioToBp(toDecimal(delta), toDecimal(previousGross)) }
}

/** Valor caiu → motivo obrigatório antes do envio. */
export function decreaseReasonRequired(delta: RenewalDelta | null): boolean {
  return delta !== null && delta.deltaCents < 0
}
