'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import type { Route } from 'next'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { useForm, useWatch, type FieldPath } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { EmptyState } from '@/components/feedback/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { fillEvenly } from '@/domain/fiscal/monthly-grid'
import {
  formatAmount,
  formatBp,
  formatBRL,
  parseBRL,
  parsePercent,
  type Bp,
  type Cents,
} from '@/domain/money'
import { callAction, reportSaveError } from './call-action'
import { CopyYearDialog } from './copy-year-dialog'
import { GridActionBar } from './grid-action-bar'
import { MoneyInput } from './money-input'
import { gridCellId, MonthlyGrid, type GridRow } from './monthly-grid-input'
import { useMarkEditing } from './registry-editing'
import { RevisionHistory } from './revision-history'
import { RevisionTag } from './revision-tag'
import type { ActionResponse, GoalPayload, GoalPlanView, Option, Revision } from './types'
import { useDiscardGuard } from './unsaved-changes'
import { useGridDraft } from './use-grid-draft'

type Thresholds = GoalPayload['thresholds']
const BP_ROWS = [
  { key: 'margin', label: 'Margem real vs. orçada' },
  { key: 'occupancy', label: 'Ocupação do time' },
  { key: 'revenue', label: 'Receita vs. meta anual' },
] as const

const pct = (msg: string) => z.string().refine((v) => parsePercent(v) !== null, msg)
const money = z
  .string()
  .refine(
    (v) => parseBRL(v) !== null && (parseBRL(v) ?? -1) >= 0,
    'Informe um valor como 50.000,00.',
  )
const pair = z.object({
  ok: pct('Informe um percentual como 35 ou 35,5.'),
  warn: pct('Informe um percentual como 30.'),
})

const schema = z
  .object({
    marginTarget: pct('Informe a meta de margem, como 35 ou 35,5.'),
    margin: pair,
    occupancy: pair,
    revenue: pair,
    overdue: z.object({ ok: money, warn: money }),
  })
  .superRefine((v, ctx) => {
    for (const { key } of BP_ROWS) {
      const ok = parsePercent(v[key].ok)
      const warn = parsePercent(v[key].warn)
      if (ok !== null && warn !== null && warn > ok) {
        ctx.addIssue({
          code: 'custom',
          path: [key, 'warn'],
          message: 'O limite de Atenção precisa ser menor ou igual ao de No alvo.',
        })
      }
    }
    const ok = parseBRL(v.overdue.ok)
    const warn = parseBRL(v.overdue.warn)
    if (ok !== null && warn !== null && warn < ok) {
      ctx.addIssue({
        code: 'custom',
        path: ['overdue', 'warn'],
        message: 'O limite de Atenção precisa ser maior ou igual ao de No alvo.',
      })
    }
  })
type Values = z.infer<typeof schema>

const pctText = (bp: number) => formatBp(bp as Bp, { suffix: false })
const toValues = (marginTargetBp: number, t: Thresholds): Values => ({
  marginTarget: pctText(marginTargetBp),
  margin: { ok: pctText(t.margin.ok), warn: pctText(t.margin.warn) },
  occupancy: { ok: pctText(t.occupancy.ok), warn: pctText(t.occupancy.warn) },
  revenue: { ok: pctText(t.revenue.ok), warn: pctText(t.revenue.warn) },
  overdue: { ok: formatAmount(t.overdue.ok as Cents), warn: formatAmount(t.overdue.warn as Cents) },
})

export interface GoalActions {
  saveGoalPlan: (input: {
    buId: string
    fiscalYear: number
    expectedRevision: number
    revenue: number[]
    marginTargetBp: number
    thresholds: Thresholds
  }) => Promise<ActionResponse<{ revision: number }>>
  copyGoalYear: (input: { buId: string; fiscalYear: number }) => Promise<ActionResponse>
  loadGoalHistory: (input: {
    buId: string
    fiscalYear: number
  }) => Promise<ActionResponse<Revision<GoalPayload>[]>>
}

