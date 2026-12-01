'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/feedback/empty-state'
import { MarginBadge } from '@/components/feedback/margin-badge'
import { StatusBadge } from '@/components/feedback/status-badge'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  fiscalYearOf,
  MONTH_INDEXES,
  monthName,
  type MonthIndex,
} from '@/domain/fiscal/fiscal-year'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import {
  hourlyFromMonthly,
  implicitMargin,
  implicitMarginTone,
} from '@/domain/reference/reference-price'
import { POSITION_LEVEL_LABELS } from '@/lib/labels'
import { callAction, reportSaveError } from './call-action'
import { CopyYearDialog } from './copy-year-dialog'
import { GridActionBar } from './grid-action-bar'
import { gridCellId, MonthlyGrid, type GridRow } from './monthly-grid-input'
import { useMarkEditing } from './registry-editing'
import { RevisionHistory } from './revision-history'
import { RevisionTag } from './revision-tag'
import type {
  ActionResponse,
  ReferenceRevisionPayload,
  ReferenceTableView,
  Revision,
} from './types'
import { useDiscardGuard } from './unsaved-changes'
import { useGridDraft } from './use-grid-draft'

export interface ReferenceActions {
  saveReferenceTable: (input: {
    fiscalYear: number
    expectedRevision: number
    lines: { positionId: string; monthly: number[] }[]
  }) => Promise<ActionResponse<{ revision: number }>>
  copyReferenceYear: (input: {
    fiscalYear: number
    adjustBp: number | null
  }) => Promise<ActionResponse>
  loadReferenceHistory: (input: {
    fiscalYear: number
  }) => Promise<ActionResponse<Revision<ReferenceRevisionPayload>[]>>
}

/**
 * T1 · Tabela de referência (global, por ano fiscal). "Resumo do mês" segue a tela 13 do protótipo;
 * "Grade anual" é a MonthlyGrid cargos × meses. Salvar pede confirmação com impacto (B2).
 * `averageCosts`: objeto = custos visíveis; `null` = perfil sem permissão de salário (colunas nem existem);
 * `undefined` = custo ainda não disponível (sem a frase de permissão).
 */
