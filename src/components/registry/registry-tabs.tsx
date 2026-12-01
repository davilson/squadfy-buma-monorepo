'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import { FiscalYearSelect } from './fiscal-year-select'
import { useRegistryEditing } from './registry-editing'

export interface RegistryTab {
  href: Route
  label: string
  /** Aba com grade por ano fiscal (mostra o seletor de ano). */
  yearly: boolean
  /** Aba escopada por BU (o contexto cita a BU — DS 1.2.0). */
  scopedByBu: boolean
}

/**
 * Cabeçalho da seção Cadastros e metas: contexto + título + seletor de ano + abas (rotas).
 * Abas são links (aria-current), não estado local: cada aba tem URL própria.
 */
export function RegistryHeader({
  tabs,
  businessUnits,
  defaultBuId,
  years,
  defaultYear,
}: {
  tabs: readonly RegistryTab[]
  businessUnits: readonly { id: string; name: string }[]
  defaultBuId: string | null
  years: readonly number[]
  defaultYear: number
}) {
  const pathname = usePathname()
  const params = useSearchParams()
  const editing = useRegistryEditing()
  // Mesma regra da página: `?bu=` permitido, senão a BU do seletor do shell.
  const buName =
    (
      businessUnits.find((b) => b.id === params.get('bu')) ??
      businessUnits.find((b) => b.id === defaultBuId)
    )?.name ?? null
  const current = tabs.find((t) => pathname === t.href || pathname.startsWith(`${t.href}/`))
  const context = `Base usada em todos os cálculos de custo, preço e margem${current?.scopedByBu && buName ? ` · ${buName}` : ''}`
  const ano = params.get('ano')
  const parsed = Number(ano)
  const year = Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100 ? parsed : defaultYear
  const yearList = [...new Set([...years, year])].sort((a, b) => a - b)

  return (
    <div className="mb-8 flex flex-col gap-6">
      <header className="flex min-h-16 flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-caption text-muted-foreground">{context}</p>
          <h1 className="text-page-title">Cadastros e metas</h1>
        </div>
        {current?.yearly ? (
          <FiscalYearSelect years={yearList} value={year} disabled={editing} />
        ) : null}
      </header>
      <nav aria-label="Cadastros" className="border-b border-border">
        <ul className="flex flex-wrap gap-6">
          {tabs.map((tab) => {
            const active = tab === current
            const href = (tab.yearly && ano ? `${tab.href}?ano=${ano}` : tab.href) as Route
            return (
              <li key={tab.href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    '-mb-px inline-flex border-b-2 border-transparent py-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    active && 'border-primary text-foreground',
                  )}
                >
                  {tab.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
