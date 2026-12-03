'use client'

import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react'
import type { Route } from 'next'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { StatusBadge } from '@/components/feedback/status-badge'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import { formatBRLCompact, formatDate, relativeDays } from '@/lib/format'
import { BILLING_MODEL_LABELS } from '@/lib/labels'
import { ProposalMarginBadge, ProposalStatusBadge, ValidityBadge } from './badges'
import type { ProposalCard } from './types'

type SortKey = 'title' | 'gross' | 'margin' | 'probability' | 'validity' | 'updated'
type Dir = 'asc' | 'desc'

const value = (c: ProposalCard, key: SortKey): number | string => {
  switch (key) {
    case 'title':
      return c.title.toLocaleLowerCase('pt-BR')
    case 'gross':
      return c.grossCents ?? -1
    case 'margin':
      return c.marginOnNetBp ?? -100_000
    case 'probability':
      return c.winProbabilityBp ?? -1
    case 'validity':
      return c.validUntil ?? '9999'
    case 'updated':
      return c.updatedAt
  }
}

/** Lista (T2): tabela densa, ordenável (aria-sort), com fade e scrollbar quando há mais colunas. */
export function ProposalsTable({ cards, showBu }: { cards: ProposalCard[]; showBu: boolean }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: Dir }>({ key: 'updated', dir: 'desc' })
  const rows = useMemo(() => {
    const sorted = [...cards].sort((a, b) => {
      const x = value(a, sort.key)
      const y = value(b, sort.key)
      return x < y ? -1 : x > y ? 1 : 0
    })
    return sort.dir === 'asc' ? sorted : sorted.reverse()
  }, [cards, sort])

  const header = (key: SortKey, label: string, align: 'left' | 'right' = 'left') => {
    const active = sort.key === key
    return (
      <TableHead scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={align === 'right' ? 'text-right' : undefined}>
        <button
          type="button"
          onClick={() => setSort((s) => ({ key, dir: s.key === key && s.dir === 'desc' ? 'asc' : 'desc' }))}
          className="inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {label}
          {active ? sort.dir === 'asc' ? <ArrowUpIcon className="size-3.5" aria-hidden /> : <ArrowDownIcon className="size-3.5" aria-hidden /> : null}
        </button>
      </TableHead>
    )
  }

  const total = cards.reduce((acc, c) => acc + (c.grossCents ?? 0), 0)

  return (
    <div className="flex flex-col gap-3">
      <div className="relative rounded-xl border border-border bg-card">
        <ScrollArea type="always" className="w-full">
          <div role="region" tabIndex={0} aria-label="Tabela de propostas, role horizontalmente" className="focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <Table className="min-w-[1100px]">
              <TableHeader>
                <TableRow>
                  {header('title', 'Proposta')}
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col" className="text-right">
                    Versão
                  </TableHead>
                  <TableHead scope="col">Modelo</TableHead>
                  {header('gross', 'Valor do contrato', 'right')}
                  {header('margin', 'Margem s/ valor sem imposto', 'right')}
                  {header('probability', 'Probabilidade', 'right')}
                  {header('validity', 'Validade')}
                  {header('updated', 'Atualizada', 'right')}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c) => {
                  const days = relativeDays(c.updatedAt)
                  return (
                    <TableRow key={c.id}>
                      <TableCell className="sticky left-0 z-10 max-w-[280px] bg-card">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Link href={`/propostas/${c.id}` as Route} className="block truncate text-sm font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                              {c.title}
                            </Link>
                          </TooltipTrigger>
                          <TooltipContent>{c.title}</TooltipContent>
                        </Tooltip>
                        <span className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground">
                          {c.clientName}
                          {showBu ? ` · ${c.buName}` : ''}
                          {c.isRenewal ? <StatusBadge tone="neutral">Renovação</StatusBadge> : null}
                        </span>
                      </TableCell>
                      <TableCell>
                        <ProposalStatusBadge status={c.status} archived={c.archived} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">v{c.versionNumber}</TableCell>
                      <TableCell>{BILLING_MODEL_LABELS[c.billingModel]}</TableCell>
                      <TableCell className="text-right tabular-nums">{c.grossCents === null ? '—' : formatBRL(c.grossCents as Cents, { whole: true })}</TableCell>
                      <TableCell className="text-right">
                        <ProposalMarginBadge marginBp={c.marginOnNetBp} targetBp={c.marginTargetBp} label="" />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{c.winProbabilityBp === null ? '—' : formatBp(c.winProbabilityBp as Bp, { decimals: 0 })}</TableCell>
                      <TableCell>
                        <span className="flex flex-wrap items-center gap-2">
                          {c.validUntil ? formatDate(`${c.validUntil}T12:00:00Z`) : '—'}
                          <ValidityBadge validity={c.validity} />
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-subtle-foreground">{days <= 0 ? 'hoje' : `há ${days} ${days === 1 ? 'dia' : 'dias'}`}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-6 rounded-r-xl bg-gradient-to-r from-transparent to-card" />
      </div>
      <p className="text-caption text-muted-foreground">
        {cards.length} {cards.length === 1 ? 'proposta' : 'propostas'} · {formatBRLCompact(total)} em valor do contrato
      </p>
    </div>
  )
}
