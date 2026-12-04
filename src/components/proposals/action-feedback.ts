'use client'

import { notifyError } from '@/components/feedback/notify'
import type { ActionResponse } from './types'

export type ActionKind = 'submit' | 'decision' | 'revise' | 'status' | 'save' | 'archive' | 'scenarios'

/** Erros de ação (design.md › Estados por tela): toast persistente com o que houve + o que fazer. */
const MESSAGES: Record<ActionKind, string> = {
  submit: 'Não foi possível enviar a proposta para aprovação. Tente novamente.',
  decision: 'Não foi possível registrar a decisão. Tente novamente.',
  revise: 'Não foi possível criar a nova versão. Tente novamente.',
  status: 'Não foi possível atualizar o status da proposta. Tente novamente.',
  save: 'Não foi possível salvar as alterações. Tente novamente.',
  archive: 'Não foi possível arquivar o rascunho. Tente novamente.',
  scenarios: 'Não foi possível atualizar os cenários. Tente novamente.',
}

export const STALE_MESSAGE = 'A proposta mudou de status enquanto você decidia. Recarregue para ver o estado atual.'

/** Mostra o erro da ação; devolve `true` se tratou (o chamador não precisa fazer mais nada). */
export function reportActionError(kind: ActionKind, result: Extract<ActionResponse, { ok: false }>, reload: () => void): void {
  if (result.code === 'invalid_transition' || result.code === 'conflict') {
    notifyError(STALE_MESSAGE, { action: { label: 'Recarregar', onClick: reload } })
    return
  }
  if (result.code === 'timeout') {
    notifyError(result.message)
    return
  }
  notifyError(MESSAGES[kind])
}
