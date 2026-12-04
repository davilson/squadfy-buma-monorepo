'use client'

import { MoreHorizontalIcon } from 'lucide-react'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import { monthLabel, type MonthIndex } from '@/domain/fiscal/fiscal-year'
import type { SquadItem } from './types'

const TYPE: Record<SquadItem['kind'], { label: string; tone: 'neutral' | 'info' }> = {
  provider: { label: 'Pessoa', tone: 'neutral' },
  profile: { label: 'Perfil genérico', tone: 'neutral' },
  hire: { label: 'Contratar', tone: 'info' },
}

export const itemName = (i: Pick<SquadItem, 'kind' | 'personName'>) => (i.kind === 'provider' ? (i.personName ?? 'Pessoa') : i.kind === 'profile' ? 'Perfil genérico' : 'Vaga')

function varies(i: SquadItem): boolean {
  const values = new Set((i.monthlyByYear ?? []).map((m) => m.monthlyCents))
  return values.size > 1 || (i.monthlyByYear ?? []).some((m) => m.sourceYear !== null && m.sourceYear !== m.year)
}

/** "jan/27 a dez/27: R$ 11.600,00 · jan/28 a jun/28: …" — intervalos do item em cada ano (só datas). */
function yearsTooltip(i: SquadItem, period: { year: number; month: number }[]): string {
  const covered = period.slice(i.startOffset, i.startOffset + i.months)
  return (i.monthlyByYear ?? [])
    .map((m) => {
      const months = covered.filter((p) => p.year === m.year)
      const first = months[0]
      const last = months[months.length - 1]
      const range = first && last ? `${monthLabel(first.month as MonthIndex, first.year)} a ${monthLabel(last.month as MonthIndex, last.year)}` : String(m.year)
      const value = m.monthlyCents === null ? 'sem custo' : formatBRL(m.monthlyCents as Cents)
      const fallback = m.sourceYear !== null && m.sourceYear !== m.year ? ` (custo de ${m.sourceYear}; ${m.year} ainda não cadastrado)` : ''
      return `${range}: ${value}${fallback}`
    })
    .join(' · ')
}

/** Tooltip com gatilho focável (button + aria-describedby), nunca só hover. */
function Tip({ id, children, text }: { id: string; children: React.ReactNode; text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-describedby={id} className="rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent id={id}>{text}</TooltipContent>
    </Tooltip>
  )
}

/**
 * PricingTable do Squad (T6). Sem `person.salary.view` as colunas de custo **não existem** (o DTO
 * não traz o dado) e o alerta de referência também não chega (context regra 11).
 */
