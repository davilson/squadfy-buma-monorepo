'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useMemo, useState } from 'react'
import { EmptyState } from '@/components/feedback/empty-state'
import { StatusBadge } from '@/components/feedback/status-badge'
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
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatBRL, type Cents } from '@/domain/money'
import { POSITION_LEVEL_LABELS, PROVIDER_STATUS_LABELS, PROVIDER_STATUS_TONE } from '@/lib/labels'
import { Combobox } from './combobox'
import { ProviderDialog, type ProviderFormActions } from './provider-dialog'
import type { ProviderFormOptions, ProviderList } from './types'

type StatusFilter = 'current' | 'all' | 'offboarded'
type SortKey = 'name' | 'monthly'

const money = (v: number | undefined) => (v === undefined ? '—' : formatBRL(v as Cents))

/**
 * T2 · Prestadores. Sem permissão de salário, as colunas de contrato/custo e o rodapé somado
 * não existem (o DTO nem traz os campos — B3).
 */
export function ProvidersTable({
  list,
  year,
  status,
  buName,
  defaultBuId,
  options,
  actions,
}: {
  list: ProviderList
  year: number
  status: StatusFilter
  buName: string | null
  defaultBuId: string | null
  options: ProviderFormOptions | null
  actions: ProviderFormActions
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [positionFilter, setPositionFilter] = useState<string | null>(null)
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({
    key: 'name',
    dir: 'asc',
  })
  const [formOpen, setFormOpen] = useState(false)
  const costs = list.canSeeCosts

  const setStatus = (v: string) => {
    const next = new URLSearchParams(params)
    if (v === 'current') next.delete('status')
    else next.set('status', v)
    router.replace(`${pathname}?${next.toString()}` as Route)
  }

  const positions = useMemo(() => {
    const seen = new Map<string, string>()
    for (const p of list.providers)
      seen.set(
        p.positionId,
        `${p.positionName}${p.level ? ` · ${POSITION_LEVEL_LABELS[p.level]}` : ''}`,
      )
    return [...seen]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [list.providers])

  const rows = useMemo(() => {
    const filtered = list.providers.filter(
      (p) => !positionFilter || p.positionId === positionFilter,
    )
    const dir = sort.dir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) =>
      sort.key === 'name'
        ? a.name.localeCompare(b.name, 'pt-BR') * dir
        : ((a.cost?.monthly ?? -1) - (b.cost?.monthly ?? -1)) * dir,
    )
  }, [list.providers, positionFilter, sort])

  const sortButton = (key: SortKey, label: string) => (
    <button
      type="button"
      className="inline-flex items-center gap-1 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      onClick={() =>
        setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))
      }
    >
      {label}
      <span aria-hidden>{sort.key === key ? (sort.dir === 'asc' ? '↑' : '↓') : ''}</span>
    </button>
  )
  const ariaSort = (key: SortKey) =>
    sort.key === key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'

  const canCreate =
    list.canEdit && !!options && options.businessUnits.length > 0 && options.positions.length > 0
  const newButton = canCreate ? (
    <Button onClick={() => setFormOpen(true)}>Novo prestador</Button>
  ) : null
  const nothingAtAll = list.totalCount === 0

  return (
    <section aria-labelledby="providers-title" className="flex flex-col gap-4">
      <h2 id="providers-title" className="sr-only">
        Prestadores
      </h2>
      {nothingAtAll ? (
        <EmptyState
          title={`Nenhum prestador cadastrado${buName ? ` em ${buName}` : ''}`}
          description="Cadastre o primeiro prestador para calcular custos."
          action={newButton ?? undefined}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="providers-status" className="text-label text-muted-foreground">
                  Status
                </label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="providers-status" className="w-56">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="current">Ativos e em contratação</SelectItem>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="offboarded">Desligados</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex w-64 flex-col gap-1">
                <label htmlFor="providers-position" className="text-label text-muted-foreground">
                  Cargo
                </label>
                <Combobox
                  id="providers-position"
                  options={positions}
                  value={positionFilter}
                  onChange={setPositionFilter}
                  placeholder="Todos os cargos"
                  searchPlaceholder="Buscar cargo"
                  noneLabel="Todos os cargos"
                />
              </div>
            </div>
            {newButton}
          </div>
          {!costs ? (
            <p className="text-caption text-muted-foreground">
              Seu perfil não dá acesso a valores de contrato.
            </p>
          ) : null}
          {rows.length === 0 ? (
            <EmptyState
              title="Nenhum prestador com esses filtros."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setPositionFilter(null)
                    setStatus('current')
                  }}
                >
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <div className="relative overflow-x-auto rounded-xl border border-border bg-card px-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col" aria-sort={ariaSort('name')}>
                      {sortButton('name', 'Prestador')}
                    </TableHead>
                    <TableHead scope="col">Cargo</TableHead>
                    <TableHead scope="col">Nível</TableHead>
                    {list.showBu ? <TableHead scope="col">BU</TableHead> : null}
                    <TableHead scope="col">Status</TableHead>
                    {costs ? (
                      <>
                        <TableHead scope="col" className="text-right">
                          Contrato no ano
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="text-right"
                          aria-sort={ariaSort('monthly')}
                        >
                          <Tooltip>
                            <TooltipTrigger asChild>
                              {sortButton('monthly', 'Custo mensal (diluído)')}
                            </TooltipTrigger>
                            <TooltipContent>
                              (contrato no ano + 13ª nota + itens no ano) ÷ 12
                            </TooltipContent>
                          </Tooltip>
                        </TableHead>
                        <TableHead scope="col" className="text-right">
                          Custo/hora
                        </TableHead>
                      </>
                    ) : null}
                    <TableHead scope="col">
                      <span className="sr-only">Ações</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((p) => {
                    const href = `/cadastros/prestadores/${p.id}?ano=${year}` as Route
                    return (
                      <TableRow
                        key={p.id}
                        className="cursor-pointer"
                        onClick={() => router.push(href)}
                      >
                        <TableCell>
                          <div className="flex max-w-[260px] flex-col">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Link
                                  href={href}
                                  className="truncate font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {p.name}
                                </Link>
                              </TooltipTrigger>
                              <TooltipContent>{p.name}</TooltipContent>
                            </Tooltip>
                            {p.email ? (
                              <span className="truncate text-caption text-muted-foreground">
                                {p.email}
                              </span>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>{p.positionName}</TableCell>
                        <TableCell>{p.level ? POSITION_LEVEL_LABELS[p.level] : '—'}</TableCell>
                        {list.showBu ? <TableCell>{p.buName}</TableCell> : null}
                        <TableCell>
                          <StatusBadge tone={PROVIDER_STATUS_TONE[p.status]}>
                            {PROVIDER_STATUS_LABELS[p.status]}
                          </StatusBadge>
                        </TableCell>
                        {costs ? (
                          p.hasPlan ? (
                            <>
                              <TableCell className="text-right tabular-nums">
                                {money(p.cost?.contractWithThirteenth)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {money(p.cost?.monthly)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {money(p.cost?.hourly)}
                              </TableCell>
                            </>
                          ) : (
                            <TableCell colSpan={3} className="text-right">
                              <StatusBadge tone="neutral">Sem plano em {year}</StatusBadge>
                            </TableCell>
                          )
                        ) : null}
                        <TableCell className="w-28 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            asChild
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link href={href}>Abrir plano</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
                {costs && list.totalMonthly !== null ? (
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={list.showBu ? 9 : 8} className="text-muted-foreground">
                        {rows.length} {rows.length === 1 ? 'prestador' : 'prestadores'} · custo
                        mensal somado{' '}
                        {formatBRL(rows.reduce((a, p) => a + (p.cost?.monthly ?? 0), 0) as Cents)}{' '}
                        (diluído)
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                ) : null}
              </Table>
            </div>
          )}
        </>
      )}
      {canCreate && options ? (
        <ProviderDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          editing={null}
          options={options}
          defaultBuId={defaultBuId}
          year={year}
          actions={actions}
        />
      ) : null}
    </section>
  )
}
