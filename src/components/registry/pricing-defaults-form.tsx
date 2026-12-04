'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import type { Route } from 'next'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { useForm, useWatch, type FieldPath } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { EmptyState } from '@/components/feedback/empty-state'
import { notifyError } from '@/components/feedback/notify'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { bp as toBp, formatBp, parsePercent, type Bp } from '@/domain/money'
import { equivalentMarginBp, MAX_MARKUP_BP } from '@/domain/pricing/defaults'
import { formatDateTime } from '@/lib/format'
import { COMPONENT_KIND_LABELS } from '@/lib/labels'
import { callAction } from './call-action'
import { CopyYearDialog } from './copy-year-dialog'
import { GridActionBar } from './grid-action-bar'
import { useMarkEditing } from './registry-editing'
import { RevisionTag } from './revision-tag'
import type {
  ActionResponse,
  ComponentKind,
  PricingDefaultsPayload,
  PricingDefaultsView,
  Revision,
} from './types'
import { useDiscardGuard } from './unsaved-changes'

const KINDS: readonly ComponentKind[] = ['squad', 'infra', 'licenses', 'vendors', 'media_other']

const percent = (format: string, range: (bp: number) => string | null) =>
  z.string().superRefine((v, ctx) => {
    const bp = parsePercent(v)
    if (bp === null) return void ctx.addIssue({ code: 'custom', message: format })
    const err = range(bp)
    if (err) ctx.addIssue({ code: 'custom', message: err })
  })

const markupField = () =>
  percent('Informe um percentual como 50 ou 50,5.', (bp) =>
    bp < 0 ? 'Informe um markup maior ou igual a zero.' : bp > MAX_MARKUP_BP ? 'Informe um markup de até 1.000%.' : null,
  )

const schema = z.object({
  tax: percent('Informe um percentual como 20 ou 20,5.', (bp) =>
    bp < 0 ? 'Informe um imposto maior ou igual a zero.' : bp >= 10_000 ? 'Informe um imposto menor que 100%.' : null,
  ),
  markup: z.object({
    squad: markupField(),
    infra: markupField(),
    licenses: markupField(),
    vendors: markupField(),
    media_other: markupField(),
  }),
})
type Values = z.infer<typeof schema>

const pctText = (bp: number) => formatBp(bp as Bp, { suffix: false })
const toValues = (p: PricingDefaultsPayload): Values => ({
  tax: pctText(p.taxRateBp),
  markup: Object.fromEntries(p.markups.map((m) => [m.kind, pctText(m.markupBp)])) as Record<ComponentKind, string>,
})

/** Margem equivalente de um markup (fórmula do domínio; não depende de custo de pessoa). */
const equivalent = (markupBp: number | null) => (markupBp === null || markupBp < 0 ? null : equivalentMarginBp(toBp(markupBp)))

/** Depois de salvar, o formulário remonta (nova revisão): o foco volta para "Editar padrões". */
const FOCUS_AFTER_SAVE = 'pricing-defaults:focus-edit'

export interface PricingDefaultsActions {
  savePricingDefaults: (input: {
    fiscalYear: number
    expectedRevision: number
    taxRateBp: number
    markupBp: Record<ComponentKind, number>
  }) => Promise<ActionResponse<{ revision: number }>>
  copyPricingDefaultsYear: (input: { fiscalYear: number }) => Promise<ActionResponse>
  loadPricingDefaultsHistory: (input: {
    fiscalYear: number
  }) => Promise<ActionResponse<Revision<PricingDefaultsPayload>[]>>
}

const timeOf = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

/**
 * T8 · Cadastros › Precificação (design.md). Alíquota padrão e markup padrão por componente do ano
 * fiscal, com revisão. Salva direto (sem AlertDialog): padrões não alteram valores existentes.
 */
