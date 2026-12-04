import type { Role } from '@/domain/access/roles'
import type { ProfileStatus } from '@/domain/access/profile'
import type { PositionLevel } from '@/domain/registry/positions'

/** Textos de interface (pt-BR). Código em inglês; o usuário vê só estes rótulos. */
export const ROLE_LABELS: Record<Role, string> = {
  general_director: 'Diretoria geral',
  bu_director: 'Diretor da BU',
  manager: 'Gestor',
  viewer: 'Leitura',
}

export const STATUS_LABELS: Record<ProfileStatus, string> = {
  invited: 'Convite pendente',
  active: 'Ativo',
  deactivated: 'Desativado',
}

export const STATUS_TONE: Record<ProfileStatus, 'info' | 'ok' | 'neutral'> = {
  invited: 'info',
  active: 'ok',
  deactivated: 'neutral',
}

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  'user.invite': 'Convidou usuário',
  'user.activate': 'Primeiro acesso',
  'user.update_access': 'Alterou acesso',
  'user.deactivate': 'Desativou acesso',
  'user.reactivate': 'Reativou acesso',
  'seed.business_unit': 'Criou BU (carga inicial)',
  'seed.user_profile': 'Convidou usuário (carga inicial)',
  'business_unit.create': 'Cadastrou BU',
  'business_unit.update': 'Alterou BU',
  'business_unit.archive': 'Arquivou BU',
  'goal_plan.save': 'Salvou metas',
  'goal_plan.copy_year': 'Criou metas do ano a partir do anterior',
  'position.create': 'Cadastrou cargo',
  'position.update': 'Alterou cargo',
  'position.archive': 'Arquivou cargo',
  'reference_price.save': 'Salvou tabela de referência',
  'reference_price.copy_year': 'Criou tabela de referência do ano a partir do anterior',
  'cost_item.create': 'Cadastrou item de custo',
  'cost_item.update': 'Alterou item de custo',
  'cost_item.archive': 'Arquivou item de custo',
  'cost_item_price.save': 'Salvou preço de item',
  'cost_item_price.copy_year': 'Criou preços de itens do ano a partir do anterior',
  'provider.create': 'Cadastrou prestador',
  'provider.update': 'Alterou prestador',
  'provider_plan.save': 'Salvou plano do prestador',
  'provider_plan.copy_year': 'Criou plano do prestador a partir do ano anterior',
  'client.create': 'Cadastrou cliente',
  'client.update': 'Alterou cliente',
  'client.archive': 'Arquivou cliente',
  'pricing_defaults.save': 'Salvou padrões de precificação',
  'pricing_defaults.copy_year': 'Criou padrões de precificação do ano a partir do anterior',
  'proposal.create': 'Criou proposta',
  'proposal.update': 'Alterou dados gerais da proposta',
  'proposal.decrease_reason': 'Registrou motivo da redução',
  'proposal.archive': 'Arquivou proposta',
  'proposal.scenario_save': 'Salvou cenário',
  'proposal.scenario_add': 'Criou cenário',
  'proposal.scenario_rename': 'Renomeou cenário',
  'proposal.scenario_primary': 'Trocou o cenário principal',
  'proposal.scenario_archive': 'Arquivou cenário',
  'proposal.submit': 'Enviou proposta para aprovação',
  'proposal.approve': 'Aprovou proposta',
  'proposal.reject': 'Reprovou proposta',
  'proposal.revise': 'Revisou proposta',
  'proposal.mark_sent': 'Marcou proposta como enviada',
  'proposal.mark_negotiating': 'Marcou proposta em negociação',
  'proposal.mark_won': 'Marcou proposta como ganha',
  'proposal.mark_lost': 'Marcou proposta como perdida',
}

export const AUDIT_FIELD_LABELS: Record<string, string> = {
  email: 'E-mail',
  role: 'Perfil',
  buIds: 'BUs',
  status: 'Status',
  name: 'Nome',
  sessionsRevoked: 'Sessões encerradas',
  slug: 'Identificador',
  directorProfileId: 'Diretor responsável',
  archived: 'Arquivada',
  fiscalYear: 'Ano fiscal',
  revision: 'Revisão',
  annualRevenue: 'Receita anual (sem imposto)',
  marginTargetBp: 'Meta de margem (bp)',
  copiedFrom: 'Copiado de',
}

export const POSITION_LEVEL_LABELS: Record<PositionLevel, string> = {
  junior: 'Júnior',
  mid: 'Pleno',
  senior: 'Sênior',
}

export const COST_ITEM_TYPE_LABELS: Record<'tool' | 'benefit', string> = {
  tool: 'Ferramenta',
  benefit: 'Benefício',
}

export const PROVIDER_STATUS_LABELS: Record<'active' | 'hiring' | 'offboarded', string> = {
  active: 'Ativo',
  hiring: 'Em contratação',
  offboarded: 'Desligado',
}

export const PROVIDER_STATUS_TONE: Record<
  'active' | 'hiring' | 'offboarded',
  'ok' | 'info' | 'neutral'
> = {
  active: 'ok',
  hiring: 'info',
  offboarded: 'neutral',
}

/** Tipos de componente da proposta (design.md › Microcopy). */
export const COMPONENT_KIND_LABELS: Record<'squad' | 'infra' | 'licenses' | 'vendors' | 'media_other', string> = {
  squad: 'Squad',
  infra: 'Infra e cloud',
  licenses: 'Licenças e ferramentas',
  vendors: 'Fornecedores e terceiros',
  media_other: 'Mídia e outros',
}

export type ProposalStatusKey = 'draft' | 'in_approval' | 'approved' | 'sent' | 'negotiating' | 'won' | 'lost'

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatusKey, string> = {
  draft: 'Rascunho',
  in_approval: 'Em aprovação',
  approved: 'Aprovada',
  sent: 'Enviada',
  negotiating: 'Em negociação',
  won: 'Ganha',
  lost: 'Perdida',
}

export const PROPOSAL_STATUS_TONE: Record<ProposalStatusKey, 'ok' | 'info' | 'neutral'> = {
  draft: 'neutral',
  in_approval: 'info',
  approved: 'ok',
  sent: 'info',
  negotiating: 'info',
  won: 'ok',
  lost: 'neutral',
}

export const BILLING_MODEL_LABELS: Record<'monthly_allocation' | 'fixed_scope' | 'hour_bank', string> = {
  monthly_allocation: 'Alocação mensal',
  fixed_scope: 'Escopo fechado',
  hour_bank: 'Banco de horas',
}

export const LOSS_REASON_LABELS: Record<'price' | 'scope' | 'deadline' | 'competition' | 'other', string> = {
  price: 'Preço',
  scope: 'Escopo',
  deadline: 'Prazo',
  competition: 'Concorrência',
  other: 'Outro',
}

export const VERSION_OUTCOME_LABELS: Record<'approved' | 'rejected' | 'superseded', { label: string; tone: 'ok' | 'crit' | 'neutral' }> = {
  approved: { label: 'Aprovada', tone: 'ok' },
  rejected: { label: 'Reprovada', tone: 'crit' },
  superseded: { label: 'Substituída', tone: 'neutral' },
}
