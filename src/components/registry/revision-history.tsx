'use client'

import { Loader2Icon } from 'lucide-react'
import { useEffect, useRef, useState, useTransition } from 'react'
import { notifyError } from '@/components/feedback/notify'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { MonthlyGrid, type GridRow } from './monthly-grid-input'
import type { ActionResponse, Revision } from './types'

/** Quantas células mudaram entre duas revisões (linhas por id). */
function diffCells(a: readonly GridRow[], b: readonly GridRow[] | null): Set<string> {
  const out = new Set<string>()
  if (!b) return out
  const prev = new Map(b.map((r) => [r.id, r.values]))
  for (const row of a) {
    row.values.forEach((v, m) => {
      if ((prev.get(row.id)?.[m] ?? null) !== v) out.add(`${row.id}:${m}`)
    })
  }
  return out
}

/** D2 · Histórico de revisões (Sheet). A grade selecionada destaca o que mudou na revisão. */
export function RevisionHistory<P>({
  title,
  year,
  firstColumnLabel,
  unitLabel,
  load,
  toRows,
  triggerLabel = 'Ver histórico',
  triggerVariant = 'outline',
  defaultOpen = false,
  onClose,
}: {
  title: string
  year: number
  firstColumnLabel: string
  unitLabel: string
  load: () => Promise<ActionResponse<Revision<P>[]>>
  toRows: (payload: P) => GridRow[]
  triggerLabel?: string
  triggerVariant?: 'outline' | 'ghost'
  /** Abre ao montar (aberto por um item de menu); sem botão próprio. */
  defaultOpen?: boolean
  onClose?: () => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [revisions, setRevisions] = useState<Revision<P>[] | null>(null)
  const [selected, setSelected] = useState(0)
  const [pending, start] = useTransition()

  const loaded = useRef(false)
  function fetchRevisions() {
    loaded.current = true
    start(async () => {
      const result = await load()
      if (result.ok) {
        setRevisions(result.data)
        setSelected(0)
      } else {
        notifyError(result.message)
        setOpen(false)
        onClose?.()
      }
    })
  }

  function onOpenChange(next: boolean) {
    setOpen(next)
    if (next) fetchRevisions()
    else onClose?.()
  }

  // Aberto por item de menu: carrega ao montar.
  useEffect(() => {
    if (defaultOpen && !loaded.current) fetchRevisions()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só na montagem
  }, [])

  const rows = revisions?.map((r) => toRows(r.payload)) ?? []
  const current = rows[selected]
  const changed = current ? diffCells(current, rows[selected + 1] ?? null) : new Set<string>()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {defaultOpen ? null : (
        <SheetTrigger asChild>
          <Button variant={triggerVariant}>{triggerLabel}</Button>
        </SheetTrigger>
      )}
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-4xl">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            Cada salvamento cria uma revisão. As anteriores ficam guardadas e não mudam.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 p-4">
          {pending || !revisions ? (
            <p className="flex items-center gap-2 text-muted-foreground" aria-busy="true">
              <Loader2Icon className="size-4 animate-spin" aria-hidden /> Carregando revisões…
            </p>
          ) : revisions.length <= 1 ? (
            <div className="flex flex-col items-start gap-2 rounded-xl border border-dashed border-border px-6 py-8">
              <p className="text-section">Sem alterações desde a criação</p>
              <p className="text-muted-foreground">
                Esta grade tem apenas a revisão inicial
                {revisions[0]
                  ? ` (${revisions[0].authorName ?? 'usuário removido'}, ${formatDate(revisions[0].createdAt)})`
                  : ''}
                .
              </p>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Fechar histórico
              </Button>
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-1" aria-label="Revisões">
                {revisions.map((r, i) => {
                  const count = diffCells(rows[i] ?? [], rows[i + 1] ?? null).size
                  return (
                    <li key={r.revision}>
                      <button
                        type="button"
                        aria-current={i === selected ? 'true' : undefined}
                        onClick={() => setSelected(i)}
                        className={cn(
                          'flex w-full flex-wrap items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                          i === selected && 'bg-muted',
                        )}
                      >
                        <span className="font-semibold">Revisão {r.revision}</span>
                        <span className="text-muted-foreground">
                          · {r.authorName ?? 'Usuário removido'} · {formatDateTime(r.createdAt)} ·
                        </span>
                        {r.origin === 'agent' ? (
                          <StatusBadge tone="info">Agente · Claude</StatusBadge>
                        ) : (
                          <StatusBadge tone="neutral">Tela</StatusBadge>
                        )}
                        <span className="text-muted-foreground">
                          ·{' '}
                          {i === revisions.length - 1
                            ? 'revisão inicial'
                            : count === 1
                              ? '1 célula alterada'
                              : `${count} células alteradas`}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              {current ? (
                <MonthlyGrid
                  year={year}
                  rows={current}
                  firstColumnLabel={firstColumnLabel}
                  unitLabel={unitLabel}
                  ariaName={`Revisão ${revisions[selected]?.revision ?? ''}`}
                  highlight={(rowId, m) => changed.has(`${rowId}:${m}`)}
                />
              ) : null}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
