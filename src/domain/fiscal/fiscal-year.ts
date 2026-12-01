import type { Brand } from '../shared/ids'

/** Ano fiscal = ano civil (jan–dez), decisão de 01/12/2026. */
export type FiscalYear = Brand<number, 'FiscalYear'>

export const MIN_FISCAL_YEAR = 2000
export const MAX_FISCAL_YEAR = 2100

export function isFiscalYear(value: unknown): value is FiscalYear {
  return typeof value === 'number' && Number.isInteger(value) && value >= MIN_FISCAL_YEAR && value <= MAX_FISCAL_YEAR
}

export function fiscalYear(value: number): FiscalYear {
  if (!isFiscalYear(value)) throw new RangeError(`invalid fiscal year ${value}`)
  return value
}

export function fiscalYearOf(date: Date): FiscalYear {
  return fiscalYear(date.getFullYear())
}

export const MONTH_COUNT = 12
export const MONTH_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const
export type MonthIndex = (typeof MONTH_INDEXES)[number]

const SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const
const LONG = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

/** Cabeçalho de grade: (0, 2027) → "jan/27". */
export function monthLabel(month: MonthIndex, year: number): string {
  return `${SHORT[month]}/${String(year % 100).padStart(2, '0')}`
}

/** Nome por extenso para leitores de tela: (2, 2027) → "março de 2027". */
export function monthLongLabel(month: MonthIndex, year: number): string {
  return `${LONG[month]} de ${year}`
}

export function monthName(month: MonthIndex): string {
  return LONG[month]
}
