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
  conflict: 'Outra pessoa alterou este registro enquanto você editava. Recarregue a página e tente de novo.',
  email_domain_not_allowed: 'Use uma conta Google do domínio da Squadfy.',
  not_invited: 'Seu acesso ainda não foi liberado. Peça um convite à Diretoria geral.',
  already_invited: 'Esse e-mail já tem acesso ou convite. Edite o acesso existente.',
  profile_deactivated: 'Seu acesso foi desativado. Fale com a Diretoria geral se precisar dele de volta.',
  bu_required: 'Diretor da BU precisa de ao menos uma BU.',
  unknown_business_unit: 'Uma das BUs escolhidas não existe mais. Recarregue a página.',
  cannot_deactivate_self: 'Você não pode desativar o próprio acesso.',
  last_general_director: 'É preciso manter ao menos uma Diretoria geral ativa.',
  role_not_assignable: 'Esse perfil ainda não pode ser atribuído.',
  internal_error: 'Algo deu errado do nosso lado. Tente de novo em instantes.',
}

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: DomainErrorCode | 'internal_error'; message: string; fieldErrors?: Record<string, string> }

/** Converte qualquer erro em resposta segura: nunca vaza mensagem interna nem dado sensível. */
export function toActionError(error: unknown, requestId?: string): Extract<ActionResult, { ok: false }> {
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of error.issues) fieldErrors[issue.path.join('.') || '_'] = issue.message
    return { ok: false, code: 'validation_error', message: ERROR_MESSAGES.validation_error, fieldErrors }
  }
  if (isDomainError(error)) {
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
