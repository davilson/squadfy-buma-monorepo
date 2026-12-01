'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useEffect, useMemo, useTransition } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { notifyError } from '@/components/feedback/notify'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { isValidCnpj } from '@/domain/registry/cnpj'
import { callAction } from './call-action'
import { applyServerErrors } from './form-errors'
import type { ActionResponse, ClientRow } from './types'

const MAX_CONTACTS = 30

const contact = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome do contato.')
    .max(160, 'Use no máximo 160 caracteres.'),
  email: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || z.email().safeParse(v).success,
      'E-mail inválido. Confira o endereço.',
    ),
  phone: z.string().trim().max(40, 'Use no máximo 40 caracteres.'),
  role: z.string().trim().max(80, 'Use no máximo 80 caracteres.'),
})
const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome do cliente.')
    .max(160, 'Use no máximo 160 caracteres.'),
  legalName: z
    .string()
    .trim()
    .min(1, 'Informe a razão social.')
    .max(200, 'Use no máximo 200 caracteres.'),
  cnpj: z.string().trim().refine(isValidCnpj, 'CNPJ inválido. Confira os 14 dígitos.'),
  contacts: z
    .array(contact)
    .max(MAX_CONTACTS, `Limite de ${MAX_CONTACTS} contatos. Remova um para adicionar outro.`),
})
type Values = z.infer<typeof schema>

export interface ClientActions {
  createClient: (input: Values) => Promise<ActionResponse>
  updateClient: (input: Values & { id: string; version: number }) => Promise<ActionResponse>
  archiveClient: (input: { id: string; version: number }) => Promise<ActionResponse>
}

/** Máscara do CNPJ enquanto digita: 12.345.678/0001-90. */
function maskCnpj(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 14)
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2')
}

