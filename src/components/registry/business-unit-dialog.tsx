'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useState, useTransition } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { notifyError } from '@/components/feedback/notify'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { callAction } from './call-action'
import { Combobox } from './combobox'
import { applyServerErrors } from './form-errors'
import type { ActionResponse, BusinessUnitRow, Option } from './types'

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome da BU.').max(120, 'Use no máximo 120 caracteres.'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use letras minúsculas, números e hífen (ex.: varejo).')
    .min(2, 'Use ao menos 2 caracteres.'),
  directorProfileId: z.string().nullable(),
})
type Values = z.infer<typeof schema>

export interface BusinessUnitActions {
  createBusinessUnit: (input: {
    name: string
    slug: string
    directorProfileId: string | null
  }) => Promise<ActionResponse>
  updateBusinessUnit: (input: {
    id: string
    version: number
    name: string
    directorProfileId: string | null
  }) => Promise<ActionResponse>
}

/** Nova BU / Editar BU (react-hook-form + Zod, validação on blur + submit). */
export function BusinessUnitDialog({
  open,
  onOpenChange,
  editing,
  directors,
  actions,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: BusinessUnitRow | null
  directors: readonly Option[]
  actions: BusinessUnitActions
}) {
  const [pending, start] = useTransition()
  const [key, setKey] = useState(0)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    values: {
      name: editing?.name ?? '',
      slug: editing?.slug ?? '',
      directorProfileId: editing?.directorProfileId ?? null,
    },
  })
  const { register, handleSubmit, control, formState, setError, reset } = form

  const submit = handleSubmit((values) =>
    start(async () => {
      const result = await callAction(() =>
        editing
          ? actions.updateBusinessUnit({
              id: editing.id,
              version: editing.version,
              name: values.name,
              directorProfileId: values.directorProfileId,
            })
          : actions.createBusinessUnit(values),
      )
      if (result.ok) {
        toast.success(editing ? 'BU atualizada.' : 'BU cadastrada.')
        onOpenChange(false)
        reset()
        setKey((k) => k + 1)
        return
      }
      if (
        !applyServerErrors(result, setError, ['name', 'slug', 'directorProfileId'], {
          duplicate_slug: 'slug',
        })
      ) {
        notifyError(result.message)
      }
    }),
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" key={key}>
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar BU' : 'Nova BU'}</DialogTitle>
            <DialogDescription>A BU agrupa prestadores, metas e propostas.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-6">
            <Field data-invalid={!!formState.errors.name || undefined}>
              <FieldLabel htmlFor="bu-name">Nome</FieldLabel>
              <Input
                id="bu-name"
                {...register('name')}
                aria-invalid={!!formState.errors.name || undefined}
                aria-describedby={formState.errors.name ? 'bu-name-error' : undefined}
              />
              {formState.errors.name ? (
                <FieldError id="bu-name-error">{formState.errors.name.message}</FieldError>
              ) : null}
            </Field>
            {editing ? null : (
              <Field data-invalid={!!formState.errors.slug || undefined}>
                <FieldLabel htmlFor="bu-slug">Identificador</FieldLabel>
                <Input
                  id="bu-slug"
                  placeholder="varejo"
                  {...register('slug')}
                  aria-invalid={!!formState.errors.slug || undefined}
                  aria-describedby="bu-slug-help"
                />
                {formState.errors.slug ? (
                  <FieldError id="bu-slug-help">{formState.errors.slug.message}</FieldError>
                ) : (
                  <FieldDescription id="bu-slug-help">
                    Usado em links. Não pode ser alterado depois.
                  </FieldDescription>
                )}
              </Field>
            )}
            <Field data-invalid={!!formState.errors.directorProfileId || undefined}>
              <FieldLabel htmlFor="bu-director">Diretor responsável</FieldLabel>
              <Controller
                control={control}
                name="directorProfileId"
                render={({ field }) => (
                  <Combobox
                    id="bu-director"
                    options={directors}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Opcional"
                    searchPlaceholder="Buscar diretor"
                    emptyText="Nenhum Diretor da BU encontrado."
                    noneLabel="Sem diretor responsável"
                    invalid={!!formState.errors.directorProfileId}
                    describedBy={
                      formState.errors.directorProfileId ? 'bu-director-error' : undefined
                    }
                  />
                )}
              />
              {formState.errors.directorProfileId ? (
                <FieldError id="bu-director-error">
                  {formState.errors.directorProfileId.message}
                </FieldError>
              ) : null}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {pending ? 'Salvando…' : editing ? 'Salvar' : 'Cadastrar BU'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
