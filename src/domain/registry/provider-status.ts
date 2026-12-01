/** Status do prestador (context.md, item 8). `hiring` = vaga em contratação. */
export const PROVIDER_STATUSES = ['active', 'hiring', 'offboarded'] as const
export type ProviderStatus = (typeof PROVIDER_STATUSES)[number]

/** Status que bloqueiam arquivar BU/cargo (regra 20). */
export const BLOCKING_STATUSES: readonly ProviderStatus[] = ['active', 'hiring']

/** Só `active` entra no custo médio do cargo (regras 10 e 22). */
export const AVERAGE_COST_STATUSES: readonly ProviderStatus[] = ['active']

/** Desligados não são copiados para o ano seguinte (regra 12). */
export const COPYABLE_STATUSES: readonly ProviderStatus[] = ['active', 'hiring']