/** Novo cliente / Editar dados (T6) em Sheet: formulário mais longo, contatos repetíveis. */
export function ClientDialog({
  open,
  onOpenChange,
  editing,
  actions,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: ClientRow | null
  actions: ClientActions
}) {
  const [pending, start] = useTransition()
  // `defaultValues` + reset ao abrir: `values` ressincroniza a cada render e apagava contatos novos.
  const initial = useMemo<Values>(
    () => ({
      name: editing?.name ?? '',
      legalName: editing?.legalName ?? '',
      cnpj: editing?.cnpj ?? '',
      contacts:
        editing?.contacts.map((c) => ({
          name: c.name,
          email: c.email ?? '',
          phone: c.phone ?? '',
          role: c.role ?? '',
        })) ?? [],
    }),
    [editing],
  )
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: initial,
  })
  useEffect(() => {
    if (open) form.reset(initial)
  }, [open, initial, form])
  const { register, control, handleSubmit, formState, setError } = form
  const contacts = useFieldArray({ control, name: 'contacts' })
  const e = formState.errors

  const submit = handleSubmit((values) =>
    start(async () => {
      const result = await callAction(() =>
        editing
          ? actions.updateClient({ ...values, id: editing.id, version: editing.version })
          : actions.createClient(values),
      )
      if (result.ok) {
        toast.success(editing ? 'Cliente atualizado.' : 'Cliente cadastrado.')
        onOpenChange(false)
        form.reset()
        return
      }
      if (result.code === 'duplicate_cnpj') {
        const name =
          result.details && 'clientName' in result.details ? result.details.clientName : null
        setError('cnpj', {
          message: name
            ? `Já existe um cliente com este CNPJ: ${name}.`
            : 'Já existe um cliente com este CNPJ.',
        })
        return
      }
      if (result.code === 'invalid_cnpj') {
        setError('cnpj', { message: 'CNPJ inválido. Confira os 14 dígitos.' })
        return
      }
      if (!applyServerErrors(result, setError, ['name', 'legalName', 'cnpj']))
        notifyError(result.message)
    }),
  )

  const text = (id: string, label: string, field: 'name' | 'legalName', placeholder?: string) => (
    <Field data-invalid={!!e[field] || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        placeholder={placeholder}
        {...register(field)}
        aria-invalid={!!e[field] || undefined}
        aria-describedby={e[field] ? `${id}-error` : undefined}
      />
      {e[field] ? <FieldError id={`${id}-error`}>{e[field]?.message}</FieldError> : null}
    </Field>
  )

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) form.reset()
      }}
    >
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} noValidate className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{editing ? 'Editar dados' : 'Novo cliente'}</SheetTitle>
            <SheetDescription>
              O cliente é usado nas propostas e projetos de qualquer BU.
            </SheetDescription>
          </SheetHeader>
          <FieldGroup className="flex-1 px-4 py-2">
            {text('client-name', 'Nome', 'name')}
            {text('client-legal', 'Razão social', 'legalName')}
            <Field data-invalid={!!e.cnpj || undefined}>
              <FieldLabel htmlFor="client-cnpj">CNPJ</FieldLabel>
              <Controller
                control={control}
                name="cnpj"
                render={({ field }) => (
                  <Input
                    id="client-cnpj"
                    inputMode="numeric"
                    placeholder="12.345.678/0001-90"
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onChange={(ev) => field.onChange(maskCnpj(ev.target.value))}
                    onBlur={field.onBlur}
                    aria-invalid={!!e.cnpj || undefined}
                    aria-describedby={e.cnpj ? 'client-cnpj-error' : undefined}
                    className="font-mono tabular-nums"
                  />
                )}
              />
              {e.cnpj ? <FieldError id="client-cnpj-error">{e.cnpj.message}</FieldError> : null}
            </Field>
            <FieldSet>
              <FieldLegend variant="label">Contatos</FieldLegend>
              {contacts.fields.map((f, i) => {
                const ce = e.contacts?.[i]
                const id = (k: string) => `contact-${i}-${k}`
                return (
                  <div
                    key={f.id}
                    role="group"
                    aria-label={`Contato ${i + 1}`}
                    className="flex flex-col gap-3 rounded-lg border border-border p-3"
                  >
                    <Field data-invalid={!!ce?.name || undefined}>
                      <FieldLabel htmlFor={id('name')}>Nome</FieldLabel>
                      <Input
                        id={id('name')}
                        {...register(`contacts.${i}.name`)}
                        aria-invalid={!!ce?.name || undefined}
                        aria-describedby={ce?.name ? `${id('name')}-error` : undefined}
                      />
                      {ce?.name ? (
                        <FieldError id={`${id('name')}-error`}>{ce.name.message}</FieldError>
                      ) : null}
                    </Field>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field data-invalid={!!ce?.email || undefined}>
                        <FieldLabel htmlFor={id('email')}>E-mail</FieldLabel>
                        <Input
                          id={id('email')}
                          type="email"
                          placeholder="Opcional"
                          {...register(`contacts.${i}.email`)}
                          aria-invalid={!!ce?.email || undefined}
                          aria-describedby={ce?.email ? `${id('email')}-error` : undefined}
                        />
                        {ce?.email ? (
                          <FieldError id={`${id('email')}-error`}>{ce.email.message}</FieldError>
                        ) : null}
                      </Field>
                      <Field>
                        <FieldLabel htmlFor={id('phone')}>Telefone</FieldLabel>
                        <Input
                          id={id('phone')}
                          type="tel"
                          placeholder="Opcional"
                          maxLength={40}
                          {...register(`contacts.${i}.phone`)}
                        />
                      </Field>
                    </div>
                    <Field>
                      <FieldLabel htmlFor={id('role')}>Papel</FieldLabel>
                      <Input
                        id={id('role')}
                        placeholder="Compras, financeiro…"
                        maxLength={80}
                        {...register(`contacts.${i}.role`)}
                      />
                    </Field>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="self-start"
                      aria-label={`Remover contato ${i + 1}`}
                      onClick={() => {
                        contacts.remove(i)
                        // Foco não cai no body: vai para o próximo contato ou para "Adicionar contato".
                        requestAnimationFrame(() =>
                          (
                            document.getElementById(`contact-${i}-name`) ??
                            document.getElementById('client-add-contact')
                          )?.focus(),
                        )
                      }}
                    >
                      Remover contato
                    </Button>
                  </div>
                )
              })}
              <Button
                type="button"
                variant="outline"
                className="self-start"
                id="client-add-contact"
                disabled={contacts.fields.length >= MAX_CONTACTS}
                aria-describedby={
                  contacts.fields.length >= MAX_CONTACTS ? 'client-contacts-limit' : undefined
                }
                onClick={() => contacts.append({ name: '', email: '', phone: '', role: '' })}
              >
                Adicionar contato
              </Button>
              {contacts.fields.length >= MAX_CONTACTS || e.contacts?.root?.message ? (
                <p id="client-contacts-limit" className="text-caption text-muted-foreground">
                  Limite de {MAX_CONTACTS} contatos. Remova um para adicionar outro.
                </p>
              ) : null}
            </FieldSet>
          </FieldGroup>
          <SheetFooter className="flex-row justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {pending ? 'Salvando…' : editing ? 'Salvar' : 'Cadastrar cliente'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
