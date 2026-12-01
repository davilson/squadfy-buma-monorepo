'use client'

import { Loader2Icon } from 'lucide-react'
import { useTransition } from 'react'
import { toast } from 'sonner'
import { notifyError } from '@/components/feedback/notify'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { callAction } from './call-action'
import type { ActionResponse } from './types'

/** Arquivar com resumo do impacto (feedback-states: confirmação de ação irreversível). */
export function ArchiveDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  successMessage,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel: string
  successMessage: string
  onConfirm: () => Promise<ActionResponse>
}) {
  const [pending, start] = useTransition()
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <Button
            variant="destructive-outline"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const result = await callAction(onConfirm)
                if (result.ok) {
                  toast.success(successMessage)
                  onOpenChange(false)
                } else notifyError(result.message)
              })
            }
          >
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Item de menu "Arquivar" desabilitado com o motivo visível (DS: bloqueio não usa AlertDialog). */
export function blockedReasonText(count: number, what: string): string {
  return `${count} ${count === 1 ? 'prestador ativo ou em contratação' : 'prestadores ativos ou em contratação'}. ${what}`
}

/**
 * Item de menu bloqueado e ACESSÍVEL (A17): continua focável (`aria-disabled`, não `disabled`,
 * que o Radix pula no teclado), não executa nada e traz o motivo em texto oculto + Tooltip.
 */
export function BlockedMenuItem({ label, reason }: { label: string; reason: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <DropdownMenuItem
          aria-disabled="true"
          className="text-muted-foreground"
          onSelect={(e) => e.preventDefault()}
        >
          {label}
          <span className="sr-only">. Indisponível: {reason}</span>
        </DropdownMenuItem>
      </TooltipTrigger>
      <TooltipContent side="left">{reason}</TooltipContent>
    </Tooltip>
  )
}
