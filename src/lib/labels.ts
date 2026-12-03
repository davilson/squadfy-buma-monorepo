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