export function ReferencePriceGrid({
  view,
  averageCosts,
  actions,
}: {
  view: ReferenceTableView
  averageCosts: Record<string, number | null> | null | undefined
  actions: ReferenceActions
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const year = view.fiscalYear
  const [tab, setTab] = useState<'month' | 'grid'>('month')
  const [month, setMonth] = useState<MonthIndex>(
    year === fiscalYearOf(new Date()) ? (new Date().getMonth() as MonthIndex) : 0,
  )
  const [editing, setEditing] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saving, startSave] = useTransition()
  const editButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  useMarkEditing(editing)

  const rows: GridRow[] = useMemo(
    () =>
      view.rows.map((r) => ({
        id: r.positionId,
        label: r.name,
        sublabel: POSITION_LEVEL_LABELS[r.level],
        badge: r.archived ? <StatusBadge tone="neutral">Arquivado</StatusBadge> : undefined,
        values: r.monthly ?? Array<number | null>(12).fill(null),
      })),
    [view.rows],
  )
  const draft = useGridDraft(rows, year, { allowEmptyRows: true })

  useEffect(() => {
    if (editing) document.getElementById(gridCellId('ref', 0, 0))?.focus()
    else if (returnFocus.current) {
      returnFocus.current = false
      editButton.current?.focus()
    }
  }, [editing])

  const stopEditing = () => {
    returnFocus.current = true
    setEditing(false)
  }
  const discard = () => {
    draft.reset()
    stopEditing()
  }
  const guard = useDiscardGuard({
    dirty: editing && draft.isDirty,
    changedCount: draft.changedCount,
    onDiscard: discard,
  })

  const changedPositions = new Set(
    rows
      .filter((r) => Array.from({ length: 12 }, (_, m) => draft.isChanged(r.id, m)).some(Boolean))
      .map((r) => r.id),
  )
  const nextRevision = (view.meta?.revision ?? 0) + 1

  const save = () =>
    startSave(async () => {
      const values = draft.toCents()
      const lines = rows
        .filter((r) => !draft.isEmptyRow(r.id))
        .map((r) => ({ positionId: r.id, monthly: values[r.id] ?? [] }))
      const result = await callAction(() =>
        actions.saveReferenceTable({
          fiscalYear: year,
          expectedRevision: view.meta?.revision ?? 0,
          lines,
        }),
      )
      setConfirmOpen(false)
      if (result.ok) {
        toast.success(`Grade salva · revisão ${result.data.revision}.`)
        stopEditing()
        return
      }
      reportSaveError(result, { reload: () => router.refresh(), retry: save })
    })

  const startEditing = () => {
    setTab('grid')
    setEditing(true)
  }

  if (!view.hasPositions) {
    return (
      <EmptyState
        title="Nenhum cargo cadastrado"
        description="Cadastre os cargos para montar a tabela de referência."
        action={
          <Button asChild>
            <Link href="/cadastros/cargos">Ir para Cargos</Link>
          </Button>
        }
      />
    )
  }

  const empty = !view.meta && !editing
  const hasPrev = view.years.includes(year - 1)
  const goToYear = (to: number) => {
    const next = new URLSearchParams(params)
    next.set('ano', String(to))
    router.push(`${pathname}?${next.toString()}` as Route)
  }

  if (empty) {
    return (
      <EmptyState
        title={`Nenhum preço de referência para ${year}`}
        description={
          !view.canEdit
            ? 'Somente a Diretoria geral edita metas e a tabela de referência.'
            : hasPrev
              ? `Crie ${year} a partir de ${year - 1} ou preencha a grade.`
              : 'Preencha a grade com o preço mensal de cada cargo.'
        }
        action={
          view.canEdit ? (
            <div className="flex flex-wrap gap-2">
              {hasPrev ? (
                <CopyYearDialog
                  fromYear={year - 1}
                  variant="default"
                  allowAdjust
                  description={`Ao confirmar, o sistema cria a tabela de ${year} para ${view.rows.filter((r) => !r.archived).length} cargos, copiando ${year - 1} mês a mês com o reajuste informado. ${year - 1} não muda.`}
                  onConfirm={(adjustBp) =>
                    actions.copyReferenceYear({ fiscalYear: year - 1, adjustBp })
                  }
                  onDone={() => router.refresh()}
                />
              ) : null}
              <Button
                variant={hasPrev ? 'outline' : 'default'}
                ref={editButton}
                onClick={startEditing}
              >
                Preencher grade
              </Button>
            </div>
          ) : undefined
        }
      />
    )
  }

  const priceAt = (r: ReferenceTableView['rows'][number], m: MonthIndex) =>
    r.monthly ? (r.monthly[m] ?? null) : null

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => !editing && setTab(v as 'month' | 'grid')}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <TabsList variant="line" aria-label="Visualização da tabela">
            <TabsTrigger value="month" disabled={editing} className="after:bg-muted-foreground">
              Resumo do mês
            </TabsTrigger>
            <TabsTrigger value="grid" className="after:bg-muted-foreground">
              Grade anual
            </TabsTrigger>
          </TabsList>
          {!editing ? <RevisionTag meta={view.meta} /> : null}
        </div>
        {!editing ? (
          <div className="flex flex-wrap items-center gap-2">
            <RevisionHistory<ReferenceRevisionPayload>
              title={`Histórico de revisões · Tabela de referência · ${year}`}
              year={year}
              firstColumnLabel="Cargo"
              unitLabel="Valores em R$"
              load={() => actions.loadReferenceHistory({ fiscalYear: year })}
              toRows={(p) =>
                p.lines.map((l) => ({ id: l.positionId, label: l.label, values: l.monthly }))
              }
            />
            {view.canEdit && !view.years.includes(year + 1) ? (
              <CopyYearDialog
                fromYear={year}
                allowAdjust
                description={`Ao confirmar, o sistema cria a tabela de ${year + 1} para ${view.rows.filter((r) => !r.archived).length} cargos, copiando ${year} mês a mês com o reajuste informado. ${year} não muda.`}
                onConfirm={(adjustBp) => actions.copyReferenceYear({ fiscalYear: year, adjustBp })}
                onDone={goToYear}
              />
            ) : null}
            {view.canEdit && tab === 'grid' ? (
              <Button ref={editButton} onClick={startEditing}>
                Editar grade
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {!view.canEdit ? (
        <p className="text-caption text-muted-foreground">
          Somente a Diretoria geral edita metas e a tabela de referência.
        </p>
      ) : null}

      {view.copiedFrom ? (
        <Alert variant="info">
          <AlertDescription className="text-status-info-foreground">
            {year} criado a partir de {view.copiedFrom.year}
            {view.copiedFrom.adjustBp
              ? ` com reajuste de ${formatBp(view.copiedFrom.adjustBp as Bp)}`
              : ' sem reajuste'}
            . Propostas já enviadas mantêm os valores congelados.
          </AlertDescription>
        </Alert>
      ) : null}

      <TabsContent value="month" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="ref-month" className="text-label text-muted-foreground">
            Mês
          </label>
          <Select value={String(month)} onValueChange={(v) => setMonth(Number(v) as MonthIndex)}>
            <SelectTrigger id="ref-month" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTH_INDEXES.map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {monthName(m)} de {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="relative overflow-x-auto rounded-xl border border-border bg-card px-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Cargo</TableHead>
                <TableHead scope="col">Nível</TableHead>
                <TableHead scope="col" className="text-right">
                  Preço/hora
                </TableHead>
                <TableHead scope="col" className="text-right">
                  Preço/mês
                </TableHead>
                {averageCosts ? (
                  <>
                    <TableHead scope="col" className="text-right">
                      Custo médio/mês
                    </TableHead>
                    <TableHead scope="col" className="text-right">
                      <Tooltip>
                        <TooltipTrigger className="underline decoration-dotted underline-offset-4">
                          Margem implícita
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          Margem implícita = (preço de referência − custo médio) ÷ preço de
                          referência. Preço de referência sem imposto. Custo médio = custo mensal
                          diluído dos prestadores ativos no cargo e nível.
                        </TooltipContent>
                      </Tooltip>
                    </TableHead>
                  </>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {view.rows.map((r) => {
                const price = priceAt(r, month)
                const avg = averageCosts ? (averageCosts[r.positionId] ?? null) : null
                const margin =
                  price === null ? null : implicitMargin(price as Cents, avg as Cents | null)
                const tone = implicitMarginTone(margin, view.lowMarginBp as Bp)
                return (
                  <TableRow key={r.positionId}>
                    <TableCell className="font-semibold whitespace-normal">{r.name}</TableCell>
                    <TableCell>{POSITION_LEVEL_LABELS[r.level]}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {price === null ? '—' : formatBRL(hourlyFromMonthly(price as Cents))}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {price === null ? '—' : formatBRL(price as Cents)}
                    </TableCell>
                    {averageCosts ? (
                      <>
                        <TableCell className="text-right tabular-nums">
                          {avg === null ? '—' : formatBRL(avg as Cents)}
                        </TableCell>
                        <TableCell className="text-right">
                          {price === null ? (
                            '—'
                          ) : margin === null ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span tabIndex={0}>
                                  <StatusBadge tone="neutral">Sem base</StatusBadge>
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                Nenhum prestador ativo neste cargo e nível em {year}.
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <MarginBadge margin={margin} tone={tone} />
                          )}
                        </TableCell>
                      </>
                    ) : null}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
        <p className="text-caption text-muted-foreground">
          Preço/hora = preço/mês ÷ 160 h.
          {averageCosts
            ? ` Cargos abaixo de ${formatBp(view.lowMarginBp as Bp)} de margem implícita aparecem em destaque.`
            : averageCosts === null
              ? ' Seu perfil não dá acesso a custos individuais. A margem implícita não é exibida.'
              : ''}
        </p>
      </TabsContent>

      <TabsContent value="grid" className="flex flex-col gap-2">
        <MonthlyGrid
          year={year}
          rows={rows}
          firstColumnLabel="Cargo"
          unitLabel="Valores em R$"
          ariaName={`Tabela de referência de ${year}`}
          total={{ kind: 'average', label: 'Média' }}
          draft={editing ? draft : undefined}
          actionsId="ref-actions"
          idPrefix="ref"
        />
        {editing ? (
          <p className="text-caption text-muted-foreground">
            Deixe a linha inteira vazia para um cargo sem preço de referência em {year}.
          </p>
        ) : null}
      </TabsContent>

      {editing ? (
        <GridActionBar
          id="ref-actions"
          changedCount={draft.changedCount}
          errors={draft.errors.map((e) => ({
            key: `${e.rowId}:${e.month}`,
            message: e.message,
            focus: () =>
              document
                .getElementById(
                  gridCellId(
                    'ref',
                    rows.findIndex((r) => r.id === e.rowId),
                    e.month,
                  ),
                )
                ?.focus(),
          }))}
          notice={
            draft.pasteIgnored > 0
              ? `${draft.pasteIgnored} ${draft.pasteIgnored === 1 ? 'valor colado além de dezembro foi ignorado' : 'valores colados além de dezembro foram ignorados'}.`
              : null
          }
          saving={saving}
          onSave={() => setConfirmOpen(true)}
          onDiscard={() => (draft.isDirty ? guard.requestDiscard() : discard())}
        />
      ) : null}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Salvar a tabela de referência de {year}?</AlertDialogTitle>
            <AlertDialogDescription>
              Ao confirmar, a tabela de referência de {year} passa a valer com {draft.changedCount}{' '}
              {draft.changedCount === 1 ? 'célula alterada' : 'células alteradas'} em{' '}
              {changedPositions.size} {changedPositions.size === 1 ? 'cargo' : 'cargos'}. Propostas
              já enviadas mantêm os valores congelados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Continuar editando</AlertDialogCancel>
            <Button onClick={save} disabled={saving}>
              {saving ? 'Salvando…' : `Salvar revisão ${nextRevision}`}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {guard.dialog}
    </Tabs>
  )
}
