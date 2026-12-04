import 'server-only'
import type { Actor } from '@/server/auth/actor'
import type { Action } from './actions'
import { can } from './can'

export interface NavItem {
  href: '/propostas' | '/cadastros' | '/usuarios' | '/agentes/auditoria'
  label: string
  action: Action
}

/** Só módulos já implementados (regra 15 do épico). Os próximos épicos acrescentam itens aqui. */
const NAV_ITEMS: readonly NavItem[] = [
  { href: '/propostas', label: 'Propostas', action: 'proposal.view' },
  { href: '/cadastros', label: 'Cadastros e metas', action: 'registry.view' },
  { href: '/agentes/auditoria', label: 'Agentes e auditoria', action: 'audit.view' },
  { href: '/usuarios', label: 'Usuários e acessos', action: 'users.manage' },
]

export function navForActor(actor: Pick<Actor, 'role' | 'buIds' | 'profileId'>): NavItem[] {
  return NAV_ITEMS.filter((item) => can(actor, item.action))
}
