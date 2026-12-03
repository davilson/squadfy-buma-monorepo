'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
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

const plural = (n: number, unit: 'cell' | 'change') =>
  unit === 'cell' ? (n === 1 ? '1 célula' : `${n} células`) : n === 1 ? '1 alteração' : `${n} alterações`

/**
 * Confirmação "Descartar alterações?" — usada pelo botão da GridActionBar e ao sair da tela
 * (links internos e beforeunload) com a grade alterada.
 */
export function useDiscardGuard({
  dirty,
  changedCount,
  onDiscard,
  unit = 'cell',
}: {
  dirty: boolean
  changedCount: number
  onDiscard: () => void
  /** `change` para tabelas e formulários ("N alterações"), como a GridActionBar. */
  unit?: 'cell' | 'change'
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pendingHref, setPendingHref] = useState<string | null>(null)

  useEffect(() => {
    if (!dirty) return
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return
      const anchor = (e.target as HTMLElement | null)?.closest('a[href]')
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === '_blank') return
      const url = new URL(anchor.href, window.location.href)
      if (
        url.origin !== window.location.origin ||
        (url.pathname === window.location.pathname && url.hash)
      )
        return
      e.preventDefault()
      e.stopPropagation()
      setPendingHref(url.pathname + url.search)
      setOpen(true)
    }
    window.addEventListener('beforeunload', beforeUnload)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty])

  const dialog = (
    <AlertDialog open={open} onOpenChange={(o) => (setOpen(o), o ? null : setPendingHref(null))}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Descartar alterações?</AlertDialogTitle>
          <AlertDialogDescription>
            {unit === 'cell' ? `Você alterou ${plural(changedCount, unit)} e não salvou.` : `Você fez ${plural(changedCount, unit)} e não salvou.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Continuar editando</AlertDialogCancel>
          <Button
            variant="destructive-outline"
            onClick={() => {
              setOpen(false)
              onDiscard()
              if (pendingHref) router.push(pendingHref as Route)
              setPendingHref(null)
            }}
          >
            Descartar alterações
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  return { requestDiscard: () => setOpen(true), dialog }
}
