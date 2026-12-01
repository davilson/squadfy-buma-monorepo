import { describe, expect, it } from 'vitest'
import { parseAuditSearchParams } from '@/server/services/audit'

describe('parseAuditSearchParams', () => {
  it('descarta só os campos inválidos e mantém os válidos', () => {
    expect(parseAuditSearchParams({ origin: 'bogus', from: '2026-11-10', to: 'lixo' })).toEqual({
      origin: 'all',
      from: '2026-11-10',
      to: undefined,
    })
  })

  it('array usa o primeiro valor', () => {
    expect(parseAuditSearchParams({ origin: ['agent', 'screen'] }).origin).toBe('agent')
  })

  it('cursor com 81 caracteres é descartado; com 80 é mantido', () => {
    expect(parseAuditSearchParams({ cursor: 'a'.repeat(81) }).cursor).toBeUndefined()
    expect(parseAuditSearchParams({ cursor: 'a'.repeat(80) }).cursor).toBe('a'.repeat(80))
  })

  it('vazio → origin all', () => {
    expect(parseAuditSearchParams({})).toEqual({ origin: 'all' })
  })
})
