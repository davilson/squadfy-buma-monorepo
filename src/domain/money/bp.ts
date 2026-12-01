import type { Brand } from '../shared/ids'
import { roundToCents, toDecimal, type Cents } from './cents'
import { Decimal } from './decimal'

/** Percentual em basis points: 1% = 100 bp (ADR-003). */
export type Bp = Brand<number, 'Bp'>

export const BP_PER_UNIT = 10_000

export function bp(value: number): Bp {
  if (!Number.isSafeInteger(value)) throw new RangeError(`bp must be a safe integer, got ${value}`)
  return value as Bp
}

/** Aplica um reajuste em bp a um valor: 8.400,00 com 600 bp → 8.904,00. Arredonda o resultado. */
export function adjustByBp(value: Cents, adjust: Bp): Cents {
  return roundToCents(toDecimal(value).mul(BP_PER_UNIT + adjust).div(BP_PER_UNIT))
}

/** Razão em bp, arredondada (ex.: margem). `null` quando o denominador é zero. */
export function ratioToBp(numerator: Decimal, denominator: Decimal): Bp | null {
  if (denominator.isZero()) return null
  return bp(numerator.div(denominator).mul(BP_PER_UNIT).toDecimalPlaces(0).toNumber())
}

/** "35,5" / "35.5" / "35,5%" → 3550. `null` se inválido ou com mais de 2 casas. */
export function parsePercent(input: string): Bp | null {
  const s = input.replace(/\s|%/g, '').replace('−', '-').replace(',', '.')
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null
  return bp(new Decimal(s).mul(100).toNumber())
}

/** 3550 → "35,5%" (1 casa, content-guidelines). Sinal de menos tipográfico. */
export function formatBp(value: Bp, opts: { decimals?: number; suffix?: boolean } = {}): string {
  const decimals = opts.decimals ?? 1
  const abs = new Decimal(Math.abs(value)).div(100).toFixed(decimals).replace('.', ',')
  return `${value < 0 ? '−' : ''}${abs}${opts.suffix === false ? '' : '%'}`
}
