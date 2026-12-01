'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import type { Route } from 'next'
import { useRouter } from 'next/navigation'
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PROVIDER_STATUS_LABELS } from '@/lib/labels'
import { callAction } from './call-action'
import { Combobox } from './combobox'
import { applyServerErrors } from './form-errors'
import type {
  ActionResponse,
  ProviderFormOptions,
  ProviderInputValues,
  ProviderSummary,
} from './types'

const schema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Informe o nome do prestador.')
      .max(160, 'Use no máximo 160 caracteres.'),
    email: z
      .string()
      .trim()
      .refine(
        (v) => v === '' || z.email().safeParse(v).success,
        'E-mail inválido. Confira o endereço.',
      ),
    positionId: z.string().min(1, 'Escolha um cargo.'),
    buId: z.string().min(1, 'Escolha a BU.'),
    status: z.enum(['active', 'hiring', 'offboarded']),
    startDate: z.string(),
    endDate: z.string(),
  })
  .refine((v) => !v.startDate || !v.endDate || v.endDate > v.startDate, {
    path: ['endDate'],
    message: 'A data de fim precisa ser depois do início.',
  })
  // Desligado sem data de fim não desabilita os meses nem mostra o aviso de desligamento.
  .refine((v) => v.status !== 'offboarded' || v.endDate !== '', {
    path: ['endDate'],
    message: 'Informe a data de fim do desligamento.',
  })
type Values = z.infer<typeof schema>

export interface ProviderFormActions {
  createProvider: (input: ProviderInputValues) => Promise<ActionResponse<string>>
  updateProvider: (
    input: ProviderInputValues & { id: string; version: number },
  ) => Promise<ActionResponse>
}

const FIELDS = ['name', 'email', 'positionId', 'buId', 'status', 'startDate', 'endDate'] as const

/**
 * Novo prestador / Editar dados (T2/T3). Cargo já carrega o nível ("Dev · Pleno"). Datas com
 * `<input type="date">` nativo: o Date Picker do catálogo não está instalado (divergência [B], PR).
 */
export function ProviderDialog({
  open,
  onOpenChange,
  editing,
  options,
  defaultBuId,
  year,
  actions,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: ProviderSummary | null
  options: ProviderFormOptions
  defaultBuId: string | null
  year: number
  actions: ProviderFormActions
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    values: {
      name: editing?.name ?? '',
      email: editing?.email ?? '',
      positionId: editing?.positionId ?? '',
      buId: editing?.buId ?? defaultBuId ?? options.businessUnits[0]?.id ?? '',
      status: editing?.status ?? 'active',
      startDate: editing?.startDate ?? '',
      endDate: editing?.endDate ?? '',
    },
  })
  const { register, control, handleSubmit, formState, setError } = form
  const err = (k: (typeof FIELDS)[number]) => formState.errors[k]?.message
  const described = (k: (typeof FIELDS)[number]) => (err(k) ? `provider-${k}-error` : undefined)

  const submit = handleSubmit((v) =>
    start(async () => {
      const input: ProviderInputValues = {
        name: v.name,
        email: v.email === '' ? null : v.email,
        positionId: v.positionId,
        buId: v.buId,
        status: v.status,
        startDate: v.startDate === '' ? null : v.startDate,
        endDate: v.endDate === '' ? null : v.endDate,
      }
      if (editing) {
        const result = await callAction(() =>
          actions.updateProvider({ ...input, id: editing.id, version: editing.version }),
        )
        if (result.ok) {
          toast.success('Dados do prestador atualizados.')
          onOpenChange(false)
        } else if (!applyServerErrors(result, setError, FIELDS)) notifyError(result.message)
        return
      }
      const result = await callAction(() => actions.createProvider(input))
      if (result.ok) {
        toast.success('Prestador cadastrado.')
        onOpenChange(false)
        form.reset()
        router.push(`/cadastros/prestadores/${result.data}?ano=${year}` as Route)
      } else if (!applyServerErrors(result, setError, FIELDS)) notifyError(result.message)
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
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar dados' : 'Novo prestador'}</DialogTitle>
            <DialogDescription>
              O valor de contrato e as ferramentas entram no plano anual do prestador.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-6">
            <Field data-invalid={!!err('name') || undefined}>
              <FieldLabel htmlFor="provider-name">Nome</FieldLabel>
              <Input
                id="provider-name"
                {...register('name')}
                aria-invalid={!!err('name') || undefined}
                aria-describedby={described('name')}
              />
              {err('name') ? <FieldError id="provider-name-error">{err('name')}</FieldError> : null}
            </Field>
            <Field data-invalid={!!err('email') || undefined}>
              <FieldLabel htmlFor="provider-email">E-mail</FieldLabel>
              <Input
                id="provider-email"
                type="email"
                placeholder="Opcional"
                {...register('email')}
                aria-invalid={!!err('email') || undefined}
                aria-describedby={described('email')}
              />
              {err('email') ? (
                <FieldError id="provider-email-error">{err('email')}</FieldError>
              ) : null}
            </Field>
            <Field data-invalid={!!err('positionId') || undefined}>
              <FieldLabel htmlFor="provider-position">Cargo</FieldLabel>
              <Controller
                control={control}
                name="positionId"
                render={({ field }) => (
                  <Combobox
                    id="provider-position"
                    options={options.positions}
                    value={field.value || null}
                    onChange={(v) => field.onChange(v ?? '')}
                    placeholder="Escolha cargo e nível"
                    searchPlaceholder="Buscar cargo"
                    emptyText="Nenhum cargo encontrado. Cadastre em Cargos."
                    invalid={!!err('positionId')}
                    describedBy={described('positionId')}
                  />
                )}
              />
              {err('positionId') ? (
                <FieldError id="provider-positionId-error">{err('positionId')}</FieldError>
              ) : null}
            </Field>
            {options.businessUnits.length > 1 ? (
              <Field>
                <FieldLabel htmlFor="provider-bu">BU</FieldLabel>
                <Controller
                  control={control}
                  name="buId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="provider-bu" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {options.businessUnits.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
            ) : null}
            <Field>
              <FieldLabel htmlFor="provider-status">Status</FieldLabel>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="provider-status" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(['active', 'hiring', 'offboarded'] as const).map((s) => (
                        <SelectItem key={s} value={s}>
                          {PROVIDER_STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="provider-start">Início</FieldLabel>
                <Input id="provider-start" type="date" {...register('startDate')} />
              </Field>
              <Field data-invalid={!!err('endDate') || undefined}>
                <FieldLabel htmlFor="provider-end">Fim</FieldLabel>
                <Input
                  id="provider-end"
                  type="date"
                  {...register('endDate')}
                  aria-invalid={!!err('endDate') || undefined}
                  aria-describedby={described('endDate') ?? 'provider-endDate-help'}
                />
                {err('endDate') ? (
                  <FieldError id="provider-endDate-error">{err('endDate')}</FieldError>
                ) : (
                  <FieldDescription id="provider-endDate-help">Opcional</FieldDescription>
                )}
              </Field>
            </div>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {pending ? 'Salvando…' : editing ? 'Salvar' : 'Cadastrar prestador'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
