'use client'

import { toast } from 'sonner'

const REGION_ID = 'assertive-announcer'

/**
 * Região `aria-live="assertive"` para erros (accessibility.md: erros críticos assertive).
 * O Sonner fixa `polite` na região inteira; por isso o texto do erro também é escrito aqui.
 */
export function AssertiveAnnouncer() {
  return (
    <div id={REGION_ID} role="alert" aria-live="assertive" aria-atomic="true" className="sr-only" />
  )
}

function announce(message: string) {
  const region = typeof document === 'undefined' ? null : document.getElementById(REGION_ID)
  if (!region) return
  region.textContent = ''
  // Limpar e escrever no próximo frame garante que a mesma mensagem seja anunciada de novo.
  window.setTimeout(() => {
    region.textContent = message
  }, 50)
}

/** Toast de erro persistente (feedback-states) + anúncio assertive. */
export function notifyError(
  message: string,
  opts: { action?: { label: string; onClick: () => void } } = {},
) {
  announce(message)
  toast.error(message, { duration: Infinity, ...(opts.action ? { action: opts.action } : {}) })
}
