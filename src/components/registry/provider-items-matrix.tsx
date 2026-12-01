'use client'

import { CheckIcon, ChevronDownIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  MONTH_COUNT,
  monthLabel,
  monthLongLabel,
  type MonthIndex,
} from '@/domain/fiscal/fiscal-year'
import { formatAmount, formatBRL, type Cents } from '@/domain/money'
import { formatDate } from '@/lib/format'
import { COST_ITEM_TYPE_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Combobox } from './combobox'
import type { CatalogItem } from './types'

const months = Array.from({ length: MONTH_COUNT }, (_, m) => m as MonthIndex)

/**
 * Matriz itens × meses do plano do prestador — MonthlyGrid variante `checkbox` (DS 1.1.0).
 * Custo por pessoa: cada item marcado no mês soma o preço do item naquele mês.
 * O checkbox "todo o ano" usa o estado `indeterminate` do Radix (anuncia aria-checked="mixed").
 */
export function ProviderItemsMatrix({
  year,
  catalog,
  value,
  initial,
  editing,
  disabledMonths,
  offboardingLabel,
  onChange,
}: {
  year: number
  catalog: readonly CatalogItem[]
  /** Itens vinculados por mês (12 listas de ids). */
  value: readonly (readonly string[])[]
  /** Vínculos da revisão salva (item arquivado pode continuar onde já estava). */
  initial: readonly (readonly string[])[]
  editing: boolean
  disabledMonths: readonly boolean[]
  offboardingLabel: string | null
  onChange: (next: string[][]) => void
}) {
  const gridId = useId().replace(/:/g, '')
  const [active, setActive] = useState({ r: 0, m: 0 })
  const byId = new Map(catalog.map((i) => [i.id, i]))
  const linked = new Set(value.flat())
  const [extra, setExtra] = useState<string[]>([])
  const rowIds = [
    ...new Set([...catalog.filter((i) => linked.has(i.id)).map((i) => i.id), ...extra]),
  ]
  const order = (id: string) => {
    const i = byId.get(id)
    return `${i?.type === 'tool' ? 0 : 1}${i?.name ?? ''}`
  }
  rowIds.sort((a, b) => order(a).localeCompare(order(b), 'pt-BR'))

  const priceOf = (id: string, m: number) => byId.get(id)?.monthly[m] ?? null
  const isLinked = (id: string, m: number) => value[m]?.includes(id) ?? false
  const reasonOf = (id: string, m: number): string | null => {
    if (disabledMonths[m]) return offboardingLabel ?? 'Mês após o desligamento.'
    const item = byId.get(id)
    if (!item) return null
    const wasLinked = initial[m]?.includes(id) ?? false
    if (item.archivedAt && !wasLinked) return `Item arquivado em ${formatDate(item.archivedAt)}.`
    if (priceOf(id, m) === null)
      return `${item.name} sem preço em ${monthLabel(m as MonthIndex, year)}. Cadastre o preço em Itens de custo.`
    return null
  }

  const set = (id: string, m: number, on: boolean) => {
    const next = value.map((ids) => [...ids])
    const list = next[m] ?? []
    next[m] = on ? [...new Set([...list, id])] : list.filter((x) => x !== id)
    onChange(next)
  }
  const setYear = (id: string, on: boolean) => {
    const next = value.map((ids, m) => {
      const list = [...ids]
      if (on) return reasonOf(id, m) ? list : [...new Set([...list, id])]
      return reasonOf(id, m) && isLinked(id, m) && !disabledMonths[m]
        ? list
        : list.filter((x) => x !== id)
    })
    onChange(next)
  }
  const copyPrevious = (m: number) => {
    if (m === 0) return
    const next = value.map((ids) => [...ids])
    next[m] = (value[m - 1] ?? []).filter((id) => !reasonOf(id, m))
    onChange(next)
  }
  const clearMonth = (m: number) => {
    const next = value.map((ids) => [...ids])
    next[m] = []
    onChange(next)
  }

  const cellId = (r: number, m: number) => `${gridId}-${r}-${m}`
  const focusCell = (r: number, m: number) => {
    const nr = Math.max(0, Math.min(rowIds.length - 1, r))
    const nm = Math.max(0, Math.min(MONTH_COUNT - 1, m))
    setActive({ r: nr, m: nm })
    requestAnimationFrame(() => document.getElementById(cellId(nr, nm))?.focus())
  }
  const onKeyDown = (e: React.KeyboardEvent, r: number, m: number) => {
    const moves: Record<string, [number, number]> = {
      ArrowUp: [r - 1, m],
      ArrowDown: [r + 1, m],
      ArrowLeft: [r, m - 1],
      ArrowRight: [r, m + 1],
      Home: [r, 0],
      End: [r, MONTH_COUNT - 1],
    }
    const to = moves[e.key]
    if (!to) return
    e.preventDefault()
    focusCell(to[0], to[1])
  }

  const monthTotals = months.map((m) =>
    (value[m] ?? []).reduce((acc, id) => acc + (priceOf(id, m) ?? 0), 0),
  )
  const addable = catalog
    .filter((i) => !i.archivedAt && !rowIds.includes(i.id) && i.monthly.some((p) => p !== null))
    .map((i) => ({ id: i.id, name: `${i.name} (${COST_ITEM_TYPE_LABELS[i.type].toLowerCase()})` }))

  if (rowIds.length === 0 && !editing) {
    return <p className="text-muted-foreground">Nenhuma ferramenta ou benefício em {year}.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      {rowIds.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma ferramenta ou benefício em {year}.</p>
      ) : null}
      {rowIds.length > 0 ? (
        <div
          tabIndex={0}
          role="region"
          aria-label={`Ferramentas e benefícios de ${year}, role horizontalmente`}
          className="registry-scroll relative overflow-x-auto rounded-xl border border-border bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          style={{ scrollPaddingLeft: 240, scrollPaddingRight: 120 }}
        >
          <table className="w-max border-collapse text-sm tabular-nums">
            <thead>
              <tr className="border-b border-border">
                <th
                  scope="col"
                  className="sticky left-0 z-10 w-[240px] min-w-[240px] bg-card px-4 py-3 text-left text-label text-muted-foreground"
                >
                  Item
                </th>
                {months.map((m) => (
                  <th
                    key={m}
                    scope="col"
                    className="min-w-[72px] px-1 py-3 text-center text-label text-muted-foreground"
                  >
                    {editing ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-1.5 text-label"
                            aria-label={`Ações de ${monthLongLabel(m, year)}`}
                          >
                            {monthLabel(m, year)}
                            <ChevronDownIcon className="size-3" aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          {m > 0 ? (
                            <DropdownMenuItem onSelect={() => copyPrevious(m)}>
                              Copiar de {monthLabel((m - 1) as MonthIndex, year)}
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuItem onSelect={() => clearMonth(m)}>
                            Desmarcar todos
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      monthLabel(m, year)
                    )}
                  </th>
                ))}
                <th
                  scope="col"
                  className="sticky right-0 z-10 min-w-[120px] border-l border-border bg-card px-4 py-3 text-right text-label text-muted-foreground"
                >
                  Total {year}
                </th>
              </tr>
            </thead>
            <tbody>
              {rowIds.map((id, r) => {
                const item = byId.get(id)
                const name = item?.name ?? 'Item removido'
                const linkedMonths = months.filter((m) => isLinked(id, m))
                const allowed = months.filter((m) => !reasonOf(id, m))
                const allChecked = allowed.length > 0 && allowed.every((m) => isLinked(id, m))
                const state: boolean | 'indeterminate' = allChecked
                  ? true
                  : linkedMonths.length > 0
                    ? 'indeterminate'
                    : false
                const yearTotal = linkedMonths.reduce<number>(
                  (acc, m) => acc + (priceOf(id, m) ?? 0),
                  0,
                )
                return (
                  <tr key={id} className="group border-b border-border hover:bg-muted">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 max-w-[240px] bg-card px-4 py-2 text-left font-normal group-hover:bg-muted"
                    >
                      <span className="flex items-center gap-2">
                        {editing ? (
                          <Checkbox
                            checked={state}
                            onCheckedChange={(v) => setYear(id, v === true)}
                            aria-label={`${name} em todos os meses de ${year}`}
                          />
                        ) : null}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="truncate font-semibold">{name}</span>
                          </TooltipTrigger>
                          <TooltipContent>{name}</TooltipContent>
                        </Tooltip>
                      </span>
                      <span className="flex items-center gap-2 text-caption text-muted-foreground">
                        {item ? (
                          <StatusBadge tone="neutral">
                            {COST_ITEM_TYPE_LABELS[item.type]}
                          </StatusBadge>
                        ) : null}
                        {item?.archivedAt ? (
                          <StatusBadge tone="neutral">Arquivado</StatusBadge>
                        ) : null}
                      </span>
                    </th>
                    {months.map((m) => {
                      const on = isLinked(id, m)
                      const reason = reasonOf(id, m)
                      const price = priceOf(id, m)
                      const tip =
                        reason ??
                        `${name} · ${monthLabel(m, year)} · ${price === null ? 'sem preço' : formatBRL(price as Cents)}`
                      const isActive = active.r === r && active.m === m
                      // Bloqueada: item arquivado/sem preço/mês após desligamento — exceto desmarcar vínculo antigo.
                      const blocked = !!reason && !(on && !disabledMonths[m])
                      return (
                        <td
                          key={m}
                          className={cn('px-1 py-2 text-center', reason && editing && 'bg-muted')}
                        >
                          <Tooltip>
                            <TooltipTrigger asChild>
                              {editing ? (
                                <span className="inline-flex size-6 items-center justify-center">
                                  <Checkbox
                                    id={cellId(r, m)}
                                    tabIndex={isActive ? 0 : -1}
                                    checked={on}
                                    aria-disabled={blocked || undefined}
                                    className={cn(blocked && 'cursor-not-allowed opacity-50')}
                                    onCheckedChange={(v) => {
                                      if (!blocked) set(id, m, v === true)
                                    }}
                                    onFocus={() => setActive({ r, m })}
                                    onKeyDown={(e) => onKeyDown(e, r, m)}
                                    aria-label={`${name}, ${monthLongLabel(m, year)}${reason ? `, indisponível: ${reason}` : ''}`}
                                  />
                                </span>
                              ) : (
                                <span
                                  id={cellId(r, m)}
                                  tabIndex={isActive ? 0 : -1}
                                  onFocus={() => setActive({ r, m })}
                                  onKeyDown={(e) => onKeyDown(e, r, m)}
                                  className="inline-flex size-6 items-center justify-center rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                  {on ? (
                                    <CheckIcon className="size-4 text-foreground" aria-hidden />
                                  ) : null}
                                  <span className="sr-only">
                                    {name}, {monthLongLabel(m, year)},{' '}
                                    {on ? 'vinculado' : 'não vinculado'}
                                    {disabledMonths[m] && reason ? `, ${reason}` : ''}
                                  </span>
                                </span>
                              )}
                            </TooltipTrigger>
                            <TooltipContent>{tip}</TooltipContent>
                          </Tooltip>
                        </td>
                      )
                    })}
                    <td className="sticky right-0 z-10 border-l border-border bg-card px-4 py-2 text-right group-hover:bg-muted">
                      {formatAmount(yearTotal as Cents)}
                      <span className="sr-only">, em reais</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-border font-semibold">
                <th scope="row" className="sticky left-0 z-10 bg-card px-4 py-3 text-left">
                  Total de itens no mês
                </th>
                {monthTotals.map((v, m) => (
                  <td key={m} className="px-1 py-3 text-center text-caption">
                    {formatAmount(v as Cents)}
                    <span className="sr-only">, em reais</span>
                  </td>
                ))}
                <td className="sticky right-0 z-10 border-l border-border bg-card px-4 py-3 text-right">
                  {formatAmount(monthTotals.reduce((a, v) => a + v, 0) as Cents)}
                  <span className="sr-only">, em reais</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      ) : null}
      <p className="text-caption text-muted-foreground">Valores em R$ por pessoa e mês</p>
      {editing ? (
        <div className="w-80">
          <Combobox
            options={addable}
            value={null}
            onChange={(id) => {
              if (!id) return
              setExtra((e) => [...e, id])
              const next = value.map((ids, m) =>
                priceOf(id, m) !== null && !disabledMonths[m]
                  ? [...new Set([...ids, id])]
                  : [...ids],
              )
              onChange(next)
            }}
            placeholder="Adicionar item"
            ariaLabel="Adicionar item"
            searchPlaceholder="Buscar ferramenta ou benefício"
            emptyText="Nenhum item com preço neste ano."
          />
        </div>
      ) : null}
    </div>
  )
}
