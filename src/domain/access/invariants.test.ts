import { describe, expect, it } from 'vitest'
import { asBusinessUnitId, asUserProfileId } from '../shared/ids'
import { assertKeepsAGeneralDirector, assertNotSelf, normalizeAccess } from './invariants'

const bu1 = asBusinessUnitId('bu1')
const bu2 = asBusinessUnitId('bu2')

const code = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    return (e as { code?: string }).code
  }
  return undefined
}

describe('normalizeAccess', () => {
  it('Diretoria geral não guarda BUs', () => {
    expect(normalizeAccess('general_director', [bu1, bu2])).toEqual([])
  })
  it('Diretor da BU exige ao menos uma BU e remove duplicatas', () => {
    expect(normalizeAccess('bu_director', [bu1, bu1, bu2])).toEqual([bu1, bu2])
    expect(code(() => normalizeAccess('bu_director', []))).toBe('bu_required')
  })
  it('Gestor e Leitura ainda não são atribuíveis', () => {
    expect(code(() => normalizeAccess('manager', [bu1]))).toBe('role_not_assignable')
    expect(code(() => normalizeAccess('viewer', [bu1]))).toBe('role_not_assignable')
  })
})

describe('assertNotSelf', () => {
  it('bloqueia desativar o próprio perfil', () => {
    expect(code(() => assertNotSelf(asUserProfileId('a'), asUserProfileId('a')))).toBe('cannot_deactivate_self')
    expect(() => assertNotSelf(asUserProfileId('a'), asUserProfileId('b'))).not.toThrow()
  })
})

describe('assertKeepsAGeneralDirector', () => {
  const gd = { role: 'general_director' as const, status: 'active' }
  it('bloqueia desativar a última Diretoria geral ativa', () => {
    expect(code(() => assertKeepsAGeneralDirector({ target: gd, nextRole: null, activeGeneralDirectors: 1 }))).toBe(
      'last_general_director',
    )
  })
  it('bloqueia rebaixar a última Diretoria geral ativa', () => {
    expect(
      code(() => assertKeepsAGeneralDirector({ target: gd, nextRole: 'bu_director', activeGeneralDirectors: 1 })),
    ).toBe('last_general_director')
  })
  it('permite quando há outra Diretoria geral ativa', () => {
    expect(() => assertKeepsAGeneralDirector({ target: gd, nextRole: null, activeGeneralDirectors: 2 })).not.toThrow()
  })
  it('permite manter o perfil de Diretoria geral', () => {
    expect(() =>
      assertKeepsAGeneralDirector({ target: gd, nextRole: 'general_director', activeGeneralDirectors: 1 }),
    ).not.toThrow()
  })
  it('não se aplica a Diretoria geral apenas convidada', () => {
    expect(() =>
      assertKeepsAGeneralDirector({ target: { ...gd, status: 'invited' }, nextRole: null, activeGeneralDirectors: 0 }),
    ).not.toThrow()
  })
})
