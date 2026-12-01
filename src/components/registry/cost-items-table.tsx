'use client'

import type { Route } from 'next'
import { MoreHorizontalIcon } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/feedback/empty-state'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { COST_ITEM_TYPE_LABELS } from '@/lib/labels'
import { ArchiveDialog } from './archive-dialog'
import { callAction, reportSaveError } from './call-action'
import { CostItemDialog, type CostItemActions } from './cost-item-dialog'
import { CopyYearDialog } from './copy-year-dialog'
import { GridActionBar } from './grid-action-bar'
import { gridCellId, MonthlyGrid, type GridRow } from './monthly-grid-input'
import { useMarkEditing } from './registry-editing'
import { RevisionHistory } from './revision-history'
import type { ActionResponse, CostItemRow, CostItemsView, CostItemType, Revision } from './types'
import { useDiscardGuard } from './unsaved-changes'
import { useGridDraft } from './use-grid-draft'

export interface CostItemTableActions extends CostItemActions {
  saveCostItemPrices: (input: {
    fiscalYear: number
    rows: { costItemId: string; expectedRevision: number; monthly: number[] }[]
  }) => Promise<ActionResponse<{ saved: number }>>
  copyCostItemsYear: (input: {
    fiscalYear: number
    adjustBp: number | null
  }) => Promise<ActionResponse<{ created: number }>>
  loadCostItemHistory: (input: {
    costItemId: string
    fiscalYear: number
  }) => Promise<ActionResponse<Revision<{ monthly: number[] }>[]>>
}

type Filter = 'all' | CostItemType

/**
 * T5 · Itens de custo: MonthlyGrid itens × meses com custo POR PESSOA. Cada item tem revisões
 * próprias (histórico por linha). Salvar preços grava direto (não é ação crítica).
 */
