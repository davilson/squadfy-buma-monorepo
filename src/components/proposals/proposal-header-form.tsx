'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { Combobox } from '@/components/registry/combobox'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatAmount, formatBp, formatBRL, parseBRL, parsePercent, type Bp, type Cents } from '@/domain/money'
import { monthName, type MonthIndex } from '@/domain/fiscal/fiscal-year'
import { BILLING_MODEL_LABELS } from '@/lib/labels'
import type { ActionResponse, BillingModel, HeaderValues, RenewalCandidate } from './types'

const MANUAL = '__manual'
const MONTHS = Array.from({ length: 12 }, (_, i) => i)

const httpsOrEmpty = z.string().trim().refine((v) => v === '' || /^https:\/\/\S+$/.test(v), 'Informe um link válido, começando com https://.')

const schema = z
  .object({
    title: z.string().trim().min(1, 'Informe o título da proposta.').max(160, 'Use no máximo 160 caracteres.'),
    buId: z.string(),
    clientId: z.string().min(1, 'Escolha o cliente.'),
    billingModel: z.enum(['monthly_allocation', 'fixed_scope', 'hour_bank']),
    startMonth: z.string().min(1, 'Informe o mês de início.'),
    startYear: z.string().min(1, 'Informe o mês de início.'),
    duration: z.string().refine((v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 60, 'Informe a duração entre 1 e 60 meses.'),
    probability: z.string().refine((v) => {
      if (v.trim() === '') return true
      const p = parsePercent(v)
      return p !== null && p >= 0 && p <= 10_000
    }, 'Informe a probabilidade entre 0% e 100%.'),
    validUntil: z.string(),
    docsUrl: httpsOrEmpty,
    commercialUrl: httpsOrEmpty,
    isRenewal: z.boolean(),
    renewalChoice: z.string(),
    renewalLabel: z.string().trim().max(160),
    renewalValue: z.string(),
  })
  .superRefine((v, ctx) => {
    if (!v.isRenewal) return
    if (v.renewalChoice === '') ctx.addIssue({ code: 'custom', path: ['renewalChoice'], message: 'Escolha o contrato anterior ou informe o valor.' })
    if (v.renewalChoice === MANUAL) {
      if (v.renewalLabel === '') ctx.addIssue({ code: 'custom', path: ['renewalLabel'], message: 'Informe o nome do contrato anterior.' })
      const value = parseBRL(v.renewalValue)
      if (value === null || value < 0) ctx.addIssue({ code: 'custom', path: ['renewalValue'], message: 'Informe o valor do contrato anterior.' })
    }
  })
type Values = z.infer<typeof schema>

export type HeaderFormMode = 'create' | 'edit' | 'reduced'

export interface HeaderFormProps {
  mode: HeaderFormMode
  initial?: HeaderValues & { buId: string }
  businessUnits: { id: string; name: string }[]
  clients: { id: string; name: string }[]
  /** Anos oferecidos para o início (ano corrente − 1 a + 3). */
  years: number[]
  submitLabel: string
  pendingLabel: string
  onSubmit: (values: HeaderValues & { buId: string }) => Promise<ActionResponse<unknown>>
  onCancel?: () => void
  loadRenewalCandidates: (input: { buId: string; clientId: string }) => Promise<ActionResponse<RenewalCandidate[]>>
  /** Duração original (D8): mudar para menos mostra o aviso de itens ajustados. */
  itemsBeyond?: (durationMonths: number) => number
  /** Criação (T3): padrões efetivos por ano de início, para o card "Padrões de precificação". */
  defaultsByYear?: Record<number, { taxRateBp: number; squadMarkupBp: number; sourceYear: number | null }>
}

const toValues = (i: HeaderFormProps['initial'], fallbackBu: string, year: number): Values => ({
  title: i?.title ?? '',
  buId: i?.buId ?? fallbackBu,
  clientId: i?.clientId ?? '',
  billingModel: i?.billingModel ?? 'monthly_allocation',
  startMonth: String(i?.startMonth ?? 0),
  startYear: String(i?.startYear ?? year),
  duration: String(i?.durationMonths ?? 12),
  probability: i?.winProbabilityBp === null || i?.winProbabilityBp === undefined ? '' : formatBp(i.winProbabilityBp as Bp, { suffix: false, decimals: 0 }),
  validUntil: i?.validUntil ?? '',
  docsUrl: i?.links.docsUrl ?? '',
  commercialUrl: i?.links.commercialUrl ?? '',
  isRenewal: !!i?.renewal,
  renewalChoice: i?.renewal ? (i.renewal.kind === 'proposal' ? i.renewal.proposalId : MANUAL) : '',
  renewalLabel: i?.renewal?.kind === 'manual' ? i.renewal.label : '',
  renewalValue: i?.renewal?.kind === 'manual' ? formatAmount(i.renewal.previousGrossCents as Cents) : '',
})

/**
 * Dados gerais da proposta: criação (T3), edição completa (D8) e reduzida (D8 fora do rascunho:
 * só probabilidade e validade). RHF + Zod com `mode: 'onTouched'`; textos do design.md.
 */
export function ProposalHeaderForm(props: HeaderFormProps) {
  const { mode, businessUnits, clients, years } = props
  const reduced = mode === 'reduced'
  const [pending, setPending] = useState(false)
  const [candidates, setCandidates] = useState<RenewalCandidate[] | null>(null)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: toValues(props.initial, businessUnits[0]?.id ?? '', years[1] ?? new Date().getFullYear()),
  })
  const { register, control, formState, handleSubmit, setError } = form
  const [buId, clientId, isRenewal, renewalChoice, duration, startYear] = useWatch({
    control,
    name: ['buId', 'clientId', 'isRenewal', 'renewalChoice', 'duration', 'startYear'],
  })
  const err = formState.errors

  // Candidatos de renovação: propostas ganhas da mesma BU e cliente.
  useEffect(() => {
    if (reduced || !isRenewal || !clientId || !buId) return
    let alive = true
    void props.loadRenewalCandidates({ buId, clientId }).then((r) => {
      if (alive) setCandidates(r.ok ? r.data : [])
    })
    return () => {
      alive = false
    }
  }, [reduced, isRenewal, clientId, buId, props])

  const beyond = props.itemsBeyond && /^\d+$/.test(duration) ? props.itemsBeyond(Number(duration)) : 0

  const submit = handleSubmit(async (v) => {
    setPending(true)
    const renewal: HeaderValues['renewal'] = !v.isRenewal
      ? null
      : v.renewalChoice === MANUAL
        ? { kind: 'manual', label: v.renewalLabel, previousGrossCents: parseBRL(v.renewalValue) ?? 0 }
        : { kind: 'proposal', proposalId: v.renewalChoice }
    const result = await props.onSubmit({
      buId: v.buId,
      clientId: v.clientId,
      title: v.title,
      billingModel: v.billingModel as BillingModel,
      startMonth: Number(v.startMonth),
      startYear: Number(v.startYear),
      durationMonths: Number(v.duration),
      winProbabilityBp: v.probability.trim() === '' ? null : parsePercent(v.probability),
      validUntil: v.validUntil === '' ? null : v.validUntil,
      links: { docsUrl: v.docsUrl.trim() || null, commercialUrl: v.commercialUrl.trim() || null },
      renewal,
    })
    setPending(false)
    if (!result.ok && result.fieldErrors) {
      for (const [path, message] of Object.entries(result.fieldErrors)) {
        const field = ({ durationMonths: 'duration', winProbabilityBp: 'probability', 'links.docsUrl': 'docsUrl', 'links.commercialUrl': 'commercialUrl' } as Record<string, keyof Values>)[path] ?? (path as keyof Values)
        if (field in form.getValues()) setError(field, { message })
      }
    }
  })

  const helpId = (name: string) => `hdr-${name}-help`
  const fieldError = (name: keyof Values, help?: string) =>
    err[name]?.message ? (
      <FieldError id={helpId(name)}>{err[name]?.message}</FieldError>
    ) : help ? (
      <FieldDescription id={helpId(name)}>{help}</FieldDescription>
    ) : null

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {!reduced ? (
        <section aria-labelledby="hdr-general" className="flex flex-col gap-4">
          <h2 id="hdr-general" className="text-section">
            Dados gerais
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Field data-invalid={!!err.title || undefined} className="md:col-span-2">
              <FieldLabel htmlFor="hdr-title">Título da proposta</FieldLabel>
              <Input id="hdr-title" placeholder="MyBar 2027" aria-invalid={!!err.title || undefined} aria-describedby={helpId('title')} {...register('title')} />
              {fieldError('title')}
            </Field>
            {businessUnits.length > 1 && mode === 'create' ? (
              <Field>
                <FieldLabel htmlFor="hdr-bu">BU</FieldLabel>
                <Controller
                  control={control}
                  name="buId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="hdr-bu" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {businessUnits.map((b) => (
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
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Field data-invalid={!!err.clientId || undefined}>
              <FieldLabel htmlFor="hdr-client">Cliente</FieldLabel>
              <Controller
                control={control}
                name="clientId"
                render={({ field }) => (
                  <Combobox
                    id="hdr-client"
                    options={clients}
                    value={field.value || null}
                    onChange={(v) => {
                      field.onChange(v ?? '')
                      field.onBlur()
                    }}
                    placeholder="Buscar cliente"
                    searchPlaceholder="Buscar cliente"
                    emptyText="Nenhum cliente encontrado."
                    invalid={!!err.clientId}
                    describedBy={helpId('clientId')}
                  />
                )}
              />
              {fieldError('clientId')}
            </Field>
            <Field>
              <FieldLabel htmlFor="hdr-model">Modelo de contrato</FieldLabel>
              <Controller
                control={control}
                name="billingModel"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="hdr-model" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(BILLING_MODEL_LABELS).map(([k, label]) => (
                        <SelectItem key={k} value={k}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <fieldset className="flex flex-col gap-2" aria-describedby={helpId('startMonth')}>
              <legend className="text-label">Início</legend>
              <div className="flex gap-2">
                <Controller
                  control={control}
                  name="startMonth"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-label="Mês de início" className="flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTHS.map((m) => (
                          <SelectItem key={m} value={String(m)}>
                            {monthName(m as MonthIndex)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <Controller
                  control={control}
                  name="startYear"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger aria-label="Ano de início" className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {years.map((y) => (
                          <SelectItem key={y} value={String(y)}>
                            {y}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              {fieldError('startMonth', 'Mês em que o contrato começa.')}
            </fieldset>
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 md:grid-cols-3">
        {!reduced ? (
          <Field data-invalid={!!err.duration || undefined}>
            <FieldLabel htmlFor="hdr-duration">Duração (meses)</FieldLabel>
            <Input id="hdr-duration" inputMode="numeric" placeholder="12" className="text-right tabular-nums" aria-invalid={!!err.duration || undefined} aria-describedby={helpId('duration')} {...register('duration')} />
            {fieldError('duration')}
          </Field>
        ) : null}
        <Field data-invalid={!!err.probability || undefined}>
          <FieldLabel htmlFor="hdr-probability">Probabilidade de ganho (%)</FieldLabel>
          <Input id="hdr-probability" inputMode="decimal" placeholder="60" className="text-right tabular-nums" aria-invalid={!!err.probability || undefined} aria-describedby={helpId('probability')} {...register('probability')} />
          {fieldError('probability')}
        </Field>
        <Field data-invalid={!!err.validUntil || undefined}>
          <FieldLabel htmlFor="hdr-valid">Validade da proposta</FieldLabel>
          <Input id="hdr-valid" type="date" aria-describedby={helpId('validUntil')} {...register('validUntil')} />
          {fieldError('validUntil', 'Até quando o cliente pode aceitar.')}
        </Field>
      </div>

      {beyond > 0 ? (
        <Alert variant="warn">
          <AlertDescription>
            {beyond} {beyond === 1 ? 'pessoa termina' : 'pessoas terminam'} depois do novo fim e {beyond === 1 ? 'será ajustada' : 'serão ajustadas'} para caber em {duration} meses.
          </AlertDescription>
        </Alert>
      ) : null}

      {!reduced ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Field data-invalid={!!err.docsUrl || undefined}>
              <FieldLabel htmlFor="hdr-docs">Link da documentação</FieldLabel>
              <Input id="hdr-docs" type="url" placeholder="Opcional" aria-invalid={!!err.docsUrl || undefined} aria-describedby={helpId('docsUrl')} {...register('docsUrl')} />
              {fieldError('docsUrl')}
            </Field>
            <Field data-invalid={!!err.commercialUrl || undefined}>
              <FieldLabel htmlFor="hdr-commercial">Link da proposta comercial</FieldLabel>
              <Input id="hdr-commercial" type="url" placeholder="Opcional" aria-invalid={!!err.commercialUrl || undefined} aria-describedby={helpId('commercialUrl')} {...register('commercialUrl')} />
              {fieldError('commercialUrl')}
            </Field>
          </div>

          <section aria-labelledby="hdr-renewal" className="flex flex-col gap-4 rounded-xl border border-border p-4">
            <h2 id="hdr-renewal" className="text-section">
              Renovação
            </h2>
            <Controller
              control={control}
              name="isRenewal"
              render={({ field }) => (
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />É renovação de um contrato anterior
                </label>
              )}
            />
            {isRenewal ? (
              <div className="grid gap-4 md:grid-cols-3">
                <Field data-invalid={!!err.renewalChoice || undefined}>
                  <FieldLabel htmlFor="hdr-previous">Contrato anterior</FieldLabel>
                  <Controller
                    control={control}
                    name="renewalChoice"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange} disabled={!clientId}>
                        <SelectTrigger id="hdr-previous" className="w-full" aria-invalid={!!err.renewalChoice || undefined} aria-describedby={helpId('renewalChoice')}>
                          <SelectValue placeholder="Escolha" />
                        </SelectTrigger>
                        <SelectContent>
                          {(candidates ?? []).map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.title}
                              {c.grossCents !== null ? ` · ${formatBRL(c.grossCents as Cents, { whole: true })}` : ''}
                            </SelectItem>
                          ))}
                          <SelectItem value={MANUAL}>Informar manualmente</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {fieldError('renewalChoice', clientId ? undefined : 'Escolha o cliente para ver os contratos anteriores.')}
                </Field>
                {renewalChoice === MANUAL ? (
                  <>
                    <Field data-invalid={!!err.renewalLabel || undefined}>
                      <FieldLabel htmlFor="hdr-previous-label">Nome do contrato anterior</FieldLabel>
                      <Input id="hdr-previous-label" placeholder="MyBar 2026" aria-invalid={!!err.renewalLabel || undefined} aria-describedby={helpId('renewalLabel')} {...register('renewalLabel')} />
                      {fieldError('renewalLabel')}
                    </Field>
                    <Field data-invalid={!!err.renewalValue || undefined}>
                      <FieldLabel htmlFor="hdr-previous-value">Valor do contrato anterior (R$)</FieldLabel>
                      <Input id="hdr-previous-value" inputMode="decimal" className="text-right tabular-nums" aria-invalid={!!err.renewalValue || undefined} aria-describedby={helpId('renewalValue')} {...register('renewalValue')} />
                      {fieldError('renewalValue')}
                    </Field>
                  </>
                ) : null}
              </div>
            ) : null}
          </section>
        </>
      ) : null}

      {props.defaultsByYear ? <DefaultsNote year={Number(startYear)} byYear={props.defaultsByYear} /> : null}

      <div className="flex justify-end gap-2">
        {props.onCancel ? (
          <Button type="button" variant="outline" onClick={props.onCancel} disabled={pending}>
            Cancelar
          </Button>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          {pending ? props.pendingLabel : props.submitLabel}
        </Button>
      </div>
    </form>
  )
}

function DefaultsNote({ year, byYear }: { year: number; byYear: NonNullable<HeaderFormProps['defaultsByYear']> }) {
  const d = byYear[year]
  if (!d) return null
  const tax = formatBp(d.taxRateBp as Bp, { decimals: 0 })
  const markup = formatBp(d.squadMarkupBp as Bp, { decimals: 0 })
  const text =
    d.sourceYear === year
      ? `Os componentes começam com imposto de ${tax} e markup de ${markup}, os padrões de ${year}. Você pode mudar em cada componente.`
      : d.sourceYear === null
        ? `Os componentes começam com imposto de ${tax} e markup de ${markup}, os valores iniciais; ${year} ainda não tem padrões. Você pode mudar em cada componente.`
        : `Os componentes começam com imposto de ${tax} e markup de ${markup}, os padrões de ${d.sourceYear}; ${year} ainda não tem padrões. Você pode mudar em cada componente.`
  return (
    <section aria-labelledby="hdr-defaults" className="flex flex-col gap-2 rounded-xl border border-border p-4">
      <h2 id="hdr-defaults" className="text-section">
        Padrões de precificação
      </h2>
      <p className="text-muted-foreground">{text}</p>
    </section>
  )
}
