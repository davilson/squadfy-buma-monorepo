import 'server-only'
import type { Role } from '@/domain/access/roles'
import type { Action } from './actions'

/**
 * Alcance de uma permissão:
 * - all: qualquer recurso
 * - own_bu: só recursos das BUs do actor
 * - assigned: só recursos atribuídos ao actor
 * - self: só o próprio actor (ex.: conectar o próprio agente)
 * - none: negado
 */
export type Scope = 'all' | 'own_bu' | 'assigned' | 'self' | 'none'

/**
 * Matriz perfil × ação — fonte: docs/business-context/features/permissoes-auditoria.md.
 * "Aprovar propostas" é negado à Diretoria geral (* exceto quando também é diretor da BU;
 * no MVP o perfil é único, então fica `none`).
 */
export const POLICY: Readonly<Record<Role, Readonly<Record<Action, Scope>>>> = {
  general_director: {
    'dashboard.view': 'all',
    'person.salary.view': 'all',
    'proposal.edit': 'all',
    'proposal.approve': 'none',
    'proposal.set_outcome': 'all',
    'billing.register': 'all',
    'pricing.edit': 'all',
    'mcp.connect': 'self',
    'users.manage': 'all',
    'audit.view': 'all',
    'registry.view': 'all',
    'registry.edit': 'all',
    'proposal.view': 'all',
  },
  bu_director: {
    'dashboard.view': 'own_bu',
    'person.salary.view': 'own_bu',
    'proposal.edit': 'own_bu',
    'proposal.approve': 'own_bu',
    'proposal.set_outcome': 'own_bu',
    'billing.register': 'own_bu',
    'pricing.edit': 'none',
    'mcp.connect': 'self',
    'users.manage': 'none',
    'audit.view': 'own_bu',
    'registry.view': 'own_bu',
    'registry.edit': 'own_bu',
    'proposal.view': 'own_bu',
  },
  manager: {
    'dashboard.view': 'own_bu',
    'person.salary.view': 'none',
    'proposal.edit': 'assigned',
    'proposal.approve': 'none',
    'proposal.set_outcome': 'none',
    'billing.register': 'none',
    'pricing.edit': 'none',
    'mcp.connect': 'self',
    'users.manage': 'none',
    'audit.view': 'none',
    'registry.view': 'own_bu',
    'registry.edit': 'none',
    'proposal.view': 'own_bu',
  },
  viewer: {
    'dashboard.view': 'own_bu',
    'person.salary.view': 'none',
    'proposal.edit': 'none',
    'proposal.approve': 'none',
    'proposal.set_outcome': 'none',
    'billing.register': 'none',
    'pricing.edit': 'none',
    'mcp.connect': 'none',
    'users.manage': 'none',
    'audit.view': 'none',
    'registry.view': 'none',
    'registry.edit': 'none',
    'proposal.view': 'own_bu',
  },
}

export function scopeOf(role: Role, action: Action): Scope {
  return POLICY[role][action]
}
