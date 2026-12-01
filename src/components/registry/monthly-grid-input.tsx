'use client'

import { ArrowRightToLineIcon } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  MONTH_COUNT,
  monthLabel,
  monthLongLabel,
  type MonthIndex,
} from '@/domain/fiscal/fiscal-year'
import { Decimal, formatAmount, roundToCents, type Cents } from '@/domain/money'
import { cn } from '@/lib/utils'
import type { GridDraft } from './use-grid-draft'

/** Linha da MonthlyGrid. `values` em centavos; `null` = célula vazia ("—"). */
export interface GridRow {
  id: string
  label: string
  sublabel?: string
  badge?: React.ReactNode
  /** Ações da linha (menu), ao lado do rótulo na 1ª coluna. */
  actions?: React.ReactNode
  values: readonly (number | null)[]
  /** Texto do tooltip do rótulo (padrão: o próprio rótulo). */
  hint?: string
  /** Linha calculada (ex.: "13ª nota"): nunca vira input. */
  computed?: boolean
  /** Motivo por mês quando a célula está desabilitada na edição (ex.: após o desligamento). */
  disabledReason?: readonly (string | null)[]
}

export interface MonthlyGridProps {
  /** Ano fiscal exibido (cabeçalho "jan/27"). */
  year: number
  rows: readonly GridRow[]
  firstColumnLabel: string
  /** Unidade sempre visível junto da grade (DS 1.2.0): "Valores em R$". */
  unitLabel: string
  /** Nome curto para leitores de tela ("Grade de 2027"). */
  ariaName?: string
  total?: { kind: 'sum' | 'average'; label: string }
  /** Linha de total por mês (soma das linhas). */
  footerLabel?: string
  /** Rascunho do modo edição; sem ele a grade é só leitura. */
  draft?: GridDraft
  /** Destaca células (histórico: diferente da revisão anterior). */
  highlight?: (rowId: string, month: number) => boolean
  /** Id do bloco de ações (link "Ir para ações da grade"). */
  actionsId?: string
  /** Prefixo dos ids das células (para focar uma célula a partir da lista de erros). */
  idPrefix?: string
}

/** Id DOM de uma célula: use com o mesmo `idPrefix` passado à grade. */
export const gridCellId = (prefix: string, row: number, month: number) =>
  `${prefix}-${row}-${month}`

const centsOf = (v: number | null | undefined) => (v === null || v === undefined ? null : v)

function totalOf(values: readonly (number | null)[], kind: 'sum' | 'average'): number | null {
  if (values.some((v) => v === null)) return null
  const sum = values.reduce<number>((acc, v) => acc + (v ?? 0), 0)
  return kind === 'sum' ? sum : roundToCents(new Decimal(sum).div(MONTH_COUNT))
}

/**
 * MonthlyGrid (custom-components.md, DS 1.1.0): 12 meses + total, 1ª coluna e total fixos,
 * modos leitura/edição, roving tabindex (Tab entra uma vez; setas, Home/End, Enter, Esc),
 * colar do Sheets, "Preencher até dezembro" (botão icon-sm + Ctrl+Shift+→).
 */
