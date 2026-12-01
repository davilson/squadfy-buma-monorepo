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
import { Textarea } from '@/components/ui/textarea'
import { COST_ITEM_TYPE_LABELS } from '@/lib/labels'
import { callAction } from './call-action'
import { applyServerErrors } from './form-errors'
import type { ActionResponse, CostItemRow } from './types'

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome do item.')
    .max(120, 'Use no máximo 120 caracteres.'),
  type: z.enum(['tool', 'benefit'], 'Escolha o tipo.'),
  vendor: z.string().trim().max(120, 'Use no máximo 120 caracteres.'),
  notes: z.string().trim().max(500, 'Use no máximo 500 caracteres.'),
})
type Values = z.infer<typeof schema>

export interface CostItemActions {
  createCostItem: (input: Values) => Promise<ActionResponse>
  updateCostItem: (input: Values & { id: string; version: number }) => Promise<ActionResponse>
  archiveCostItem: (input: { id: string; version: number }) => Promise<ActionResponse>
}

/** Novo item / Editar dados (T5). Depois de criar, o toast leva a "Editar preços". */
export function CostItemDialog({
  open,
  onOpenChange,
  editing,
  actions,
  onEditPrices,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: CostItemRow | null
  actions: CostItemActions
  onEditPrices: () => void
}) {
  const [pending, start] = useTransition()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    values: {
      name: editing?.name ?? '',
      type: editing?.type ?? 'tool',
      vendor: editing?.vendor ?? '',
      notes: editing?.notes ?? '',
    },
  })
  const { register, control, handleSubmit, formState, setError } = form
  const err = (k: keyof Values) => formState.errors[k]?.message

  const submit = handleSubmit((values) =>
    start(async () => {
      const result = await callAction(() =>
        editing
          ? actions.updateCostItem({ ...values, id: editing.id, version: editing.version })
          : actions.createCostItem(values),
      )
      if (result.ok) {
        if (editing) toast.success('Item atualizado.')
        else
          toast.success(`${values.name.trim()} cadastrado. Preencha o preço mensal na grade.`, {
            action: { label: 'Editar preços', onClick: onEditPrices },
          })
        onOpenChange(false)
        form.reset()
        return
      }
      if (!applyServerErrors(result, setError, ['name', 'type', 'vendor', 'notes']))
        notifyError(result.message)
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
            <DialogTitle>{editing ? 'Editar dados' : 'Novo item'}</DialogTitle>
            <DialogDescription>
              Ferramentas e benefícios entram no custo de cada prestador que os usa no mês.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-6">
            <Field data-invalid={!!err('name') || undefined}>
              <FieldLabel htmlFor="item-name">Nome</FieldLabel>
              <Input
                id="item-name"
                placeholder="Google Workspace"
                {...register('name')}
                aria-invalid={!!err('name') || undefined}
                aria-describedby={err('name') ? 'item-name-error' : undefined}
              />
              {err('name') ? <FieldError id="item-name-error">{err('name')}</FieldError> : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="item-type">Tipo</FieldLabel>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="item-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(['tool', 'benefit'] as const).map((t) => (
                        <SelectItem key={t} value={t}>
                          {COST_ITEM_TYPE_LABELS[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field data-invalid={!!err('vendor') || undefined}>
              <FieldLabel htmlFor="item-vendor">Fornecedor</FieldLabel>
              <Input
                id="item-vendor"
                placeholder="Opcional"
                {...register('vendor')}
                aria-invalid={!!err('vendor') || undefined}
                aria-describedby={err('vendor') ? 'item-vendor-error' : undefined}
              />
              {err('vendor') ? (
                <FieldError id="item-vendor-error">{err('vendor')}</FieldError>
              ) : null}
            </Field>
            <Field data-invalid={!!err('notes') || undefined}>
              <FieldLabel htmlFor="item-notes">Observação</FieldLabel>
              <Textarea
                id="item-notes"
                placeholder="Opcional"
                {...register('notes')}
                aria-invalid={!!err('notes') || undefined}
                aria-describedby={err('notes') ? 'item-notes-error' : undefined}
              />
              {err('notes') ? <FieldError id="item-notes-error">{err('notes')}</FieldError> : null}
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {pending ? 'Salvando…' : editing ? 'Salvar' : 'Cadastrar item'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
