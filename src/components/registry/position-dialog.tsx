'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useTransition } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { notifyError } from '@/components/feedback/notify'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { POSITION_LEVEL_LABELS } from '@/lib/labels'
import { callAction } from './call-action'
import { applyServerErrors } from './form-errors'
import type { ActionResponse, PositionLevel, PositionRow } from './types'

const LEVELS: PositionLevel[] = ['junior', 'mid', 'senior']
const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome do cargo.')
    .max(120, 'Use no máximo 120 caracteres.'),
  level: z.enum(['junior', 'mid', 'senior'], 'Escolha o nível.'),
})
type Values = z.infer<typeof schema>

export interface PositionActions {
  createPosition: (input: Values) => Promise<ActionResponse>
  updatePosition: (input: Values & { id: string; version: number }) => Promise<ActionResponse>
  archivePosition: (input: { id: string; version: number }) => Promise<ActionResponse>
}

/** Novo cargo / Editar dados (T4). Duplicado → erro em Nível com o que fazer. */
export function PositionDialog({
  open,
  onOpenChange,
  editing,
  actions,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: PositionRow | null
  actions: PositionActions
}) {
  const [pending, start] = useTransition()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    values: { name: editing?.name ?? '', level: editing?.level ?? 'mid' },
  })
  const { register, control, handleSubmit, formState, setError } = form

  const submit = handleSubmit((values) =>
    start(async () => {
      const result = await callAction(() =>
        editing
          ? actions.updatePosition({ ...values, id: editing.id, version: editing.version })
          : actions.createPosition(values),
      )
      if (result.ok) {
        toast.success(editing ? 'Cargo atualizado.' : 'Cargo cadastrado.')
        onOpenChange(false)
        form.reset()
        return
      }
      if (result.code === 'duplicate_position') {
        setError('level', {
          message: `Já existe ${values.name.trim()} · ${POSITION_LEVEL_LABELS[values.level]}. Escolha outro nível ou edite o cargo existente.`,
        })
        return
      }
      if (!applyServerErrors(result, setError, ['name', 'level'])) notifyError(result.message)
    }),
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) form.reset()
      }}
    >
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar dados' : 'Novo cargo'}</DialogTitle>
            <DialogDescription>
              Cargos e níveis são usados na tabela de referência e nos prestadores.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-6">
            <Field data-invalid={!!formState.errors.name || undefined}>
              <FieldLabel htmlFor="position-name">Cargo</FieldLabel>
              <Input
                id="position-name"
                placeholder="Eng. de dados"
                {...register('name')}
                aria-invalid={!!formState.errors.name || undefined}
                aria-describedby={formState.errors.name ? 'position-name-error' : undefined}
              />
              {formState.errors.name ? (
                <FieldError id="position-name-error">{formState.errors.name.message}</FieldError>
              ) : null}
            </Field>
            <Field data-invalid={!!formState.errors.level || undefined}>
              <FieldLabel htmlFor="position-level">Nível</FieldLabel>
              <Controller
                control={control}
                name="level"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="position-level"
                      className="w-full"
                      aria-invalid={!!formState.errors.level || undefined}
                      aria-describedby={formState.errors.level ? 'position-level-error' : undefined}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LEVELS.map((l) => (
                        <SelectItem key={l} value={l}>
                          {POSITION_LEVEL_LABELS[l]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {formState.errors.level ? (
                <FieldError id="position-level-error">{formState.errors.level.message}</FieldError>
              ) : null}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {pending ? 'Salvando…' : editing ? 'Salvar' : 'Cadastrar cargo'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
