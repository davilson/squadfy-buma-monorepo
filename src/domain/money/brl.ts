import { cents, type Cents } from './cents'
import { Decimal } from './decimal'

/**
 * Converte texto em pt-BR para centavos. Aceita "8.400,00", "8400", "8400,5", "R$ 8.400,00",
 * "8.400" (milhar) e "8400.50" (colado de planilha em inglês). Rejeita mais de 2 casas.
 * Devolve `null` quando o texto não é um número válido.
 */
export function parseBRL(input: string): Cents | null {
  let s = input.replace(/R\$|\s| /g, '').replace('−', '-')
  if (s === '' || s === '-') return null
  const negative = s.startsWith('-')
  if (negative) s = s.slice(1)
  if (s.includes(',')) {
    if (!/^\d{1,3}(\.\d{3})*(,\d{0,2})?$|^\d+(,\d{0,2})?$/.test(s)) return null
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '')
  } else if (!/^\d+(\.\d{0,2})?$/.test(s)) {
    return null
  }
  if (s.endsWith('.')) s = s.slice(0, -1)
  const value = new Decimal(s).mul(100)
  if (!value.isInteger()) return null
  return cents(negative ? -value.toNumber() : value.toNumber())
}

const amountFormat = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const wholeFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** 840000 → "8.400,00" (sem símbolo; célula de grade). Sinal de menos tipográfico. */
export function formatAmount(value: Cents): string {
  const abs = amountFormat.format(Math.abs(value) / 100)
  return value < 0 ? `−${abs}` : abs
}

/** 840000 → "R$ 8.400,00"; `{ whole: true }` → "R$ 8.400" (painéis). */
export function formatBRL(value: Cents, opts: { whole?: boolean } = {}): string {
  const abs = opts.whole
    ? wholeFormat.format(new Decimal(Math.abs(value)).div(100).toDecimalPlaces(0).toNumber())
    : amountFormat.format(Math.abs(value) / 100)
  return `${value < 0 ? '−' : ''}R$ ${abs}`
}
