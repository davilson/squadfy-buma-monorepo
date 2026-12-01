'use client'

import { Loader2Icon } from 'lucide-react'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import type { AssignableRole } from '@/domain/access/roles'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { AccessFields, fieldErrorsFrom } from './access-fields'
import type { BuOption, UserActions } from './types'

export function InviteUserDialog({ businessUnits, inviteUser }: { businessUnits: BuOption[]; inviteUser: UserActions['inviteUser'] }) {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<AssignableRole>('bu_director')
  const defaultBuIds = businessUnits.length === 1 && businessUnits[0] ? [businessUnits[0].id] : []
  const [buIds, setBuIds] = useState<string[]>(defaultBuIds)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function reset() {
    setEmail('')
    setRole('bu_director')
    setBuIds(defaultBuIds)
    setErrors({})
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    startTransition(async () => {
      const result = await inviteUser({ email, role, buIds: role === 'bu_director' ? buIds : [] })
      if (result.ok) {
        toast.success(`Convite registrado para ${email.trim().toLowerCase()}. Avise a pessoa para entrar com o Google.`)
        reset()
        setOpen(false)
        return
      }
      const fieldErrors = fieldErrorsFrom(result)
      setErrors(fieldErrors)
      if (Object.keys(fieldErrors).length === 0) toast.error(result.message, { duration: Infinity })
    })
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (setOpen(o), o ? null : reset())}>
      <DialogTrigger asChild>
        <Button>Convidar pessoa</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Convidar pessoa</DialogTitle>
            <DialogDescription>
              A pessoa entra com a conta Google da Squadfy. O convite não envia e-mail: avise por fora.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-6">
            <Field data-invalid={!!errors.email || undefined}>
              <FieldLabel htmlFor="invite-email">E-mail</FieldLabel>
              <Input
                id="invite-email"
                type="email"
                autoComplete="off"
                placeholder="nome@squadfy.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email || undefined}
                aria-describedby="invite-email-help"
                required
              />
              {errors.email ? (
                <FieldError id="invite-email-help">{errors.email}</FieldError>
              ) : (
                <FieldDescription id="invite-email-help">Precisa ser do domínio da Squadfy.</FieldDescription>
              )}
            </Field>
            <AccessFields
              role={role}
              onRoleChange={setRole}
              buIds={buIds}
              onBuIdsChange={setBuIds}
              businessUnits={businessUnits}
              errors={errors}
            />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {pending ? 'Registrando convite…' : 'Registrar convite'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
