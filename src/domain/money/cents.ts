import type { Brand } from '../shared/ids'
import { Decimal } from './decimal'

/** Dinheiro em centavos inteiros (ADR-003). Nunca float para valor monetário. */
export type Cents = Brand<number, 'Cents'>

export const ZERO_CENTS = 0 as Cents

export function cents(value: number): Cents {
  if (!Number.isSafeInteger(value)) throw new RangeError(`cents must be a safe integer, got ${value}`)
  return value as Cents
}

export function isCents(value: unknown): value is Cents {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

/** Valor em centavos como Decimal, para compor cálculos sem perder precisão. */
export function toDecimal(value: Cents): Decimal {
  return new Decimal(value)
}

/** Arredonda um Decimal (em centavos) para centavos inteiros: único ponto de arredondamento. */
export function roundToCents(value: Decimal): Cents {
  return cents(value.toDecimalPlaces(0).toNumber())
}

export function sumCents(values: readonly Cents[]): Cents {
  return cents(values.reduce((acc, v) => acc + v, 0))
}

export function addCents(a: Cents, b: Cents): Cents {
  return cents(a + b)
}
