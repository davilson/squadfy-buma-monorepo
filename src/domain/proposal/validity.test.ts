import { describe, expect, it } from 'vitest'
import { validityState } from './validity'

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`)
const today = new Date('2026-12-02T15:30:00.000Z')

describe('validityState', () => {
  it('sem validade', () => {
    expect(validityState(null, today)).toEqual({ state: 'missing', daysLeft: null })
  })

  it('mais de 7 dias: ok', () => {
    expect(validityState(day('2026-12-18'), today)).toEqual({ state: 'ok', daysLeft: 16 })
  })

  it('até 7 dias: vence em N dias (inclui hoje)', () => {
    expect(validityState(day('2026-12-09'), today)).toEqual({ state: 'expiring', daysLeft: 7 })
    expect(validityState(day('2026-12-02'), today)).toEqual({ state: 'expiring', daysLeft: 0 })
  })

  it('depois da data: vencida', () => {
    expect(validityState(day('2026-12-01'), today)).toEqual({ state: 'expired', daysLeft: -1 })
  })
})
