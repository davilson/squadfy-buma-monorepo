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
