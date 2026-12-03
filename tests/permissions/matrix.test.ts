import { describe, expect, it } from 'vitest'
import { ROLES, type Role } from '@/domain/access/roles'
import { ALL_ACTIONS, type Action } from '@/server/authz/actions'
import { assertCan, can, visibleBuIds } from '@/server/authz/can'
import { navForActor } from '@/server/authz/nav'
import { POLICY } from '@/server/authz/policy'
import { fakeActor } from '../setup/factories'

/**
 * Tabela de docs/business-context/features/permissoes-auditoria.md, linha a linha.
 * Se o negócio mudar a tabela, este teste é o primeiro a mudar.
 *   GD = Diretoria geral · BUD = Diretor da BU · MGR = Gestor (futuro) · VIEW = Leitura (futuro)
 */
const EXPECTED: Record<Action, Record<Role, 'Sim' | 'Própria BU' | 'Atribuídas' | 'Próprio' | 'Não'>> = {
  'dashboard.view':       { general_director: 'Sim', bu_director: 'Própria BU', manager: 'Própria BU', viewer: 'Própria BU' },
  'person.salary.view':   { general_director: 'Sim', bu_director: 'Própria BU', manager: 'Não', viewer: 'Não' },
  'proposal.edit':        { general_director: 'Sim', bu_director: 'Própria BU', manager: 'Atribuídas', viewer: 'Não' },
  'proposal.approve':     { general_director: 'Não', bu_director: 'Própria BU', manager: 'Não', viewer: 'Não' },
  'proposal.set_outcome': { general_director: 'Sim', bu_director: 'Própria BU', manager: 'Não', viewer: 'Não' },
  'billing.register':     { general_director: 'Sim', bu_director: 'Própria BU', manager: 'Não', viewer: 'Não' },
  'pricing.edit':         { general_director: 'Sim', bu_director: 'Não', manager: 'Não', viewer: 'Não' },
  'mcp.connect':          { general_director: 'Próprio', bu_director: 'Próprio', manager: 'Próprio', viewer: 'Não' },
  'users.manage':         { general_director: 'Sim', bu_director: 'Não', manager: 'Não', viewer: 'Não' },
  'audit.view':           { general_director: 'Sim', bu_director: 'Própria BU', manager: 'Não', viewer: 'Não' },
  // Cadastros (épico 002, decisão 01/12/2026)
  'registry.view':        { general_director: 'Sim', bu_director: 'Própria BU', manager: 'Própria BU', viewer: 'Não' },
  'registry.edit':        { general_director: 'Sim', bu_director: 'Própria BU', manager: 'Não', viewer: 'Não' },
  // Propostas (épico 003, decisão 01/12/2026): ver segue o escopo do dashboard
  'proposal.view':        { general_director: 'Sim', bu_director: 'Própria BU', manager: 'Própria BU', viewer: 'Própria BU' },
}

const MINE = '0000000000000000000000aa'
const OTHER = '0000000000000000000000bb'

describe('matriz de permissões (perfil × ação)', () => {
  it('cobre todas as ações e perfis', () => {
    expect(Object.keys(EXPECTED).sort()).toEqual([...ALL_ACTIONS].sort())
    for (const role of ROLES) expect(Object.keys(POLICY[role]).sort()).toEqual([...ALL_ACTIONS].sort())
  })

  for (const action of ALL_ACTIONS) {
    for (const role of ROLES) {
      const expected = EXPECTED[action][role]
      it(`${role} · ${action} = ${expected}`, () => {
        const actor = fakeActor(role, [MINE])
        switch (expected) {
          case 'Sim':
            expect(can(actor, action)).toBe(true)
            expect(can(actor, action, { buId: OTHER })).toBe(true)
            break
          case 'Própria BU':
            expect(can(actor, action, { buId: MINE })).toBe(true)
            expect(can(actor, action, { buId: OTHER })).toBe(false)
            expect(can(actor, action, { buId: null })).toBe(false)
            break
          case 'Atribuídas':
            expect(can(actor, action, { assigneeId: actor.profileId })).toBe(true)
            expect(can(actor, action, { assigneeId: OTHER })).toBe(false)
            break
          case 'Próprio':
            expect(can(actor, action, { ownerProfileId: actor.profileId })).toBe(true)
            expect(can(actor, action, { ownerProfileId: OTHER })).toBe(false)
            break
          case 'Não':
            expect(can(actor, action)).toBe(false)
            expect(can(actor, action, { buId: MINE })).toBe(false)
            expect(() => assertCan(actor, action)).toThrowError(expect.objectContaining({ code: 'forbidden' }))
            break
        }
      })
    }
  }

  it('forbidden não revela o recurso', () => {
    try {
      assertCan(fakeActor('bu_director', [MINE]), 'proposal.edit', { buId: OTHER })
      expect.unreachable()
    } catch (e) {
      expect((e as Error).message).not.toContain(OTHER)
    }
  })

  it('visibleBuIds: Diretoria geral vê todas; Diretor da BU só as suas; sem permissão, nenhuma', () => {
    expect(visibleBuIds(fakeActor('general_director'), 'audit.view')).toBeNull()
    expect(visibleBuIds(fakeActor('bu_director', [MINE]), 'audit.view')).toEqual([MINE])
    expect(visibleBuIds(fakeActor('viewer', [MINE]), 'audit.view')).toEqual([])
  })

  it('navegação: só módulos permitidos (regra 15)', () => {
    expect(navForActor(fakeActor('general_director')).map((n) => n.href)).toEqual(['/propostas', '/cadastros', '/agentes/auditoria', '/usuarios'])
    expect(navForActor(fakeActor('bu_director', [MINE])).map((n) => n.href)).toEqual(['/propostas', '/cadastros', '/agentes/auditoria'])
    // Leitura vê só Propostas (epic-003: proposal.view segue o escopo do dashboard)
    expect(navForActor(fakeActor('viewer', [MINE])).map((n) => n.href)).toEqual(['/propostas'])
  })
})
