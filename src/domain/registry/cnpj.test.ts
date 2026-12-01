import { describe, expect, it } from 'vitest'
import { formatCnpj, isValidCnpj, normalizeCnpj } from './cnpj'

describe('CNPJ', () => {
  it.each(['11.222.333/0001-81', '11222333000181', '45.997.418/0001-53'])('válido: %s', (c) => {
    expect(isValidCnpj(c)).toBe(true)
  })

  it.each(['11.222.333/0001-82', '11111111111111', '123', '', '11.222.333/0001'])(
    'inválido: %s',
    (c) => {
      expect(isValidCnpj(c)).toBe(false)
    },
  )

  it('normaliza para dígitos e formata com máscara', () => {
    expect(normalizeCnpj('11.222.333/0001-81')).toBe('11222333000181')
    expect(formatCnpj('11222333000181')).toBe('11.222.333/0001-81')
    expect(() => normalizeCnpj('00.000.000/0000-01')).toThrow(
      expect.objectContaining({ code: 'invalid_cnpj' }),
    )
  })
})
