export const DOMAIN_ERROR_CODES = [
  'unauthenticated',
  'forbidden',
  'not_found',
  'validation_error',
  'invalid_transition',
  'conflict',
  'email_domain_not_allowed',
  'not_invited',
  'already_invited',
  'profile_deactivated',
  'bu_required',
  'unknown_business_unit',
  'cannot_deactivate_self',
  'last_general_director',
  'role_not_assignable',
  'year_exists',
  'archive_blocked',
  'item_not_priced',
  'invalid_cnpj',
  'duplicate_cnpj',
  'duplicate_position',
  'duplicate_slug',
  'invalid_thresholds',
  'cost_not_available',
  'discount_exceeds_value',
  'invalid_tax_rate',
  'item_outside_period',
  'scenario_limit',
  'primary_scenario_required',
  'submission_blocked',
  'comment_required',
  'version_frozen',
] as const

export type DomainErrorCode = (typeof DOMAIN_ERROR_CODES)[number]

/**
 * Erro de regra de negócio. `message` é técnica (inglês, para log);
 * a mensagem para o usuário vem do mapa por `code` em src/server/services/errors.ts.
 * Nunca colocar dado sensível em `message` ou `details`.
 */
export class DomainError extends Error {
  readonly code: DomainErrorCode
  readonly details: Readonly<Record<string, unknown>> | undefined

  constructor(code: DomainErrorCode, message?: string, details?: Record<string, unknown>) {
    super(message ?? code)
    this.name = 'DomainError'
    this.code = code
    this.details = details
  }
}

export function isDomainError(error: unknown): error is DomainError {
  return error instanceof DomainError
}
