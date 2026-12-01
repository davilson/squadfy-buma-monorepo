import { describe, expect, it } from 'vitest'
import { asAuthUserId, asBusinessUnitId, asUserProfileId } from '../shared/ids'
import { activate, canSignIn, createInvite, deactivate, reactivate, updateAccess, type UserProfile } from './profile'

const now = new Date('2026-11-30T12:00:00Z')
const bu1 = asBusinessUnitId('bu1')

function profile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: asUserProfileId('p1'),
    email: 'ana@squadfy.com.br',
    authUserId: null,
    name: null,
    role: 'bu_director',
    buIds: [bu1],
    status: 'invited',
    invitedBy: null,
    invitedAt: now,
    activatedAt: null,
    archivedAt: null,
    version: 0,
    ...overrides,
  }
}

const code = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    return (e as { code?: string }).code
  }
  return undefined
}

describe('createInvite', () => {
  it('normaliza e-mail e BUs', () => {
    const invite = createInvite({ email: ' Ana@Squadfy.com.br', role: 'bu_director', buIds: [bu1, bu1], invitedBy: null, now })
    expect(invite).toEqual({
      email: 'ana@squadfy.com.br',
      role: 'bu_director',
      buIds: [bu1],
      status: 'invited',
      invitedBy: null,
      invitedAt: now,
    })
  })
  it('Diretor da BU sem BU é recusado', () => {
    expect(code(() => createInvite({ email: 'a@b.c', role: 'bu_director', buIds: [], invitedBy: null, now }))).toBe(
      'bu_required',
    )
  })
})

describe('transições', () => {
  it('activate: invited → active com vínculo ao usuário de auth', () => {
    expect(activate(profile(), { authUserId: asAuthUserId('u1'), name: 'Ana', now })).toEqual({
      status: 'active',
      authUserId: 'u1',
      name: 'Ana',
      activatedAt: now,
    })
    expect(code(() => activate(profile({ status: 'active' }), { authUserId: asAuthUserId('u1'), name: null, now }))).toBe(
      'invalid_transition',
    )
  })

  it('updateAccess: recusa perfil desativado', () => {
    expect(updateAccess(profile({ status: 'active' }), { role: 'general_director', buIds: [bu1] })).toEqual({
      role: 'general_director',
      buIds: [],
    })
    expect(code(() => updateAccess(profile({ status: 'deactivated' }), { role: 'bu_director', buIds: [bu1] }))).toBe(
      'invalid_transition',
    )
  })

  it('deactivate: arquiva sem apagar; não desativa duas vezes', () => {
    expect(deactivate(profile({ status: 'active' }), { now })).toEqual({ status: 'deactivated', archivedAt: now })
    expect(code(() => deactivate(profile({ status: 'deactivated' }), { now }))).toBe('invalid_transition')
  })

  it('reactivate: volta a active se já entrou, senão a invited', () => {
    expect(reactivate(profile({ status: 'deactivated', authUserId: asAuthUserId('u1') }))).toEqual({
      status: 'active',
      archivedAt: null,
    })
    expect(reactivate(profile({ status: 'deactivated' }))).toEqual({ status: 'invited', archivedAt: null })
    expect(code(() => reactivate(profile({ status: 'active' })))).toBe('invalid_transition')
  })
})

describe('canSignIn', () => {
  it.each([
    [null, false],
    [{ status: 'invited' as const }, true],
    [{ status: 'active' as const }, true],
    [{ status: 'deactivated' as const }, false],
  ])('%j → %s', (p, expected) => {
    expect(canSignIn(p)).toBe(expected)
  })
})
