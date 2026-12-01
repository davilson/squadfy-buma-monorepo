'use client'

import type { Route } from 'next'
import { usePathname, useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

const ORIGINS = [
  { value: 'all', label: 'Todas' },
  { value: 'screen', label: 'Tela' },
  { value: 'agent', label: 'Agente' },
] as const

export interface AuditFilterValues {
  origin: 'all' | 'screen' | 'agent'
  from?: string
  to?: string
}

/** Filtros vivem na URL (compartilhável, volta com o botão do navegador). Trocar filtro zera o cursor. */
export function AuditFilters({ value }: { value: AuditFilterValues }) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()

  function apply(next: Partial<AuditFilterValues>) {
    const merged = { ...value, ...next }
    const params = new URLSearchParams()
    if (merged.origin !== 'all') params.set('origin', merged.origin)
    if (merged.from) params.set('from', merged.from)
    if (merged.to) params.set('to', merged.to)
    const qs = params.toString()
    startTransition(() => router.push((qs ? `${pathname}?${qs}` : pathname) as Route))
  }

  const hasFilters = value.origin !== 'all' || value.from || value.to

  return (
    <div className="mb-4 flex flex-wrap items-end gap-4" aria-busy={pending} data-pending={pending || undefined}>
      <div role="radiogroup" aria-label="Origem" className="flex rounded-lg border border-border bg-muted p-1">
        {ORIGINS.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value.origin === o.value}
            onClick={() => apply({ origin: o.value })}
            className={cn(
              'h-8 rounded-md px-3 text-sm text-muted-foreground transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none',
              value.origin === o.value && 'bg-card font-medium text-foreground',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="audit-from" className="text-label text-muted-foreground">
          De
        </Label>
        <Input id="audit-from" type="date" className="w-40" value={value.from ?? ''} onChange={(e) => apply({ from: e.target.value || undefined })} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="audit-to" className="text-label text-muted-foreground">
          Até
        </Label>
        <Input id="audit-to" type="date" className="w-40" value={value.to ?? ''} onChange={(e) => apply({ to: e.target.value || undefined })} />
      </div>
      {hasFilters ? (
        <Button variant="ghost" onClick={() => apply({ origin: 'all', from: undefined, to: undefined })}>
          Limpar filtros
        </Button>
      ) : null}
    </div>
  )
}
