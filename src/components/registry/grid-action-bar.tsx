'use client'

import { Loader2Icon } from 'lucide-react'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

/** Conectividade do navegador (feedback-states: offline desabilita escrita). */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  )
}

export interface GridActionError {
  key: string
  message: string
  focus: () => void
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/**
 * GridActionBar (custom-components.md, DS 1.1.0): barra sticky do modo edição.
 * "Salvar" é o único botão `default` da tela enquanto ela está visível.
 */
export function GridActionBar({
  id,
  changedCount,
  errors,
  saving,
  onSave,
  onDiscard,
  notice,
  unit = 'cell',
}: {
  id: string
  changedCount: number
  errors: readonly GridActionError[]
  saving: boolean
  onSave: () => void
  onDiscard: () => void
  /** Aviso não bloqueante (ex.: valores colados além de dezembro). */
  notice?: string | null
  /** `cell` (grades: "N células alteradas") ou `change` (tabelas e formulários: "N alterações"). */
  unit?: 'cell' | 'change'
}) {
  const online = useOnline()
  const bar = useRef<HTMLDivElement>(null)
  // A barra é sticky no rodapé: reserva sua altura no scroll da página para o foco não ficar coberto (A23).
  useEffect(() => {
    const root = document.documentElement
    const height = bar.current?.offsetHeight ?? 88
    root.style.scrollPaddingBottom = `${height + 16}px`
    return () => {
      root.style.scrollPaddingBottom = ''
    }
  }, [])
  const disabledReason = !online
    ? 'Sem conexão. Alterações não serão salvas até reconectar.'
    : errors.length > 0
      ? unit === 'cell'
        ? 'Corrija as células com valor inválido.'
        : 'Corrija os campos com valor inválido.'
      : changedCount === 0
        ? 'Nenhuma alteração para salvar.'
        : null

  return (
    <div
      ref={bar}
      id={id}
      tabIndex={-1}
      className={cn(
        // Fade de entrada 150ms ease-out; sem animação com prefers-reduced-motion (motion-principles).
        'sticky bottom-0 z-20 -mx-1 mt-4 flex flex-wrap items-start justify-between gap-4 border-t border-border bg-card px-6 py-4 duration-150 ease-out motion-safe:animate-in motion-safe:fade-in-0',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2" aria-live="polite">
        <div className="flex flex-wrap items-center gap-3">
          {changedCount > 0 ? (
            <StatusBadge tone="info">
              {unit === 'cell'
                ? plural(changedCount, 'célula alterada', 'células alteradas')
                : plural(changedCount, 'alteração', 'alterações')}
            </StatusBadge>
          ) : null}
          {errors.length > 0 ? (
            <span className="text-sm text-status-crit-foreground">
              {unit === 'cell'
                ? plural(errors.length, 'célula com valor inválido', 'células com valor inválido')
                : plural(errors.length, 'campo com valor inválido', 'campos com valor inválido')}
            </span>
          ) : null}
        </div>
        {notice ? <p className="text-sm text-muted-foreground">{notice}</p> : null}
        {errors.length > 0 ? (
          <ul className="flex flex-col gap-1 text-sm">
            {errors.slice(0, 5).map((e) => (
              <li key={e.key}>
                <button
                  type="button"
                  onClick={e.focus}
                  className="text-left text-status-crit-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {e.message}
                </button>
              </li>
            ))}
            {errors.length > 5 ? (
              <li className="text-muted-foreground">e mais {errors.length - 5}.</li>
            ) : null}
          </ul>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" onClick={onDiscard} disabled={saving}>
          Descartar alterações
        </Button>
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={disabledReason ? 0 : -1}>
              <Button
                type="button"
                onClick={onSave}
                disabled={saving || !!disabledReason}
                aria-describedby={disabledReason ? `${id}-why` : undefined}
              >
                {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                {saving ? 'Salvando…' : 'Salvar'}
              </Button>
            </span>
          </TooltipTrigger>
          {disabledReason ? <TooltipContent>{disabledReason}</TooltipContent> : null}
        </Tooltip>
        {disabledReason ? (
          <span id={`${id}-why`} className="sr-only">
            {disabledReason}
          </span>
        ) : null}
      </div>
    </div>
  )
}
