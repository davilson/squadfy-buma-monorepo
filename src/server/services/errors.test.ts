import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { DomainError } from '@/domain/shared/errors'
import { ERROR_MESSAGES, loginErrorMessage, toActionError } from './errors'

describe('loginErrorMessage', () => {
  it('undefined → null', () => {
    expect(loginErrorMessage(undefined)).toBeNull()
  })

  it('código conhecido → texto da tabela', () => {
    expect(loginErrorMessage('profile_deactivated')).toBe(ERROR_MESSAGES.profile_deactivated)
    expect(loginErrorMessage('internal_error')).toBe(ERROR_MESSAGES.internal_error)
  })

  it.each(['__proto__', 'toString', 'constructor', 'hasOwnProperty', 'xyz'])(
    '%s → mensagem genérica',
    (code) => {
      const msg = loginErrorMessage(code)
      expect(typeof msg).toBe('string')
      expect(msg).toMatch(/^Não foi possível entrar/)
    },
  )
})

describe('toActionError', () => {
  it('ZodError com path aninhado usa a chave "buIds.0"', () => {
    const result = z
      .object({ buIds: z.array(z.string().regex(/^a$/, 'inválido')) })
      .safeParse({ buIds: ['b'] })
    if (result.success) throw new Error('esperava falha')
    expect(toActionError(result.error)).toEqual({
      ok: false,
      code: 'validation_error',
      message: ERROR_MESSAGES.validation_error,
      fieldErrors: { 'buIds.0': 'inválido' },
    })
  })

  it('ZodError com path vazio usa a chave "_"', () => {
    const result = z.string().min(5, 'curto').safeParse('a')
    if (result.success) throw new Error('esperava falha')
    expect(toActionError(result.error)).toMatchObject({
      code: 'validation_error',
      fieldErrors: { _: 'curto' },
    })
  })

  it('throw de string vira internal_error genérico', () => {
    expect(toActionError('segredo interno')).toEqual({
      ok: false,
      code: 'internal_error',
      message: ERROR_MESSAGES.internal_error,
    })
  })

  it('DomainError devolve o texto da tabela, não a mensagem técnica', () => {
    const result = toActionError(new DomainError('conflict', 'stale version'))
    expect(result).toEqual({ ok: false, code: 'conflict', message: ERROR_MESSAGES.conflict })
  })
})
