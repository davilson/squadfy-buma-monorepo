import { DomainError } from '../shared/errors'

/** Só os 14 dígitos. */
export function cnpjDigits(input: string): string {
  return input.replace(/\D/g, '')
}

/** Dígitos verificadores do CNPJ (módulo 11). Rejeita sequências repetidas. */
export function isValidCnpj(input: string): boolean {
  const d = cnpjDigits(input)
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false
  const calc = (len: number) => {
    const weights =
      len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const sum = weights.reduce((acc, w, i) => acc + w * Number(d[i]), 0)
    const r = sum % 11
    return r < 2 ? 0 : 11 - r
  }
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13])
}

/** Normaliza e valida; inválido → `invalid_cnpj`. */
export function normalizeCnpj(input: string): string {
  if (!isValidCnpj(input)) throw new DomainError('invalid_cnpj', 'invalid cnpj')
  return cnpjDigits(input)
}

/** "12345678000195" → "12.345.678/0001-95". */
export function formatCnpj(digits: string): string {
  const d = cnpjDigits(digits)
  if (d.length !== 14) return digits
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`
}
