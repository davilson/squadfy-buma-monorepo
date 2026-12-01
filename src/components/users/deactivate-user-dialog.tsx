'use client'

import { Loader2Icon } from 'lucide-react'
import { useTransition } from 'react'
import { toast } from 'sonner'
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
import type { UserActions, UserRow } from './types'

/** Confirmação com impacto (feedback-states: verbo específico, nada de "Tem certeza?"). */
export function DeactivateUserDialog({
  user,
  deactivateUser,
  onOpenChange,
}: {
  user: UserRow
  deactivateUser: UserActions['deactivateUser']
  onOpenChange: (open: boolean) => void
}) {
  const [pending, startTransition] = useTransition()
  const who = user.name ?? user.email

  function confirm() {
    startTransition(async () => {
      const result = await deactivateUser({ id: user.id, version: user.version })
      if (result.ok) {
        toast.success(`Acesso de ${who} desativado. As sessões abertas foram encerradas.`)
        onOpenChange(false)
      } else {
        toast.error(result.message, { duration: Infinity })
      }
    })
  }

  return (
    <AlertDialog open onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Desativar acesso de {who}?</AlertDialogTitle>
          <AlertDialogDescription>
            Ao confirmar, {who} perde o acesso na hora e todas as sessões abertas são encerradas. O histórico fica guardado e você pode reativar depois.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button variant="destructive-outline" onClick={confirm} disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {pending ? 'Desativando…' : 'Desativar acesso'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