export function MonthlyGrid({
  year,
  rows,
  firstColumnLabel,
  unitLabel,
  ariaName,
  total,
  footerLabel,
  draft,
  highlight,
  actionsId,
  idPrefix,
}: MonthlyGridProps) {
  const autoId = useId().replace(/:/g, '')
  const gridId = idPrefix ?? `g${autoId}`
  const editing = !!draft
  const [active, setActive] = useState<{ r: number; m: number }>({ r: 0, m: 0 })
  const escapeValue = useRef<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const totalHead = useRef<HTMLTableCellElement>(null)
  const [fade, setFade] = useState(false)
  const [totalWidth, setTotalWidth] = useState(136)

  const cellId = (r: number, m: number) => gridCellId(gridId, r, m)
  const errId = (r: number, m: number) => `${gridId}-err-${r}-${m}`

  const updateFade = useCallback(() => {
    const el = scroller.current
    if (!el) return
    setFade(el.scrollWidth - el.clientWidth - el.scrollLeft > 1)
    if (totalHead.current) setTotalWidth(totalHead.current.offsetWidth)
  }, [])

  useEffect(() => {
    updateFade()
    const el = scroller.current
    if (!el) return
    const observer = new ResizeObserver(updateFade)
    observer.observe(el)
    return () => observer.disconnect()
  }, [updateFade])

  const isEditable = (r: number, m: number) => {
    const row = rows[r]
    return !!draft && !!row && !row.computed && !row.disabledReason?.[m]
  }

  const focusCell = (r: number, m: number) => {
    const nr = Math.max(0, Math.min(rows.length - 1, r))
    const nm = Math.max(0, Math.min(MONTH_COUNT - 1, m))
    setActive({ r: nr, m: nm })
    requestAnimationFrame(() => document.getElementById(cellId(nr, nm))?.focus())
  }

  const fill = (r: number, m: number) => {
    const row = rows[r]
    if (!draft || !row || m >= MONTH_COUNT - 1) return
    draft.fillToEnd(row.id, m)
  }

  function onKeyDown(event: React.KeyboardEvent, r: number, m: number) {
    const target = event.target as HTMLElement
    const input = target instanceof HTMLInputElement ? target : null
    const atStart = !input || (input.selectionStart === 0 && input.selectionEnd === 0)
    const atEnd = !input || input.selectionStart === input.value.length
    if (event.ctrlKey && event.shiftKey && event.key === 'ArrowRight') {
      event.preventDefault()
      fill(r, m)
      return
    }
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault()
        focusCell(r - 1, m)
        break
      case 'ArrowDown':
        event.preventDefault()
        focusCell(r + 1, m)
        break
      case 'ArrowLeft':
        if (atStart) {
          event.preventDefault()
          focusCell(r, m - 1)
        }
        break
      case 'ArrowRight':
        if (atEnd) {
          event.preventDefault()
          focusCell(r, m + 1)
        }
        break
      case 'Home':
        event.preventDefault()
        focusCell(r, 0)
        break
      case 'End':
        event.preventDefault()
        focusCell(r, MONTH_COUNT - 1)
        break
      case 'Enter':
        event.preventDefault()
        focusCell(r + 1, m)
        break
      case 'Escape': {
        const row = rows[r]
        if (input && draft && row && escapeValue.current !== null) {
          event.preventDefault()
          draft.set(row.id, m, escapeValue.current)
        }
        break
      }
    }
  }

  function onPaste(event: React.ClipboardEvent, r: number, m: number) {
    if (!draft) return
    const text = event.clipboardData.getData('text')
    if (!/[\t\n]/.test(text)) return
    event.preventDefault()
    draft.paste(r, m, text)
  }

  const rowValues = (row: GridRow): readonly (number | null)[] =>
    draft && !row.computed ? draft.valuesOf(row.id) : row.values

  const footer = footerLabel
    ? Array.from({ length: MONTH_COUNT }, (_, m) => {
        const col = rows.filter((r) => !r.computed).map((r) => centsOf(rowValues(r)[m]))
        return col.some((v) => v === null) ? null : col.reduce<number>((a, v) => a + (v ?? 0), 0)
      })
    : null

  // Sticky precisa de fundo próprio; group-hover pinta a linha inteira (inclusive fixas) em --muted.
  const stickyLeft = 'sticky left-0 z-10 bg-card group-hover:bg-muted'
  const stickyRight = 'sticky right-0 z-10 border-l border-border bg-card group-hover:bg-muted'

  return (
    <div className="flex flex-col gap-2">
      {actionsId && editing ? (
        <a
          href={`#${actionsId}`}
          className="sr-only rounded-md px-2 py-1 focus-visible:not-sr-only focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Ir para ações da grade
        </a>
      ) : null}
      <div className="relative">
        <div
          ref={scroller}
          onScroll={updateFade}
          tabIndex={0}
          role="region"
          aria-label={`${ariaName ?? `Grade de ${year}`}, role horizontalmente`}
          className="registry-scroll relative overflow-x-auto rounded-xl border border-border bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          style={{ scrollPaddingLeft: 200, scrollPaddingRight: total ? totalWidth : 0 }}
        >
          <table className="w-max border-collapse text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className={cn(
                    stickyLeft.replace(' group-hover:bg-muted', ''),
                    'w-[200px] min-w-[200px] px-4 py-3 text-left text-label text-muted-foreground',
                  )}
                >
                  {firstColumnLabel}
                </th>
                {Array.from({ length: MONTH_COUNT }, (_, m) => (
                  <th
                    key={m}
                    scope="col"
                    className="min-w-[128px] px-2 py-3 text-right text-label text-muted-foreground"
                  >
                    {monthLabel(m as MonthIndex, year)}
                  </th>
                ))}
                {total ? (
                  <th
                    ref={totalHead}
                    scope="col"
                    className={cn(
                      stickyRight.replace(' group-hover:bg-muted', ''),
                      'min-w-[136px] px-4 py-3 text-right text-label text-muted-foreground',
                    )}
                  >
                    {total.label}
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => {
                const values = rowValues(row)
                // Linha calculada (13ª nota) tem meses vazios: o total soma só o que existe.
                const rowTotal = total
                  ? row.computed
                    ? values.reduce<number>((acc, v) => acc + (v ?? 0), 0)
                    : totalOf(values, total.kind)
                  : null
                return (
                  <tr
                    key={row.id}
                    className="group border-b border-border last:border-b-0 hover:bg-muted"
                  >
                    <th
                      scope="row"
                      className={cn(stickyLeft, 'max-w-[200px] px-4 py-2 text-left font-normal')}
                    >
                      <span className="flex items-center justify-between gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="block truncate font-semibold">{row.label}</span>
                          </TooltipTrigger>
                          <TooltipContent>{row.hint ?? row.label}</TooltipContent>
                        </Tooltip>
                        {row.actions}
                      </span>
                      {row.sublabel || row.badge ? (
                        <span className="flex items-center gap-2 text-caption text-muted-foreground">
                          {row.sublabel ? <span className="truncate">{row.sublabel}</span> : null}
                          {row.badge}
                        </span>
                      ) : null}
                    </th>
                    {Array.from({ length: MONTH_COUNT }, (_, m) => {
                      const value = values[m] ?? null
                      const isActive = active.r === r && active.m === m
                      const tabIndex = isActive ? 0 : -1
                      const disabled = row.disabledReason?.[m] ?? null
                      const prev = m > 0 ? (row.values[m - 1] ?? null) : null
                      const changedFromPrev =
                        !editing && m > 0 && value !== null && prev !== null && value !== prev
                      const highlighted = highlight?.(row.id, m) ?? false
                      const longLabel = `${row.label}, ${monthLongLabel(m as MonthIndex, year)}, em reais`

                      if (editing && isEditable(r, m) && draft) {
                        const error = draft.errorOf(row.id, m)
                        const changed = draft.isChanged(row.id, m)
                        return (
                          <td key={m} className={cn('relative p-1', changed && 'bg-status-info')}>
                            <input
                              id={cellId(r, m)}
                              tabIndex={tabIndex}
                              inputMode="decimal"
                              autoComplete="off"
                              value={draft.cells[row.id]?.[m] ?? ''}
                              aria-label={
                                changed ? `${longLabel}, alterado nesta edição` : longLabel
                              }
                              aria-invalid={!!error || undefined}
                              aria-describedby={error ? errId(r, m) : undefined}
                              aria-keyshortcuts="Control+Shift+ArrowRight"
                              onFocus={(e) => {
                                setActive({ r, m })
                                escapeValue.current = e.target.value
                                e.target.select()
                              }}
                              onChange={(e) => draft.set(row.id, m, e.target.value)}
                              onKeyDown={(e) => onKeyDown(e, r, m)}
                              onPaste={(e) => onPaste(e, r, m)}
                              className={cn(
                                'h-10 w-[120px] rounded-md border border-input bg-muted px-2 text-right tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                                isActive && m < MONTH_COUNT - 1 && 'pr-7',
                                error && 'border-destructive',
                                changed && 'bg-status-info text-status-info-foreground',
                              )}
                            />
                            {error ? (
                              <span id={errId(r, m)} className="sr-only">
                                {error}
                              </span>
                            ) : null}
                            {isActive && m < MONTH_COUNT - 1 ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    size="icon-sm"
                                    variant="ghost"
                                    tabIndex={-1}
                                    className="absolute top-1/2 right-0.5 -translate-y-1/2 bg-card/80"
                                    aria-label={`Preencher ${row.label} de ${monthLongLabel(m as MonthIndex, year)} a dezembro com R$ ${draft.cells[row.id]?.[m] ?? ''}`}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => fill(r, m)}
                                  >
                                    <ArrowRightToLineIcon className="size-4" aria-hidden />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Preencher até dezembro</TooltipContent>
                              </Tooltip>
                            ) : null}
                          </td>
                        )
                      }

                      return (
                        <td
                          key={m}
                          id={cellId(r, m)}
                          tabIndex={tabIndex}
                          onFocus={() => setActive({ r, m })}
                          onKeyDown={(e) => onKeyDown(e, r, m)}
                          className={cn(
                            'px-2 py-2 text-right outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                            changedFromPrev && 'border-l-2 border-l-muted-foreground',
                            highlighted && 'bg-status-info text-status-info-foreground',
                            editing && disabled && 'bg-muted text-muted-foreground',
                            row.computed && 'text-muted-foreground',
                          )}
                        >
                          {value === null ? '—' : formatAmount(value as Cents)}
                          {value === null ? null : <span className="sr-only">, em reais</span>}
                          {changedFromPrev ? (
                            <span className="sr-only">, valor diferente do mês anterior</span>
                          ) : null}
                          {highlighted ? (
                            <span className="sr-only">, alterado nesta revisão</span>
                          ) : null}
                          {editing && disabled ? (
                            <span className="sr-only">, {disabled}</span>
                          ) : null}
                        </td>
                      )
                    })}
                    {total ? (
                      <td className={cn(stickyRight, 'px-4 py-2 text-right font-semibold')}>
                        {rowTotal === null ? '—' : formatAmount(rowTotal as Cents)}
                        {rowTotal === null ? null : <span className="sr-only">, em reais</span>}
                      </td>
                    ) : null}
                  </tr>
                )
              })}
            </tbody>
            {footer ? (
              <tfoot>
                <tr className="border-t border-border font-semibold">
                  <th scope="row" className={cn(stickyLeft, 'px-4 py-3 text-left')}>
                    {footerLabel}
                  </th>
                  {footer.map((v, m) => (
                    <td key={m} className="px-2 py-3 text-right">
                      {v === null ? '—' : formatAmount(v as Cents)}
                    </td>
                  ))}
                  {total ? (
                    <td className={cn(stickyRight, 'px-4 py-3 text-right')}>
                      {footer.some((v) => v === null)
                        ? '—'
                        : formatAmount(footer.reduce<number>((a, v) => a + (v ?? 0), 0) as Cents)}
                      <span className="sr-only">, em reais</span>
                    </td>
                  ) : null}
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
        {fade ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-px w-6 bg-gradient-to-r from-transparent to-card"
            style={{ right: total ? totalWidth + 1 : 1 }}
          />
        ) : null}
      </div>
      <p className="flex flex-wrap gap-x-4 text-caption text-muted-foreground">
        <span>{unitLabel}</span>
        {!editing ? (
          <span>
            <span
              aria-hidden
              className="mr-1 inline-block h-3 w-0.5 bg-muted-foreground align-middle"
            />
            valor diferente do mês anterior
          </span>
        ) : null}
        {highlight ? (
          <span>
            <span
              aria-hidden
              className="mr-1 inline-block size-3 rounded-sm border border-status-info-border bg-status-info align-middle"
            />
            alterado nesta revisão
          </span>
        ) : null}
      </p>
    </div>
  )
}
