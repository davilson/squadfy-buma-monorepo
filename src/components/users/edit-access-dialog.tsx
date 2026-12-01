'use client'

import { Loader2Icon } from 'lucide-react'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { isAssignableRole, type AssignableRole } from '@/domain/access/roles'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FieldGroup } from '@/components/ui/field'
import { ROLE_LABELS } from '@/lib/labels'
import { AccessFields, fieldErrorsFrom } from './access-fields'
import type { BuOption, UserActions, UserRow } from './types'

export function EditAccessDialog({
  user,
  businessUnits,
  updateUserAccess,
  onOpenChange,
}: {
  user: UserRow
  businessUnits: BuOption[]
  updateUserAccess: UserActions['updateUserAccess']
  onOpenChange: (open: boolean) => void
}) {
  const assignable = isAssignableRole(user.role)
  const [role, setRole] = useState<AssignableRole>(isAssignableRole(user.role) ? user.role : 'bu_director')
  const [buIds, setBuIds] = useState<string[]>(user.buIds)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function submit(event: React.FormEvent) {
    event.preventDefault()
    startTransition(async () => {
      const result = await updateUserAccess({ id: user.id, version: user.version, role, buIds: role === 'bu_director' ? buIds : [] })
      if (result.ok) {
        toast.success(`Acesso de ${user.name ?? user.email} atualizado.`)
        onOpenChange(false)
        return
      }
      const fieldErrors = fieldErrorsFrom(result)
      setErrors(fieldErrors)
      if (Object.keys(fieldErrors).length === 0) toast.error(result.message, { duration: Infinity })
    })
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Editar acesso</DialogTitle>
            <DialogDescription>{user.name ? `${user.name} · ${user.email}` : user.email}</DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-6">
            {!assignable ? (
              <p role="note" className="rounded-lg border border-status-warn-border bg-status-warn px-4 py-3 text-status-warn-foreground">
                O perfil atual ({ROLE_LABELS[user.role]}) ainda não pode ser atribuído nesta versão. Salvar troca o perfil para o escolhido abaixo.
              </p>
            ) : null}
            <AccessFields role={role} onRoleChange={setRole} buIds={buIds} onBuIdsChange={setBuIds} businessUnits={businessUnits} errors={errors} />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {pending ? 'Salvando…' : 'Salvar acesso'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
