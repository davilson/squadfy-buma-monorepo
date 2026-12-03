'use client'

import { Loader2Icon } from 'lucide-react'
import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { callAction } from '@/components/registry/call-action'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import { cn } from '@/lib/utils'
import { reportActionError } from './action-feedback'
import type { ActionResponse, ProposalDetail } from './types'

/**
 * RenewalComparison (custom-components.md): contrato anterior × atual + diferença em R$ e %.
 * Barras `aria-hidden`; rótulos e valores em `dl` (A8). Δ < 0 em rascunho pede o motivo.
 */
export function RenewalCard({
  detail,
  saveReason,
}: {
  detail: ProposalDetail
  saveReason: (input: { id: string; expectedVersion: number; decreaseReason: string }) => Promise<ActionResponse>
}) {
  const router = useRouter()
  const r = detail.renewal
  const [reason, setReason] = useState(detail.decreaseReason ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, start] = useTransition()
  if (!r) return null
  const current = detail.scenarios.find((s) => s.id === detail.primaryScenarioId)?.summary?.totals.grossCents ?? null
  const previous = r.previousGrossCents
  const max = Math.max(current ?? 0, previous ?? 0, 1)
  const decreased = r.deltaCents !== null && r.deltaCents < 0
  const editable = decreased && detail.status === 'draft' && detail.permissions.canEdit
  const save = () => {
    if (reason.trim() === '') {
      setError('Escreva o motivo da redução.')
      return
    }
    start(async () => {
      const res = await callAction(() => saveReason({ id: detail.id, expectedVersion: detail.version, decreaseReason: reason.trim() }))
      if (res.ok) toast.success('Motivo salvo.')
      else reportActionError('save', res, () => router.refresh())
    })
  }
  const bars = [
    { label: r.label, value: previous, cls: 'bg-chart-muted' },
    { label: detail.title, value: current, cls: 'bg-primary' },
  ]
  return (
    <section id="renovacao" aria-labelledby="renewal-title" className="scroll-mt-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 id="renewal-title" className="text-section">
              Renovação
            </h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="flex flex-col gap-3">
            {bars.map((b) => (
              <div key={b.label} className="flex flex-col gap-1">
                <div className="flex justify-between gap-2 text-sm">
                  <dt>
                    {r.kind === 'proposal' && b.label === r.label && r.proposalId ? (
                      <Link href={`/propostas/${r.proposalId}` as Route} className="underline underline-offset-4">
                        {b.label}
                      </Link>
                    ) : (
                      b.label
                    )}
                  </dt>
                  <dd className="font-semibold tabular-nums">{b.value === null ? '—' : formatBRL(b.value as Cents, { whole: true })}</dd>
                </div>
                <div aria-hidden className="h-2 rounded-full bg-muted">
                  <div className={cn('h-2 rounded-full', b.cls)} style={{ width: `${b.value === null ? 0 : Math.max(2, (b.value / max) * 100)}%` }} />
                </div>
              </div>
            ))}
          </dl>
          {r.deltaCents !== null ? (
            <div className={cn('flex flex-col gap-1 rounded-lg border p-4', decreased ? 'border-status-warn-border bg-status-warn text-status-warn-foreground' : 'border-border bg-muted')}>
              <p className="text-caption">Diferença</p>
              <p className="text-kpi">{formatBRL(r.deltaCents as Cents)}</p>
              <p className="text-sm">
                {r.deltaBp === null ? '' : `${r.deltaBp > 0 ? '+' : ''}${formatBp(r.deltaBp as Bp)} ${decreased ? 'menor' : 'maior'} que ${r.label}.`}
              </p>
            </div>
          ) : null}
          {editable ? (
            <div className="flex flex-col gap-2">
              <Field data-invalid={!!error || undefined}>
                <FieldLabel htmlFor="renewal-reason">Motivo da redução</FieldLabel>
                <Textarea id="renewal-reason" value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!error || undefined} aria-describedby="renewal-reason-help" />
                {error ? <FieldError id="renewal-reason-help">{error}</FieldError> : <FieldDescription id="renewal-reason-help">Ex.: time menor, escopo reduzido.</FieldDescription>}
              </Field>
              <Button variant="outline" size="sm" className="self-end" onClick={save} disabled={busy}>
                {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                {busy ? 'Salvando…' : 'Salvar motivo'}
              </Button>
            </div>
          ) : decreased && detail.decreaseReason ? (
            <p className="text-sm">
              <span className="text-muted-foreground">Motivo da redução: </span>
              {detail.decreaseReason}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </section>
  )
}
