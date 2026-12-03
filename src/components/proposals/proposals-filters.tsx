'use client'

import type { Route } from 'next'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BILLING_MODEL_LABELS, PROPOSAL_STATUS_LABELS, type ProposalStatusKey } from '@/lib/labels'

const ALL = '__all'

/** Filtros da lista (T1/T2) na URL (`?q=`, `?cliente=`, `?modelo=`, `?status=`), aplicados no servidor. */
export function ProposalsFilters({ clients, showStatus }: { clients: { id: string; name: string }[]; showStatus: boolean }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value === null || value === '' || value === ALL) next.delete(key)
    else next.set(key, value)
    router.replace(`${pathname}?${next.toString()}` as Route)
  }

  // Busca com debounce de 300 ms (não navega a cada tecla).
  useEffect(() => {
    if (q === (params.get('q') ?? '')) return
    const t = setTimeout(() => set('q', q.trim()), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const active = ['q', 'cliente', 'modelo', 'status'].some((k) => params.get(k)) || params.get('escopo')

  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="flex min-w-[260px] flex-1 flex-col gap-1">
        <Label htmlFor="proposal-search">Buscar</Label>
        <Input id="proposal-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome da proposta ou cliente" />
      </div>
      <div className="flex w-56 flex-col gap-1">
        <Label htmlFor="proposal-client">Cliente</Label>
        <Select value={params.get('cliente') ?? ALL} onValueChange={(v) => set('cliente', v)}>
          <SelectTrigger id="proposal-client" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos</SelectItem>
            {clients.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex w-56 flex-col gap-1">
        <Label htmlFor="proposal-model">Modelo de contrato</Label>
        <Select value={params.get('modelo') ?? ALL} onValueChange={(v) => set('modelo', v)}>
          <SelectTrigger id="proposal-model" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos</SelectItem>
            {Object.entries(BILLING_MODEL_LABELS).map(([k, label]) => (
              <SelectItem key={k} value={k}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {showStatus ? (
        <div className="flex w-56 flex-col gap-1">
          <Label htmlFor="proposal-status">Status</Label>
          <Select
            value={params.get('status') ?? params.get('escopo') ?? 'open'}
            onValueChange={(v) => {
              const next = new URLSearchParams(params)
              next.delete('status')
              next.delete('escopo')
              if (v === 'all' || v === 'archived') next.set('escopo', v)
              else if (v !== 'open') next.set('status', v)
              router.replace(`${pathname}?${next.toString()}` as Route)
            }}
          >
            <SelectTrigger id="proposal-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="open">Abertas</SelectItem>
              <SelectItem value="all">Todos</SelectItem>
              {(Object.keys(PROPOSAL_STATUS_LABELS) as ProposalStatusKey[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {PROPOSAL_STATUS_LABELS[k]}
                </SelectItem>
              ))}
              <SelectItem value="archived">Arquivadas</SelectItem>
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {active ? (
        <Button
          variant="link"
          onClick={() => {
            setQ('')
            const next = new URLSearchParams()
            const view = params.get('view')
            if (view) next.set('view', view)
            router.replace(`${pathname}?${next.toString()}` as Route)
          }}
        >
          Limpar filtros
        </Button>
      ) : null}
    </div>
  )
}
