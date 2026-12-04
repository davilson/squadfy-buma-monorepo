import 'server-only'
import { ZodError } from 'zod'
import { isDomainError, type DomainErrorCode } from '@/domain/shared/errors'
import { log } from '@/server/log'

/** Mensagens para o usuário (pt-BR, tom do MESSAGING_FRAMEWORK): o que houve e o que fazer. */
export const ERROR_MESSAGES: Record<DomainErrorCode | 'internal_error', string> = {
  unauthenticated: 'Sua sessão expirou. Entre de novo para continuar.',
  forbidden: 'Você não tem permissão para fazer isso.',
  not_found: 'Não encontramos esse registro. Ele pode ter sido alterado; recarregue a página.',
  validation_error: 'Revise os campos destacados.',
  invalid_transition: 'Essa mudança não é possível no status atual. Recarregue a página e confira.',
  conflict:
    'Outra pessoa alterou este registro enquanto você editava. Recarregue a página e tente de novo.',
  email_domain_not_allowed: 'Use uma conta Google do domínio da Squadfy.',
  not_invited: 'Seu acesso ainda não foi liberado. Peça um convite à Diretoria geral.',
  already_invited: 'Esse e-mail já tem acesso ou convite. Edite o acesso existente.',
  profile_deactivated:
    'Seu acesso foi desativado. Fale com a Diretoria geral se precisar dele de volta.',
  bu_required: 'Diretor da BU precisa de ao menos uma BU.',
  unknown_business_unit: 'Uma das BUs escolhidas não existe mais. Recarregue a página.',
  cannot_deactivate_self: 'Você não pode desativar o próprio acesso.',
  last_general_director: 'É preciso manter ao menos uma Diretoria geral ativa.',
  role_not_assignable: 'Esse perfil ainda não pode ser atribuído.',
  year_exists: 'Esse ano já existe. Abra o ano para alterar os valores.',
  archive_blocked:
    'Não é possível arquivar: ainda há prestadores ativos ou em contratação vinculados. Altere-os primeiro.',
  item_not_priced:
    'Um dos itens não tem preço no mês escolhido. Cadastre o preço em Itens de custo.',
  invalid_cnpj: 'CNPJ inválido. Confira os 14 dígitos.',
  duplicate_cnpj: 'Já existe um cliente com este CNPJ.',
  duplicate_position:
    'Já existe esse cargo com esse nível. Escolha outro nível ou edite o cargo existente.',
  duplicate_slug: 'Já existe uma BU com esse identificador. Escolha outro.',
  invalid_thresholds: 'Revise os limites do semáforo: o de Atenção não pode passar do de No alvo.',
  cost_not_available:
    'Uma pessoa ou perfil não tem custo cadastrado. Escolha outro perfil ou cadastre o plano em Cadastros › Prestadores.',
  discount_exceeds_value: 'Desconto maior que o valor sem imposto. Reduza o desconto.',
  invalid_tax_rate: 'Informe um imposto menor que 100%.',
  item_outside_period: 'A pessoa termina depois do fim da proposta. Ajuste os meses.',
  scenario_limit: 'Limite de 4 cenários por versão. Arquive um cenário para criar outro.',
  primary_scenario_required: 'O cenário principal não pode ser arquivado. Defina outro principal antes.',
  submission_blocked: 'A proposta ainda não pode ser enviada. Resolva os itens indicados e tente de novo.',
  comment_required: 'Escreva um comentário para registrar a decisão.',
  version_frozen:
    'Esta versão está congelada desde o envio para aprovação. Revise a proposta para criar uma nova versão.',
  internal_error: 'Algo deu errado do nosso lado. Tente de novo em instantes.',
}

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | {
      ok: false
      code: DomainErrorCode | 'internal_error'
      message: string
      fieldErrors?: Record<string, string>
      /** `conflict`: quem salvou a revisão atual e quando; `duplicate_cnpj`: nome do cliente (nada sensível). */
      details?: { savedBy: string | null; savedAt: string } | { clientName: string }
    }

/** Converte qualquer erro em resposta segura: nunca vaza mensagem interna nem dado sensível. */
export function toActionError(
  error: unknown,
  requestId?: string,
): Extract<ActionResult, { ok: false }> {
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of error.issues) fieldErrors[issue.path.join('.') || '_'] = issue.message
    return {
      ok: false,
      code: 'validation_error',
      message: ERROR_MESSAGES.validation_error,
      fieldErrors,
    }
  }
  if (isDomainError(error)) {
    const d = error.details
    if (error.code === 'conflict' && d && typeof d.savedAt === 'string') {
      const savedBy = typeof d.savedBy === 'string' ? d.savedBy : null
      return {
        ok: false,
        code: error.code,
        message: ERROR_MESSAGES.conflict,
        details: { savedBy, savedAt: d.savedAt },
      }
    }
    if (error.code === 'duplicate_cnpj' && d && typeof d.clientName === 'string') {
      return { ok: false, code: error.code, message: ERROR_MESSAGES.duplicate_cnpj, details: { clientName: d.clientName } }
    }
    return { ok: false, code: error.code, message: ERROR_MESSAGES[error.code] }
  }
  log.error({ err: error, requestId }, 'unexpected error in action')
  return { ok: false, code: 'internal_error', message: ERROR_MESSAGES.internal_error }
}

export function loginErrorMessage(code: string | undefined): string | null {
  if (!code) return null
  // Object.hasOwn: `in` aceitaria chaves do prototype (?error=__proto__ / toString) e quebraria o render.
  if (Object.hasOwn(ERROR_MESSAGES, code)) return ERROR_MESSAGES[code as DomainErrorCode]
  return 'Não foi possível entrar. Tente de novo; se continuar, peça ajuda à Diretoria geral.'
}
