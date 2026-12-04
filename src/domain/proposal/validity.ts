/** Alerta de validade a partir de 7 dias (BUSINESS_LOGIC §3). */
export const EXPIRY_WARNING_DAYS = 7

export type ValidityState = 'missing' | 'ok' | 'expiring' | 'expired'

export interface Validity {
  readonly state: ValidityState
  /** Dias até o vencimento (0 = vence hoje; negativo = vencida). `null` sem validade. */
  readonly daysLeft: number | null
}

const DAY_MS = 86_400_000
/** Dia civil em UTC: a validade é uma data (sem hora), gravada à meia-noite UTC. */
const dayNumber = (d: Date) => Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / DAY_MS)

/** Só exibição: não muda o status da proposta (context regra 19). */
export function validityState(validUntil: Date | null, today: Date): Validity {
  if (!validUntil) return { state: 'missing', daysLeft: null }
  const daysLeft = dayNumber(validUntil) - dayNumber(today)
  if (daysLeft < 0) return { state: 'expired', daysLeft }
  if (daysLeft <= EXPIRY_WARNING_DAYS) return { state: 'expiring', daysLeft }
  return { state: 'ok', daysLeft }
}