export function PricingDefaultsForm({
  year,
  view,
  actions,
}: {
  year: number
  view: PricingDefaultsView
  actions: PricingDefaultsActions
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [editing, setEditing] = useState(false)
  const [saving, startSave] = useTransition()
  const [conflict, setConflict] = useState<{ savedBy: string | null; savedAt: string } | null>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  useMarkEditing(editing)

  const { plan, canEdit } = view
  const base = plan ?? view.startValues
  const form = useForm<Values>({ resolver: zodResolver(schema), mode: 'onTouched', values: toValues(base) })
  const { register, formState, handleSubmit, reset } = form
  const liveMarkup = useWatch({ control: form.control, name: 'markup' })
  const changedCount =
    (formState.dirtyFields.tax ? 1 : 0) + Object.keys(formState.dirtyFields.markup ?? {}).length

  useEffect(() => {
    try {
      if (sessionStorage.getItem(FOCUS_AFTER_SAVE)) {
        sessionStorage.removeItem(FOCUS_AFTER_SAVE)
        editButton.current?.focus()
      }
    } catch {
      // sessionStorage indisponível: o foco fica no padrão do navegador
    }
  }, [])

  useEffect(() => {
    if (editing) form.setFocus('tax')
    else if (returnFocus.current) {
      returnFocus.current = false
      editButton.current?.focus()
    }
  }, [editing, form])

  const stopEditing = () => {
    returnFocus.current = true
    setEditing(false)
  }
  const discard = () => {
    reset()
    stopEditing()
  }
  const guard = useDiscardGuard({ dirty: editing && formState.isDirty, changedCount, onDiscard: discard })

  const goToYear = (to: number) => {
    const next = new URLSearchParams(params)
    next.set('ano', String(to))
    router.push(`${pathname}?${next.toString()}` as Route)
  }

  const save = () =>
    void handleSubmit((values) => {
      const markupBp = Object.fromEntries(KINDS.map((k) => [k, parsePercent(values.markup[k]) ?? 0])) as Record<ComponentKind, number>
      startSave(async () => {
        const result = await callAction(() =>
          actions.savePricingDefaults({
            fiscalYear: year,
            expectedRevision: plan?.meta.revision ?? 0,
            taxRateBp: parsePercent(values.tax) ?? 0,
            markupBp,
          }),
        )
        if (result.ok) {
          toast.success('Padrões salvos.')
          try {
            sessionStorage.setItem(FOCUS_AFTER_SAVE, '1')
          } catch {
            // sem sessionStorage, o foco não é restaurado
          }
          // A barra fica em "Salvando…" até a revisão nova chegar: o formulário remonta com ela
          // (key = ano + revisão) e nunca mostra os valores antigos depois do toast.
          router.refresh()
          return
        }
        if (result.code === 'conflict') {
          const d = result.details
          setConflict(d && 'savedAt' in d ? d : { savedBy: null, savedAt: new Date().toISOString() })
          return
        }
        notifyError('Não foi possível salvar os padrões. Tente novamente.', {
          action: { label: 'Tentar novamente', onClick: save },
        })
      })
    })()

  const errors = (
    [['tax', 'Alíquota de imposto'], ...KINDS.map((k) => [`markup.${k}`, `Markup · ${COMPONENT_KIND_LABELS[k]}`])] as [
      FieldPath<Values>,
      string,
    ][]
  ).flatMap(([path, label]) => {
    const err = form.getFieldState(path, formState).error
    return err ? [{ key: path, message: `${label}: ${err.message}`, focus: () => form.setFocus(path) }] : []
  })

  const hasPrev = view.years.includes(year - 1)
  const empty = !plan && !editing

  const headerActions =
    plan && !editing ? (
      <div className="flex flex-wrap items-center gap-2">
        <DefaultsHistory year={year} load={() => actions.loadPricingDefaultsHistory({ fiscalYear: year })} />
        {canEdit && !view.years.includes(year + 1) ? (
          <CopyYearDialog
            fromYear={year}
            description={`Ao confirmar, o sistema cria os padrões de precificação de ${year + 1} iguais aos de ${year}. ${year} não muda.`}
            onConfirm={() => actions.copyPricingDefaultsYear({ fiscalYear: year })}
            onDone={goToYear}
          />
        ) : null}
        {canEdit ? (
          <Button ref={editButton} onClick={() => setEditing(true)}>
            Editar padrões
          </Button>
        ) : null}
      </div>
    ) : null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          {plan && !editing ? <RevisionTag meta={plan.meta} /> : null}
          {!canEdit ? (
            <p className="text-caption text-muted-foreground">
              Somente a Diretoria geral edita os padrões de precificação.
            </p>
          ) : null}
        </div>
        {headerActions}
      </div>

      {empty ? (
        <EmptyState
          title={`${year} ainda não tem padrões de precificação.`}
          description={
            view.inheritedFrom !== null
              ? `Propostas que começam em ${year} usam os padrões de ${view.inheritedFrom} até você criar este ano.`
              : `Propostas que começam em ${year} usam imposto de 20% e markup de 50% até você definir os padrões.`
          }
          action={
            canEdit ? (
              hasPrev ? (
                <CopyYearDialog
                  fromYear={year - 1}
                  variant="default"
                  description={`Ao confirmar, o sistema cria os padrões de precificação de ${year} iguais aos de ${year - 1}. ${year - 1} não muda.`}
                  onConfirm={() => actions.copyPricingDefaultsYear({ fiscalYear: year - 1 })}
                  onDone={() => router.refresh()}
                />
              ) : (
                <Button ref={editButton} onClick={() => setEditing(true)}>
                  Editar padrões
                </Button>
              )
            ) : undefined
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2 className="text-section">Padrões de {year}</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <Field data-invalid={!!formState.errors.tax || undefined} className="max-w-sm">
              {editing ? (
                <FieldLabel htmlFor="defaults-tax">Alíquota de imposto</FieldLabel>
              ) : (
                <p id="defaults-tax-label" className="text-label text-muted-foreground">
                  Alíquota de imposto
                </p>
              )}
              {editing ? (
                <div className="flex items-center gap-2">
                  <Input
                    id="defaults-tax"
                    inputMode="decimal"
                    className="w-28 text-right tabular-nums"
                    aria-label="Alíquota de imposto, em porcentagem"
                    aria-invalid={!!formState.errors.tax || undefined}
                    aria-describedby="defaults-tax-help"
                    {...register('tax')}
                  />
                  <span aria-hidden>%</span>
                </div>
              ) : (
                <p aria-labelledby="defaults-tax-label" aria-describedby="defaults-tax-help" className="text-kpi">
                  {formatBp(base.taxRateBp as Bp)}
                </p>
              )}
              {formState.errors.tax ? (
                <FieldError id="defaults-tax-help">{formState.errors.tax.message}</FieldError>
              ) : (
                <FieldDescription id="defaults-tax-help">
                  Gross-up: valor do contrato = valor sem imposto ÷ (1 − alíquota).
                </FieldDescription>
              )}
            </Field>

            <section aria-labelledby="defaults-markup" className="flex flex-col gap-3">
              <h3 id="defaults-markup" className="text-section">
                Markup padrão por componente
              </h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Componente</TableHead>
                    <TableHead scope="col" className="text-right">
                      Markup
                    </TableHead>
                    <TableHead scope="col" className="text-right">
                      Margem equivalente sobre o valor sem imposto
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {base.markups.map((m) => {
                    const err = formState.errors.markup?.[m.kind]?.message
                    const live = editing ? parsePercent(liveMarkup[m.kind]) : m.markupBp
                    const eq = editing ? equivalent(live) : m.equivalentMarginBp
                    return (
                      <TableRow key={m.kind}>
                        <TableHead scope="row" className="font-semibold">
                          {COMPONENT_KIND_LABELS[m.kind]}
                        </TableHead>
                        <TableCell className="text-right tabular-nums">
                          {editing ? (
                            <div className="flex flex-col items-end gap-1">
                              <span className="flex items-center gap-2">
                                <Input
                                  inputMode="decimal"
                                  className="w-24 text-right tabular-nums"
                                  aria-label={`Markup padrão de ${COMPONENT_KIND_LABELS[m.kind]}, em porcentagem`}
                                  aria-invalid={!!err || undefined}
                                  aria-describedby={err ? `defaults-${m.kind}-err` : undefined}
                                  {...register(`markup.${m.kind}`)}
                                />
                                <span aria-hidden>%</span>
                              </span>
                              {err ? (
                                <span id={`defaults-${m.kind}-err`} className="text-sm text-status-crit-foreground">
                                  {err}
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            formatBp(m.markupBp as Bp)
                          )}
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {eq === null ? '—' : formatBp(eq as Bp)}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </section>

            <Alert variant="info">
              <AlertDescription>
                Os padrões valem para propostas criadas daqui em diante. Componentes já criados mantêm os
                próprios valores, e versões enviadas ficam congeladas.
              </AlertDescription>
            </Alert>

            {editing ? (
              <GridActionBar
                id="defaults-actions"
                unit="change"
                changedCount={changedCount}
                errors={errors}
                saving={saving}
                onSave={save}
                onDiscard={() => (formState.isDirty ? guard.requestDiscard() : discard())}
              />
            ) : null}
          </CardContent>
        </Card>
      )}
      {guard.dialog}

      <AlertDialog open={conflict !== null} onOpenChange={(o) => !o && setConflict(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Estes padrões foram alterados por outra pessoa</AlertDialogTitle>
            <AlertDialogDescription>
              {conflict?.savedBy
                ? `${conflict.savedBy} salvou os padrões de ${year} às ${timeOf(conflict.savedAt)}. Recarregue para ver a revisão atual.`
                : `Outra pessoa salvou os padrões de ${year}. Recarregue para ver a revisão atual.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter minhas alterações na tela</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConflict(null)
                reset()
                setEditing(false)
                router.refresh()
              }}
            >
              Recarregar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** Histórico de revisões dos padrões (Sheet do epic-002, em lista: não é grade mensal). */
function DefaultsHistory({
  year,
  load,
}: {
  year: number
  load: () => Promise<ActionResponse<Revision<PricingDefaultsPayload>[]>>
}) {
  const [open, setOpen] = useState(false)
  const [revisions, setRevisions] = useState<Revision<PricingDefaultsPayload>[] | null>(null)
  const [loading, start] = useTransition()

  const onOpenChange = (next: boolean) => {
    setOpen(next)
    if (next && revisions === null) {
      start(async () => {
        const result = await callAction(load)
        if (result.ok) setRevisions(result.data)
        else {
          notifyError('Não foi possível carregar o histórico. Tente novamente.')
          setOpen(false)
        }
      })
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button variant="outline">Histórico</Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Histórico de revisões · Padrões de precificação · {year}</SheetTitle>
          <SheetDescription>Cada salvamento cria uma revisão. As anteriores ficam guardadas e não mudam.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4 pb-6">
          {loading || revisions === null ? (
            <p role="status" className="flex items-center gap-2 text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" aria-hidden /> Carregando revisões…
            </p>
          ) : (
            <ol className="flex flex-col gap-4">
              {revisions.map((r) => (
                <li key={r.revision} className="flex flex-col gap-2 rounded-lg border border-border p-4">
                  <p className="text-sm font-semibold">
                    Revisão {r.revision}
                    {r.isCurrent ? ' · vigente' : ''}
                  </p>
                  <p className="text-caption text-subtle-foreground">
                    {r.authorName ?? 'Usuário removido'} · {formatDateTime(r.createdAt)}
                  </p>
                  <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                    <dt className="text-muted-foreground">Alíquota de imposto</dt>
                    <dd className="text-right tabular-nums">{formatBp(r.payload.taxRateBp as Bp)}</dd>
                    {r.payload.markups.map((m) => (
                      <div key={m.kind} className="contents">
                        <dt className="text-muted-foreground">Markup · {COMPONENT_KIND_LABELS[m.kind]}</dt>
                        <dd className="text-right tabular-nums">{formatBp(m.markupBp as Bp)}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ol>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