const REVENUE_ROW = 'revenue'

/**
 * Card "Metas <ano>" (T7). Receita em 12 meses sobre o valor sem imposto, meta de margem e
 * limites do semáforo. Salva direto (metas não são ação crítica — design.md B2).
 */
export function GoalPlanForm({
  buId,
  buName,
  businessUnits,
  year,
  years,
  plan,
  defaults,
  canEdit,
  actions,
}: {
  buId: string
  buName: string
  businessUnits: Option[]
  year: number
  years: number[]
  plan: GoalPlanView | null
  defaults: Thresholds
  canEdit: boolean
  actions: GoalActions
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [editing, setEditing] = useState(false)
  const [saving, startSave] = useTransition()
  const [annualText, setAnnualText] = useState<number | null>(null)
  const [showDistribute, setShowDistribute] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  useMarkEditing(editing)

  const thresholds = plan?.thresholds ?? defaults
  const baseRows: GridRow[] = useMemo(
    () => [
      {
        id: REVENUE_ROW,
        label: 'Receita (meta, sem imposto)',
        values: plan?.revenue ?? Array(12).fill(0),
      },
    ],
    [plan],
  )
  const draft = useGridDraft(baseRows, year)
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    values: toValues(plan?.marginTargetBp ?? 3500, thresholds),
  })
  const { register, formState, handleSubmit, reset } = form
  const [marginWarn, occupancyWarn, revenueWarn, overdueWarn] = useWatch({
    control: form.control,
    name: ['margin.warn', 'occupancy.warn', 'revenue.warn', 'overdue.warn'],
  })
  const warnText = { margin: marginWarn, occupancy: occupancyWarn, revenue: revenueWarn }
  const dirty = draft.isDirty || formState.isDirty
  const changedCount = draft.changedCount + Object.keys(formState.dirtyFields).length

  const startEditing = () => setEditing(true)
  const stopEditing = () => {
    returnFocus.current = true
    setEditing(false)
  }
  // Foco: ao entrar na edição vai para a meta de margem; ao sair volta para "Editar metas" (A12).
  useEffect(() => {
    if (editing) form.setFocus('marginTarget')
    else if (returnFocus.current) {
      returnFocus.current = false
      editButton.current?.focus()
    }
  }, [editing, form])

  const discard = () => {
    draft.reset()
    reset()
    stopEditing()
  }
  const guard = useDiscardGuard({ dirty: editing && dirty, changedCount, onDiscard: discard })

  // handleSubmit é chamado só no clique (não no render): o callback usa refs de foco.
  const save = () =>
    void handleSubmit((values) => {
      if (draft.errors.length > 0) return
      const revenue = draft.toCents()[REVENUE_ROW] ?? []
      const p = (s: string) => parsePercent(s) ?? 0
      startSave(async () => {
        const result = await callAction(() =>
          actions.saveGoalPlan({
            buId,
            fiscalYear: year,
            expectedRevision: plan?.meta.revision ?? 0,
            revenue,
            marginTargetBp: p(values.marginTarget),
            thresholds: {
              margin: { ok: p(values.margin.ok), warn: p(values.margin.warn) },
              occupancy: { ok: p(values.occupancy.ok), warn: p(values.occupancy.warn) },
              revenue: { ok: p(values.revenue.ok), warn: p(values.revenue.warn) },
              overdue: {
                ok: parseBRL(values.overdue.ok) ?? 0,
                warn: parseBRL(values.overdue.warn) ?? 0,
              },
            },
          }),
        )
        if (result.ok) {
          toast.success(`Metas salvas · revisão ${result.data.revision}.`)
          stopEditing()
          return
        }
        reportSaveError(result, { reload: () => router.refresh(), retry: save })
      })
    })()

  const selectBu = (id: string) => {
    const next = new URLSearchParams(params)
    next.set('bu', id)
    router.replace(`${pathname}?${next.toString()}` as Route)
  }

  const formErrors = (
    [
      ['marginTarget', 'Meta de margem'],
      ...BP_ROWS.flatMap(({ key, label }) => [
        [`${key}.ok`, `${label} · No alvo`],
        [`${key}.warn`, `${label} · Atenção`],
      ]),
      ['overdue.ok', 'Recebimentos em atraso · No alvo'],
      ['overdue.warn', 'Recebimentos em atraso · Atenção'],
    ] as [FieldPath<Values>, string][]
  ).flatMap(([path, label]) => {
    const err = form.getFieldState(path, formState).error
    return err
      ? [{ key: path, message: `${label}: ${err.message}`, focus: () => form.setFocus(path) }]
      : []
  })

  const gridErrors = draft.errors.map((e) => ({
    key: `${e.rowId}:${e.month}`,
    message: e.message,
    focus: () => document.getElementById(gridCellId('goal', 0, e.month))?.focus(),
  }))

  const histRows = (p: GoalPayload): GridRow[] => [
    { id: REVENUE_ROW, label: 'Receita (meta, sem imposto)', values: p.revenue },
  ]
  const hasPrevYear = years.includes(year - 1)
  const empty = !plan && !editing

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-section">Metas {year}</h2>
        </CardTitle>
        {!editing && !empty ? (
          <CardAction className="flex flex-wrap items-center gap-2">
            <RevisionHistory
              title={`Histórico de revisões · Metas de ${buName} · ${year}`}
              year={year}
              firstColumnLabel="Meta"
              unitLabel="Valores em R$"
              load={() => actions.loadGoalHistory({ buId, fiscalYear: year })}
              toRows={histRows}
            />
            {canEdit && !years.includes(year + 1) ? (
              <CopyYearDialog
                fromYear={year}
                description={`Ao confirmar, o sistema cria as metas de ${year + 1} de ${buName} iguais às de ${year}. ${year} não muda.`}
                onConfirm={() => actions.copyGoalYear({ buId, fiscalYear: year })}
                onDone={(to) => {
                  const next = new URLSearchParams(params)
                  next.set('ano', String(to))
                  router.push(`${pathname}?${next.toString()}` as Route)
                }}
              />
            ) : null}
            {canEdit ? (
              <Button ref={editButton} onClick={startEditing}>
                Editar metas
              </Button>
            ) : null}
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          {businessUnits.length > 1 ? (
            <div className="flex flex-col gap-1">
              <label htmlFor="goal-bu" className="text-label text-muted-foreground">
                BU
              </label>
              <Select value={buId} onValueChange={selectBu} disabled={editing}>
                <SelectTrigger id="goal-bu" className="w-56">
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
            </div>
          ) : null}
          {plan && !editing ? <RevisionTag meta={plan.meta} /> : null}
        </div>

        {!canEdit ? (
          <p className="text-caption text-muted-foreground">
            Somente a Diretoria geral edita metas e a tabela de referência.
          </p>
        ) : null}

        {empty ? (
          <EmptyState
            title={`Nenhuma meta para ${buName} em ${year}`}
            description="Defina a meta de receita e de margem."
            action={
              canEdit ? (
                <div className="flex flex-wrap gap-2">
                  <Button ref={editButton} onClick={startEditing}>
                    Editar metas
                  </Button>
                  {hasPrevYear ? (
                    <CopyYearDialog
                      fromYear={year - 1}
                      description={`Ao confirmar, o sistema cria as metas de ${year} de ${buName} iguais às de ${year - 1}. ${year - 1} não muda.`}
                      onConfirm={() => actions.copyGoalYear({ buId, fiscalYear: year - 1 })}
                      onDone={() => router.refresh()}
                    />
                  ) : null}
                </div>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field data-invalid={!!formState.errors.marginTarget || undefined}>
                <FieldLabel htmlFor="goal-margin">Meta de margem (%)</FieldLabel>
                {editing ? (
                  <Input
                    id="goal-margin"
                    inputMode="decimal"
                    className="text-right tabular-nums"
                    {...register('marginTarget')}
                    aria-invalid={!!formState.errors.marginTarget || undefined}
                    aria-describedby="goal-margin-help"
                  />
                ) : (
                  <p id="goal-margin" className="text-kpi">
                    {formatBp((plan?.marginTargetBp ?? 0) as Bp)}
                  </p>
                )}
                {formState.errors.marginTarget ? (
                  <FieldError id="goal-margin-help">
                    {formState.errors.marginTarget.message}
                  </FieldError>
                ) : (
                  <FieldDescription id="goal-margin-help">
                    Sobre o valor sem imposto
                  </FieldDescription>
                )}
              </Field>
              <div className="flex flex-col gap-2">
                <p className="text-label text-muted-foreground">
                  Meta de receita no ano (valor sem imposto)
                </p>
                <p className="text-kpi">
                  {(() => {
                    const values = editing ? draft.valuesOf(REVENUE_ROW) : (plan?.revenue ?? [])
                    return values.some((v) => v === null)
                      ? '—'
                      : formatBRL(values.reduce<number>((a, v) => a + (v ?? 0), 0) as Cents, {
                          whole: true,
                        })
                  })()}
                </p>
                <p className="text-caption text-muted-foreground">Soma da grade mensal</p>
              </div>
              {editing ? (
                <div className="flex flex-col gap-2">
                  {showDistribute ? (
                    <div className="flex items-end gap-2">
                      <Field>
                        <FieldLabel htmlFor="goal-annual">Valor anual</FieldLabel>
                        <MoneyInput
                          id="goal-annual"
                          value={annualText}
                          onValueChange={(v) => setAnnualText(v)}
                        />
                      </Field>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={annualText === null || annualText < 0}
                        onClick={() => {
                          if (annualText === null) return
                          fillEvenly(annualText as Cents).forEach((v, m) =>
                            draft.set(REVENUE_ROW, m, formatAmount(v)),
                          )
                          setShowDistribute(false)
                        }}
                      >
                        Distribuir valor
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="self-start"
                      onClick={() => setShowDistribute(true)}
                    >
                      Distribuir valor anual igualmente
                    </Button>
                  )}
                </div>
              ) : null}
            </div>

            <MonthlyGrid
              year={year}
              rows={baseRows}
              firstColumnLabel="Meta"
              unitLabel="Valores em R$"
              ariaName={`Meta de receita de ${year}`}
              total={{ kind: 'sum', label: `Total ${year}` }}
              draft={editing ? draft : undefined}
              actionsId="goal-actions"
              idPrefix="goal"
            />

            <section
              aria-labelledby="goal-thresholds"
              className="flex flex-col gap-3 rounded-xl border border-border p-4"
            >
              <h3 id="goal-thresholds" className="text-section">
                Limites do semáforo
              </h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Indicador</TableHead>
                    <TableHead scope="col">No alvo</TableHead>
                    <TableHead scope="col">Atenção</TableHead>
                    <TableHead scope="col">Crítico</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {BP_ROWS.map(({ key, label }) => {
                    const okErr = formState.errors[key]?.ok?.message
                    const warnErr = formState.errors[key]?.warn?.message
                    const warnNow = editing ? parsePercent(warnText[key]) : thresholds[key].warn
                    return (
                      <TableRow key={key}>
                        <TableHead scope="row" className="font-semibold">
                          {label}
                        </TableHead>
                        <TableCell>
                          {editing ? (
                            <div className="flex flex-col gap-1">
                              <span className="flex items-center gap-1">
                                ≥
                                <Input
                                  inputMode="decimal"
                                  className="w-24 text-right tabular-nums"
                                  aria-label={`${label}, limite No alvo, em %`}
                                  aria-invalid={!!okErr || undefined}
                                  aria-describedby={okErr ? `goal-${key}-ok-err` : undefined}
                                  {...register(`${key}.ok`)}
                                />
                                %
                              </span>
                              {okErr ? (
                                <span
                                  id={`goal-${key}-ok-err`}
                                  className="text-sm text-status-crit-foreground"
                                >
                                  {okErr}
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            `≥ ${formatBp(thresholds[key].ok as Bp)}`
                          )}
                        </TableCell>
                        <TableCell>
                          {editing ? (
                            <div className="flex flex-col gap-1">
                              <span className="flex items-center gap-1">
                                ≥
                                <Input
                                  inputMode="decimal"
                                  className="w-24 text-right tabular-nums"
                                  aria-label={`${label}, limite Atenção, em %`}
                                  aria-invalid={!!warnErr || undefined}
                                  aria-describedby={warnErr ? `goal-${key}-warn-err` : undefined}
                                  {...register(`${key}.warn`)}
                                />
                                %
                              </span>
                              {warnErr ? (
                                <span
                                  id={`goal-${key}-warn-err`}
                                  className="text-sm text-status-crit-foreground"
                                >
                                  {warnErr}
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            `≥ ${formatBp(thresholds[key].warn as Bp)}`
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {warnNow === null ? '—' : `abaixo de ${formatBp(warnNow as Bp)}`}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {(() => {
                    const label = 'Recebimentos em atraso'
                    const okErr = formState.errors.overdue?.ok?.message
                    const warnErr = formState.errors.overdue?.warn?.message
                    const warnNow = editing ? parseBRL(overdueWarn) : thresholds.overdue.warn
                    const moneyInput = (
                      path: 'overdue.ok' | 'overdue.warn',
                      lim: string,
                      err?: string,
                    ) => (
                      <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1">
                          ≤ R$
                          <Input
                            inputMode="decimal"
                            className="w-32 text-right tabular-nums"
                            aria-label={`${label}, limite ${lim}, em reais`}
                            aria-invalid={!!err || undefined}
                            aria-describedby={
                              err ? `goal-${path.replace('.', '-')}-err` : undefined
                            }
                            {...register(path)}
                          />
                        </span>
                        {err ? (
                          <span
                            id={`goal-${path.replace('.', '-')}-err`}
                            className="text-sm text-status-crit-foreground"
                          >
                            {err}
                          </span>
                        ) : null}
                      </div>
                    )
                    return (
                      <TableRow>
                        <TableHead scope="row" className="font-semibold">
                          {label}
                        </TableHead>
                        <TableCell>
                          {editing
                            ? moneyInput('overdue.ok', 'No alvo', okErr)
                            : `≤ ${formatBRL(thresholds.overdue.ok as Cents, { whole: true })}`}
                        </TableCell>
                        <TableCell>
                          {editing
                            ? moneyInput('overdue.warn', 'Atenção', warnErr)
                            : `≤ ${formatBRL(thresholds.overdue.warn as Cents, { whole: true })}`}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {warnNow === null
                            ? '—'
                            : `acima de ${formatBRL(warnNow as Cents, { whole: true })}`}
                        </TableCell>
                      </TableRow>
                    )
                  })()}
                </TableBody>
              </Table>
            </section>
          </>
        )}

        {editing ? (
          <GridActionBar
            id="goal-actions"
            changedCount={changedCount}
            errors={[...gridErrors, ...formErrors]}
            saving={saving}
            notice={
              draft.pasteIgnored > 0
                ? `${draft.pasteIgnored} ${draft.pasteIgnored === 1 ? 'valor colado além de dezembro foi ignorado' : 'valores colados além de dezembro foram ignorados'}.`
                : null
            }
            onSave={save}
            onDiscard={() => (dirty ? guard.requestDiscard() : discard())}
          />
        ) : null}
        {guard.dialog}
      </CardContent>
    </Card>
  )
}
