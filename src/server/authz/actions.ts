import 'server-only'

/**
 * Catálogo de ações autorizáveis. Inclui módulos futuros (decisão do épico 001): os próximos
 * épicos só passam a usar a ação; a matriz já está revisada contra permissoes-auditoria.md.
 */
export const ACTIONS = {
  // permissoes-auditoria.md — 8 permissões
  'dashboard.view': 'Ver dashboard e indicadores',
  'person.salary.view': 'Ver salário individual',
  'proposal.edit': 'Criar e editar propostas',
  'proposal.approve': 'Aprovar propostas',
  'proposal.set_outcome': 'Marcar ganha ou perdida',
  'billing.register': 'Registrar NF e recebimentos',
  'pricing.edit': 'Editar tabela de preço e metas',
  'mcp.connect': 'Conectar agentes via MCP',
  // Gestão de acesso e trilha (Fase 1)
  'users.manage': 'Gerenciar usuários e acessos',
  'audit.view': 'Ver auditoria',
  // Cadastros (épico 002): BUs/metas/tabela de referência seguem em pricing.edit
  'registry.view': 'Ver cadastros',
  'registry.edit': 'Editar cadastros (prestadores, cargos, itens, clientes)',
  // Propostas (épico 003): ver o funil e o detalhe; editar/aprovar/desfecho já existiam
  'proposal.view': 'Ver propostas',
} as const

export type Action = keyof typeof ACTIONS

export const ALL_ACTIONS = Object.keys(ACTIONS) as Action[]
