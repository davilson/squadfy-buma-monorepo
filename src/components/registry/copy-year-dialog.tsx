'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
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
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { parsePercent } from '@/domain/money'
import { callAction } from './call-action'
import type { ActionResponse } from './types'

const schema = z.object({
  adjust: z
    .string()
    .trim()
    .refine((v) => v === '' || parsePercent(v) !== null, 'Informe um percentual como 6 ou 6,5.'),
})
type Values = z.infer<typeof schema>

/**
 * D1 · Criar N+1 a partir de N (prevenção antes de correção: resumo do impacto).
 * `allowAdjust` mostra "Reajuste (%)" (tabela de referência e itens). RHF + Zod, on blur.
 */
export function CopyYearDialog({
  fromYear,
  description,
  allowAdjust = false,
  variant = 'outline',
  onConfirm,
  onDone,
}: {
  fromYear: number
  description: string
  allowAdjust?: boolean
  variant?: 'outline' | 'default'
  onConfirm: (adjustBp: number | null) => Promise<ActionResponse>
  onDone?: (toYear: number) => void
}) {
  const toYear = fromYear + 1
  const [open, setOpen] = useState(false)
  const [exists, setExists] = useState(false)
  const [pending, start] = useTransition()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { adjust: '' },
  })
  const error = form.formState.errors.adjust?.message

  const submit = form.handleSubmit((values) =>
    start(async () => {
      const adjustBp = values.adjust === '' ? null : parsePercent(values.adjust)
      const result = await callAction(() => onConfirm(adjustBp))
      if (result.ok) {
        toast.success(`${toYear} criado a partir de ${fromYear}.`)
        setOpen(false)
        onDone?.(toYear)
        return
      }
      if (result.code === 'year_exists') setExists(true)
      else notifyError(result.message)
    }),
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        setExists(false)
        form.reset()
      }}
    >
      <DialogTrigger asChild>
        <Button variant={variant}>
          Criar {toYear} a partir de {fromYear}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>
              Criar {toYear} a partir de {fromYear}
            </DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {allowAdjust ? (
            <Field className="my-6" data-invalid={!!error || undefined}>
              <FieldLabel htmlFor="copy-adjust">Reajuste (%)</FieldLabel>
              <Input
                id="copy-adjust"
                inputMode="decimal"
                placeholder="0"
                {...form.register('adjust')}
                aria-invalid={!!error || undefined}
                aria-describedby="copy-adjust-help"
                className="text-right tabular-nums"
              />
              {error ? (
                <FieldError id="copy-adjust-help">{error}</FieldError>
              ) : (
                <FieldDescription id="copy-adjust-help">
                  Aplicado a cada mês e arredondado ao centavo.
                </FieldDescription>
              )}
            </Field>
          ) : (
            <div className="my-4" />
          )}
          {exists ? (
            <p role="alert" className="mb-4 text-sm text-status-crit-foreground">
              {toYear} já existe. Abra {toYear} para alterar os valores.
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending || exists}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {pending ? `Criando ${toYear}…` : `Criar ${toYear}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
