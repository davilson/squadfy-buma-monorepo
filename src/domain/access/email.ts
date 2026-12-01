import { DomainError } from '../shared/errors'

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function normalizeDomain(domain: string): string {
  return domain.trim().toLowerCase().replace(/^@/, '')
}

/** Compara o domínio exato depois do último "@" (sub.dominio.com não passa por dominio.com). */
export function isEmailInDomain(email: string, allowedDomain: string): boolean {
  const normalized = normalizeEmail(email)
  const at = normalized.lastIndexOf('@')
  if (at <= 0 || at === normalized.length - 1) return false
  return normalized.slice(at + 1) === normalizeDomain(allowedDomain)
}

export function assertEmailInDomain(email: string, allowedDomain: string): string {
  if (!isEmailInDomain(email, allowedDomain)) {
    throw new DomainError('email_domain_not_allowed', 'email outside allowed domain')
  }
  return normalizeEmail(email)
}
