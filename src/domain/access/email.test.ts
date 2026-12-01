import { describe, expect, it } from 'vitest'
import { DomainError } from '../shared/errors'
import { assertEmailInDomain, isEmailInDomain, normalizeEmail } from './email'

describe('email', () => {
  it('normaliza espaços e caixa', () => {
    expect(normalizeEmail('  Ana.Silva@Squadfy.com.BR ')).toBe('ana.silva@squadfy.com.br')
  })

  it.each([
    ['ana@squadfy.com.br', 'squadfy.com.br', true],
    ['ANA@SQUADFY.COM.BR', 'squadfy.com.br', true],
    ['ana@squadfy.com.br', '@squadfy.com.br', true],
    ['ana@gmail.com', 'squadfy.com.br', false],
    ['ana@evil.squadfy.com.br', 'squadfy.com.br', false],
    ['ana@squadfy.com.br.evil.com', 'squadfy.com.br', false],
    ['ana@x.com@squadfy.com.br', 'squadfy.com.br', true],
    ['@squadfy.com.br', 'squadfy.com.br', false],
    ['ana@', 'squadfy.com.br', false],
    ['sem-arroba', 'squadfy.com.br', false],
  ])('isEmailInDomain(%s, %s) = %s', (email, domain, expected) => {
    expect(isEmailInDomain(email, domain)).toBe(expected)
  })

  it('assertEmailInDomain devolve o e-mail normalizado ou lança', () => {
    expect(assertEmailInDomain('Ana@Squadfy.com.br', 'squadfy.com.br')).toBe('ana@squadfy.com.br')
    expect(() => assertEmailInDomain('ana@gmail.com', 'squadfy.com.br')).toThrowError(
      expect.objectContaining({ code: 'email_domain_not_allowed' }) as DomainError,
    )
  })
})
