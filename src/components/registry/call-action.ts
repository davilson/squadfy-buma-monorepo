'use client'

import { notifyError } from '@/components/feedback/notify'
import type { ActionResponse } from './types'

export const ACTION_TIMEOUT_MS = 15_000

/** Ação síncrona com limite de 15 s (feedback-states: timeout → erro com "Tentar novamente"). */
export async function callAction<T>(
  fn: () => Promise<ActionResponse<T>>,
): Promise<ActionResponse<T>> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<ActionResponse<T>>((resolve) => {
    timer = setTimeout(
      () =>
        resolve({
          ok: false,
          code: 'timeout',
          message: 'A operação demorou mais que o esperado. Tente novamente.',
        }),
      ACTION_TIMEOUT_MS,
    )
  })
  try {
    return await Promise.race([fn(), timeout])
  } finally {
    clearTimeout(timer)
  }
}

/** Texto do conflito de revisão (design.md): cita quem salvou e quando, se o servidor informar. */
export function conflictMessage(
  details?: { savedBy?: string | null; savedAt?: string } | { clientName: string },
): string {
  if (details && 'savedAt' in details && details.savedBy && details.savedAt) {
    const time = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(details.savedAt))
    return `Esta grade foi alterada por ${details.savedBy} às ${time}. Recarregue para ver a revisão atual. Suas alterações não foram salvas.`
  }
  return 'Esta grade foi alterada por outra pessoa. Recarregue para ver a revisão atual. Suas alterações não foram salvas.'
}

/** Erro ao salvar uma grade: texto exato do design.md por tipo de falha. */
export function reportSaveError(
  result: Extract<ActionResponse, { ok: false }>,
  handlers: { reload: () => void; retry: () => void },
): void {
  if (result.code === 'conflict') {
    notifyError(conflictMessage(result.details), {
      action: { label: 'Recarregar', onClick: handlers.reload },
    })
  } else if (result.code === 'timeout') {
    notifyError(result.message, { action: { label: 'Tentar novamente', onClick: handlers.retry } })
  } else if (result.code === 'internal_error' || result.code === 'validation_error') {
    notifyError('Não foi possível salvar a grade. Tente novamente em instantes.', {
      action: { label: 'Tentar novamente', onClick: handlers.retry },
    })
  } else {
    notifyError(result.message)
  }
}
