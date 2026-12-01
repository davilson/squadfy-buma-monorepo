import { adjustByBp, type Bp } from '../money/bp'
import { cents, sumCents, ZERO_CENTS, type Cents } from '../money/cents'
import { MONTH_COUNT, type MonthIndex } from './fiscal-year'

/** Uma posição por mês do ano fiscal; índice 0 = janeiro. */
export type MonthlyGrid<T> = readonly [T, T, T, T, T, T, T, T, T, T, T, T]

export function isMonthlyGrid<T>(values: readonly T[]): values is MonthlyGrid<T> {
  return values.length === MONTH_COUNT
}

export function toMonthlyGrid<T>(values: readonly T[]): MonthlyGrid<T> {
  if (!isMonthlyGrid(values)) throw new RangeError(`monthly grid needs ${MONTH_COUNT} values, got ${values.length}`)
  return values
}

export function grid<T>(fill: (month: MonthIndex) => T): MonthlyGrid<T> {
  return toMonthlyGrid(Array.from({ length: MONTH_COUNT }, (_, i) => fill(i as MonthIndex)))
}

export function mapGrid<T, U>(values: MonthlyGrid<T>, fn: (value: T, month: MonthIndex) => U): MonthlyGrid<U> {
  return toMonthlyGrid(values.map((v, i) => fn(v, i as MonthIndex)))
}

export const zeroGrid = (): MonthlyGrid<Cents> => grid(() => ZERO_CENTS)

export function sumGrid(values: MonthlyGrid<Cents>): Cents {
  return sumCents(values)
}

/** Copia um ano para o seguinte, mês a mês, com reajuste opcional arredondado por célula. */
export function copyGrid(values: MonthlyGrid<Cents>, adjust?: Bp): MonthlyGrid<Cents> {
  return mapGrid(values, (v) => (adjust ? adjustByBp(v, adjust) : v))
}

/** Distribui um valor anual em 12 meses; os centavos que sobram vão para os primeiros meses. */
export function fillEvenly(annual: Cents): MonthlyGrid<Cents> {
  if (annual < 0) throw new RangeError('annual value must be >= 0')
  const base = Math.floor(annual / MONTH_COUNT)
  const rest = annual - base * MONTH_COUNT
  return grid((m) => cents(base + (m < rest ? 1 : 0)))
}

/** "Preencher até dezembro": copia o valor do mês `from` para os meses seguintes. */
export function fillToEnd<T>(values: MonthlyGrid<T>, from: MonthIndex): MonthlyGrid<T> {
  const value = values[from]
  return mapGrid(values, (v, m) => (m > from ? value : v))
}

/** Meses cujo valor difere do mês anterior (marcador de mudança da MonthlyGrid). Janeiro nunca. */
export function changedFromPrevious<T>(values: MonthlyGrid<T>, equals: (a: T, b: T) => boolean = Object.is): MonthlyGrid<boolean> {
  return mapGrid(values, (v, m) => m > 0 && !equals(v, values[(m - 1) as MonthIndex]))
}