export function CostItemsTable({
  view,
  actions,
}: {
  view: CostItemsView
  actions: CostItemTableActions
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const year = view.fiscalYear
  const [filter, setFilter] = useState<Filter>('all')
  // `?editar=precos` (ação do toast de item novo) abre direto em edição — sobrevive à remontagem.
  const [editing, setEditing] = useState(() => view.canEdit && params.get('editar') === 'precos')
  const [saving, startSave] = useTransition()
  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<CostItemRow | null>(null)
  const [archiving, setArchiving] = useState<CostItemRow | null>(null)
  const [history, setHistory] = useState<CostItemRow | null>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef(false)
  useMarkEditing(editing)

  const visible = view.items.filter((i) => filter === 'all' || i.type === filter)
  const rows: GridRow[] = useMemo(
    () =>
      visible.map((i) => ({
        id: i.id,
        label: i.name,
        sublabel: i.vendor ?? undefined,
        badge: (
          <>
            <StatusBadge tone="neutral">{COST_ITEM_TYPE_LABELS[i.type]}</StatusBadge>
            {i.monthly ? null : <StatusBadge tone="warn">Sem preço em {year}</StatusBadge>}
            {i.archived ? <StatusBadge tone="neutral">Arquivado</StatusBadge> : null}
          </>
        ),
        actions: !editing ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                id={`item-actions-${i.id}`}
                variant="ghost"
                size="icon-sm"
                aria-label={`Ações de ${i.name}`}
              >
                <MoreHorizontalIcon aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {view.canEdit ? (
                <DropdownMenuItem
                  onSelect={() => {
                    setEditingItem(i)
                    setFormOpen(true)
                  }}
                >
                  Editar dados
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onSelect={() => setHistory(i)}>
                Ver histórico de preços
              </DropdownMenuItem>
              {i.archived || !view.canEdit ? null : (
                <DropdownMenuItem onSelect={() => setArchiving(i)}>Arquivar item</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : undefined,
        values: i.monthly ?? Array<number | null>(12).fill(null),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- linhas dependem só dos dados e do modo
    [view.items, filter, editing, view.canEdit, year],
  )
  const draft = useGridDraft(rows, year, { allowEmptyRows: true })

  useEffect(() => {
    if (editing) document.getElementById(gridCellId('items', 0, 0))?.focus()
    else if (returnFocus.current) {
      returnFocus.current = false
      editButton.current?.focus()
    }
  }, [editing])

  const stopEditing = () => {
    returnFocus.current = true
    setEditing(false)
    if (params.get('editar')) {
      const next = new URLSearchParams(params)
      next.delete('editar')
      router.replace(`${pathname}?${next.toString()}` as Route)
    }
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

  const save = () =>
    startSave(async () => {
      const values = draft.toCents()
      const changed = rows.filter(
        (r) =>
          !draft.isEmptyRow(r.id) &&
          Array.from({ length: 12 }, (_, m) => draft.isChanged(r.id, m)).some(Boolean),
      )
      if (changed.length === 0) return stopEditing()
      const byId = new Map(view.items.map((i) => [i.id, i]))
      const result = await callAction(() =>
        actions.saveCostItemPrices({
          fiscalYear: year,
          rows: changed.map((r) => ({
            costItemId: r.id,
            expectedRevision: byId.get(r.id)?.meta?.revision ?? 0,
            monthly: values[r.id] ?? [],
          })),
        }),
      )
      if (result.ok) {
        toast.success('Grade salva.')
        stopEditing()
        return
      }
      reportSaveError(result, { reload: () => router.refresh(), retry: save })
    })

  const openNew = () => {
    setEditingItem(null)
    setFormOpen(true)
  }
  const activeWithPrice = view.items.filter((i) => !i.archived && i.monthly).length
  const goToYear = (to: number) => {
    const next = new URLSearchParams(params)
    next.set('ano', String(to))
    router.push(`${pathname}?${next.toString()}` as Route)
  }

  const dialogs = (
    <>
      {view.canEdit ? (
        <>
          <CostItemDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            editing={editingItem}
            actions={actions}
            onEditPrices={() => {
              const next = new URLSearchParams(params)
              next.set('editar', 'precos')
              router.replace(`${pathname}?${next.toString()}` as Route)
            }}
          />
          <ArchiveDialog
            open={!!archiving}
            onOpenChange={(o) => (o ? null : setArchiving(null))}
            title={`Arquivar ${archiving?.name ?? 'item'}?`}
            description="Ele deixa de aparecer para novos meses. Os vínculos e custos já registrados continuam."
            confirmLabel="Arquivar item"
            successMessage="Item arquivado."
            onConfirm={() =>
              actions.archiveCostItem({ id: archiving?.id ?? '', version: archiving?.version ?? 0 })
            }
          />
        </>
      ) : null}
      {history ? (
        <RevisionHistory<{ monthly: number[] }>
          key={history.id}
          defaultOpen
          onClose={() => {
            const id = history.id
            setHistory(null)
            requestAnimationFrame(() => document.getElementById(`item-actions-${id}`)?.focus())
          }}
          title={`Histórico de revisões · Preço de ${history.name} · ${year}`}
          year={year}
          firstColumnLabel="Item"
          unitLabel="Valores em R$ por pessoa e mês"
          load={() => actions.loadCostItemHistory({ costItemId: history.id, fiscalYear: year })}
          toRows={(p) => [{ id: history.id, label: history.name, values: p.monthly }]}
        />
      ) : null}
    </>
  )

  if (view.items.length === 0) {
    return (
      <>
        <EmptyState
          title="Nenhuma ferramenta ou benefício cadastrado"
          description="Cadastre itens como Slack, Google Workspace ou Caju."
          action={view.canEdit ? <Button onClick={openNew}>Novo item</Button> : undefined}
        />
        {dialogs}
      </>
    )
  }

  return (
    <section aria-labelledby="items-title" className="flex flex-col gap-4">
      <h2 id="items-title" className="sr-only">
        Itens de custo
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs value={filter} onValueChange={(v) => !editing && setFilter(v as Filter)}>
          <TabsList variant="line" aria-label="Tipo de item">
            {(
              [
                ['all', 'Todos'],
                ['tool', 'Ferramentas'],
                ['benefit', 'Benefícios'],
              ] as const
            ).map(([value, label]) => (
              <TabsTrigger
                key={value}
                value={value}
                disabled={editing}
                className="after:bg-muted-foreground"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {view.canEdit && !editing ? (
          <div className="flex flex-wrap items-center gap-2">
            {activeWithPrice > 0 ? (
              <CopyYearDialog
                fromYear={year}
                allowAdjust
                description={`Ao confirmar, o sistema cria os preços de ${year + 1} para ${activeWithPrice} ${activeWithPrice === 1 ? 'item ativo' : 'itens ativos'}, com o reajuste informado. ${year} não muda.`}
                onConfirm={(adjustBp) => actions.copyCostItemsYear({ fiscalYear: year, adjustBp })}
                onDone={goToYear}
              />
            ) : null}
            <Button variant="outline" ref={editButton} onClick={() => setEditing(true)}>
              Editar preços
            </Button>
            <Button onClick={openNew}>Novo item</Button>
          </div>
        ) : null}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={
            filter === 'tool' ? 'Nenhuma ferramenta cadastrada' : 'Nenhum benefício cadastrado'
          }
          description="Troque o filtro para ver os demais itens."
        />
      ) : (
        <MonthlyGrid
          year={year}
          rows={rows}
          firstColumnLabel="Item"
          unitLabel="Valores em R$ por pessoa e mês"
          ariaName={`Preços dos itens de custo em ${year}`}
          total={{ kind: 'sum', label: `Total ${year}` }}
          draft={editing ? draft : undefined}
          actionsId="items-actions"
          idPrefix="items"
        />
      )}
      {editing ? (
        <p className="text-caption text-muted-foreground">
          Deixe a linha inteira vazia para um item sem preço em {year}.
        </p>
      ) : null}

      {editing ? (
        <GridActionBar
          id="items-actions"
          changedCount={draft.changedCount}
          errors={draft.errors.map((e) => ({
            key: `${e.rowId}:${e.month}`,
            message: e.message,
            focus: () =>
              document
                .getElementById(
                  gridCellId(
                    'items',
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
          onSave={save}
          onDiscard={() => (draft.isDirty ? guard.requestDiscard() : discard())}
        />
      ) : null}
      {guard.dialog}
      {dialogs}
    </section>
  )
}
