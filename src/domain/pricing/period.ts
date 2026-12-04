import { fiscalYear, monthLabel, type FiscalYear, type MonthIndex } from '../fiscal/fiscal-year'
import { DomainError } from '../shared/errors'

/** Duração de proposta aceita (1 a 60 meses). */
export const MIN_DURATION_MONTHS = 1
export const MAX_DURATION_MONTHS = 60

export interface YearMonth {
  readonly year: FiscalYear
  readonly month: MonthIndex
}

export function yearMonth(year: number, month: number): YearMonth {
  if (!Number.isInteger(month) || month < 0 || month > 11) throw new RangeError(`invalid month ${month}`)
  return { year: fiscalYear(year), month: month as MonthIndex }
}

export function addMonths(start: YearMonth, n: number): YearMonth {
  const total = start.year * 12 + start.month + n
  return yearMonth(Math.floor(total / 12), total % 12)
}

/** Meses da proposta, do início até o fim (inclusive). */
export function period(start: YearMonth, durationMonths: number): readonly YearMonth[] {
  if (!Number.isInteger(durationMonths) || durationMonths < MIN_DURATION_MONTHS || durationMonths > MAX_DURATION_MONTHS) {
    throw new DomainError('validation_error', 'invalid duration', { durationMonths })
  }
  return Array.from({ length: durationMonths }, (_, i) => addMonths(start, i))
}

/**
 * Meses cobertos por um item: começa em `startOffset` (0 = primeiro mês) e dura `months`.
 * Item que passa do fim da proposta → `item_outside_period` (o D8 ajusta antes de gravar).
 */
export function itemMonths(proposalPeriod: readonly YearMonth[], startOffset: number, months: number): readonly YearMonth[] {
  if (!Number.isInteger(startOffset) || !Number.isInteger(months) || startOffset < 0 || months < 1) {
    throw new DomainError('validation_error', 'invalid item period', { startOffset, months })
  }
  if (startOffset + months > proposalPeriod.length) {
    throw new DomainError('item_outside_period', 'item ends after proposal', { startOffset, months })
  }
  return proposalPeriod.slice(startOffset, startOffset + months)
}

/**
 * Ajusta um item para caber num período novo (D8 ao mudar início/duração): corta os meses que
 * passariam do fim. Item que começa depois do fim vira 1 mês no último mês.
 */
export function clampItemToPeriod(startOffset: number, months: number, durationMonths: number): { startOffset: number; months: number } {
  const start = Math.min(startOffset, durationMonths - 1)
  return { startOffset: start, months: Math.max(1, Math.min(months, durationMonths - start)) }
}

/** Anos fiscais tocados pelo período, em ordem. */
export function yearsOf(months: readonly YearMonth[]): FiscalYear[] {
  return [...new Set(months.map((m) => m.year))].sort((a, b) => a - b)
}

/** "jan/27 a dez/27" (content-guidelines › Período). */
export function periodLabel(months: readonly YearMonth[]): string {
  const first = months[0]
  const last = months[months.length - 1]
  if (!first || !last) return ''
  return `${monthLabel(first.month, first.year)} a ${monthLabel(last.month, last.year)}`
}
