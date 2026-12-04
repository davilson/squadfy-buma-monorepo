const TZ = 'America/Sao_Paulo'

const dateTime = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TZ,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const date = new Intl.DateTimeFormat('pt-BR', {
  timeZone: TZ,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))
export const formatDate = (iso: string) => date.format(new Date(iso))

/** Dinheiro e percentuais: delegam ao domínio (ADR-003) — formatação só na borda da UI. */
export { formatAmount, formatBRL, formatBp } from '@/domain/money'

/**
 * Moeda resumida para cards e KPIs (content-guidelines): "R$ 540 mil", "R$ 4,3 mi". Mesmo número de
 * casas no grupo: mil sem casa, milhão com 1 casa. Abaixo de mil, valor inteiro.
 */
export type CompactUnit = 'mi' | 'mil' | 'un'

/** Unidade comum de um grupo de valores (mesmo número de casas no grupo — content-guidelines). */
export function compactUnit(values: readonly number[]): CompactUnit {
  const max = Math.max(0, ...values.map((v) => Math.abs(v) / 100))
  return max >= 1_000_000 ? 'mi' : max >= 1_000 ? 'mil' : 'un'
}

export function formatBRLCompact(cents: number, unit: CompactUnit = compactUnit([cents]), opts: { spoken?: boolean } = {}): string {
  const sign = cents < 0 ? '−' : ''
  const reais = Math.abs(cents) / 100
  const fmt = (n: number, d: number) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n)
  if (unit === 'mi') {
    const v = Math.round(reais / 100_000) / 10
    return `${sign}R$ ${fmt(v, 1)} ${opts.spoken ? (v >= 2 ? 'milhões' : 'milhão') : 'mi'}`
  }
  if (unit === 'mil') return `${sign}R$ ${fmt(Math.round(reais / 1_000), 0)} mil`
  return `${sign}R$ ${fmt(Math.round(reais), 0)}`
}

/** "há 2 dias" / "Editado hoje" (relativo curto, content-guidelines). */
export function relativeDays(iso: string, now = new Date()): number {
  const day = (d: Date) => Math.floor(new Date(d.toLocaleDateString('en-CA', { timeZone: TZ })).getTime() / 86_400_000)
  return day(now) - day(new Date(iso))
}

/** 325 → "3,25" (FTE em centésimos). */
export const formatFte = (hundredths: number) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(hundredths / 100)

/** −170 bp → "−1,7 pp" (diferença de margem). */
export function formatPp(bp: number): string {
  const v = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(bp) / 100)
  return `${bp < 0 ? '−' : bp > 0 ? '+' : ''}${v} pp`
}