export function SquadItemsTable({
  items,
  canSeeCosts,
  editable,
  totalCents,
  period,
  onEdit,
  onRemove,
}: {
  items: SquadItem[]
  canSeeCosts: boolean
  editable: boolean
  period: { year: number; month: number }[]
  totalCents: number
  onEdit?: (item: SquadItem) => void
  onRemove?: (item: SquadItem) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      {!canSeeCosts ? <p className="text-caption text-muted-foreground">Seu perfil não dá acesso a salários individuais. Mostrando o custo agregado.</p> : null}
      <div className="relative rounded-lg border border-border">
        <ScrollArea type="always" className="w-full">
          <div tabIndex={0} aria-label="Tabela de pessoas do componente Squad, role horizontalmente" className="focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <Table className="min-w-[980px]">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="sticky left-0 z-10 bg-card">
                    Pessoa
                  </TableHead>
                  <TableHead scope="col">Função</TableHead>
                  <TableHead scope="col">Tipo</TableHead>
                  <TableHead scope="col" className="text-right">
                    % atuação
                  </TableHead>
                  <TableHead scope="col">Período</TableHead>
                  <TableHead scope="col" className="text-right">
                    Meses
                  </TableHead>
                  {canSeeCosts ? (
                    <>
                      <TableHead scope="col" className="text-right">
                        Custo mensal
                      </TableHead>
                      <TableHead scope="col" className="text-right">
                        Custo no período
                      </TableHead>
                    </>
                  ) : null}
                  <TableHead scope="col">Alertas</TableHead>
                  {editable ? (
                    <TableHead scope="col">
                      <span className="sr-only">Ações</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((i) => {
                  const name = itemName(i)
                  const first = i.monthlyByYear?.[0]
                  return (
                    <TableRow key={i.id}>
                      <TableHead scope="row" className="sticky left-0 z-10 max-w-[200px] truncate bg-card font-semibold" title={name}>
                        {name}
                      </TableHead>
                      <TableCell className="max-w-[220px] truncate" title={i.positionLabel}>
                        {i.positionLabel}
                      </TableCell>
                      <TableCell>
                        <StatusBadge tone={TYPE[i.kind].tone}>{TYPE[i.kind].label}</StatusBadge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatBp(i.dedicationBp as Bp, { decimals: 0 })}</TableCell>
                      <TableCell>{i.periodLabel}</TableCell>
                      <TableCell className="text-right tabular-nums">{i.months}</TableCell>
                      {canSeeCosts ? (
                        <>
                          <TableCell className="text-right tabular-nums">
                            {i.monthlyByYear === undefined ? (
                              '—'
                            ) : varies(i) ? (
                              <Tip id={`vary-${i.id}`} text={yearsTooltip(i, period)}>
                                <span className="underline decoration-dotted underline-offset-4">Varia por ano</span>
                              </Tip>
                            ) : first?.monthlyCents === null || first === undefined ? (
                              '—'
                            ) : (
                              formatBRL(first.monthlyCents as Cents)
                            )}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{i.costCents === undefined ? '—' : formatBRL(i.costCents as Cents)}</TableCell>
                        </>
                      ) : null}
                      <TableCell>
                        <span className="flex flex-wrap gap-1">
                          {i.missing ? <StatusBadge tone="crit">Sem custo</StatusBadge> : null}
                          {i.fallbackSourceYear !== null && !i.missing ? <StatusBadge tone="warn">Custo de {i.fallbackSourceYear}</StatusBadge> : null}
                          {i.referenceAlert ? (
                            <Tip
                              id={`ref-${i.id}`}
                              text={`Preço implícito ${formatBRL(i.referenceAlert.impliedCents as Cents)} por mês, ${formatBp(i.referenceAlert.deviationBp as Bp, { decimals: 0 })} abaixo da referência de ${formatBRL(i.referenceAlert.referenceCents as Cents)} para ${i.positionLabel} em ${monthLabel(i.referenceAlert.month as MonthIndex, i.referenceAlert.year)}.`}
                            >
                              <StatusBadge tone="warn">Abaixo da referência</StatusBadge>
                            </Tip>
                          ) : null}
                        </span>
                      </TableCell>
                      {editable ? (
                        <TableCell>
                          <DropdownMenu>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon-sm" aria-label={`Ações de ${name}`}>
                                    <MoreHorizontalIcon aria-hidden />
                                  </Button>
                                </DropdownMenuTrigger>
                              </TooltipTrigger>
                              <TooltipContent>Mais ações</TooltipContent>
                            </Tooltip>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => onEdit?.(i)}>Editar</DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => onRemove?.(i)}>Remover</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  )
                })}
              </TableBody>
              <TableFooter>
                <TableRow>
                  {/* Pessoa…Meses (6) + custos (2, com permissão) + Alertas: o total fica na coluna de Alertas. */}
                  <TableHead scope="row" colSpan={canSeeCosts ? 8 : 6} className="sticky left-0 bg-card">
                    Custo do time
                  </TableHead>
                  <TableCell className="text-right font-semibold tabular-nums">{formatBRL(totalCents as Cents, { whole: true })}</TableCell>
                  {editable ? <TableCell /> : null}
                </TableRow>
              </TableFooter>
            </Table>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-6 rounded-r-lg bg-gradient-to-r from-transparent to-card" />
      </div>
    </div>
  )
}
