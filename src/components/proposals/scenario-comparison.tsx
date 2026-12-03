'use client'

import { Loader2Icon, MoreHorizontalIcon } from 'lucide-react'
import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { StatusBadge } from '@/components/feedback/status-badge'
import { callAction } from '@/components/registry/call-action'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import { formatFte, formatPp } from '@/lib/format'
import { cn } from '@/lib/utils'
import { reportActionError } from './action-feedback'
import { MAX_SCENARIOS, ScenarioNameDialog, type ScenarioActions } from './scenario-tabs'
import { itemName } from './squad-items-table'
import type { Scenario } from './types'

type VersionRef = { proposalId: string; versionId: string; expectedRev: number }

const money = (v: number | undefined) => (v === undefined ? '—' : formatBRL(v as Cents, { whole: true }))
const signWord = (v: number) => (v < 0 ? 'menos ' : v > 0 ? 'mais ' : '')
const ppSpoken = (bp: number) => `${signWord(bp)}${formatBp(Math.abs(bp) as Bp).replace('%', '')} pontos percentuais`

/**
 * T7 · Cenários: ScenarioCard no modelo de markup (P0-1), com a base da margem (P0-2) e a diferença
 * para o principal. Congelado ou sem permissão: sem ações.
 */
export function ScenarioComparison({
  scenarios,
  primaryId,
  marginTargetBp,
  durationMonths,
  editable,
  versionRef,
  actions,
  caption,
  startYear,
}: {
  scenarios: Scenario[]
  primaryId: string
  marginTargetBp: number | null
  durationMonths: number
  editable: boolean
  versionRef: VersionRef
  actions: ScenarioActions
  caption: string
  startYear: number
}) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [busyFor, setBusyFor] = useState<{ id: string; action: 'primary' | 'duplicate' | 'archive' } | null>(null)
  const [renaming, setRenaming] = useState<Scenario | null>(null)
  const [creating, setCreating] = useState(false)
  const [archiving, setArchiving] = useState<Scenario | null>(null)
  const primary = scenarios.find((s) => s.id === primaryId)
  const run = (id: string, action: 'primary' | 'duplicate' | 'archive', fn: () => Promise<{ ok: boolean } & Record<string, unknown>>, after?: () => void) => {
    setBusyFor({ id, action })
    start(async () => {
      const r = await callAction(fn as never)
      setBusyFor(null)
      after?.()
      if (!(r as { ok: boolean }).ok) reportActionError('scenarios', r as never, () => router.refresh())
    })
  }
  const ordered = [...scenarios].sort((a, b) => Number(b.id === primaryId) - Number(a.id === primaryId))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-caption text-muted-foreground">{caption}</p>
        {editable ? (
          scenarios.length >= MAX_SCENARIOS ? (
            <p className="text-caption text-muted-foreground">Limite de 4 cenários por versão.</p>
          ) : (
            <Button variant="outline" onClick={() => setCreating(true)}>
              Adicionar cenário
            </Button>
          )
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3 min-[1440px]:grid-cols-4">
        {ordered.map((s) => {
          const sum = s.summary
          const isPrimary = s.id === primaryId
          const items = s.components.flatMap((c) => c.items)
          const dGross = sum && primary?.summary && !isPrimary ? sum.totals.grossCents - primary.summary.totals.grossCents : null
          const dMargin = sum?.marginOnNetBp !== null && sum?.marginOnNetBp !== undefined && primary?.summary?.marginOnNetBp !== null && primary?.summary?.marginOnNetBp !== undefined && !isPrimary ? sum.marginOnNetBp - primary.summary.marginOnNetBp : null
          const titleId = `scenario-${s.id}`
          return (
            <article key={s.id} aria-labelledby={titleId} className={cn('flex flex-col gap-4 rounded-xl border bg-card p-6', isPrimary ? 'border-primary' : 'border-border')}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-2">
                  <h2 id={titleId} className="text-section">
                    {s.name}
                  </h2>
                  {isPrimary ? <StatusBadge tone="info">Principal</StatusBadge> : null}
                </div>
                {editable ? (
                  <DropdownMenu>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Ações do cenário ${s.name}`}>
                            <MoreHorizontalIcon aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                      </TooltipTrigger>
                      <TooltipContent>Mais ações</TooltipContent>
                    </Tooltip>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => router.push(`/propostas/${versionRef.proposalId}/precificacao?cenario=${s.id}` as Route)}>Editar</DropdownMenuItem>
                      {scenarios.length < MAX_SCENARIOS ? (
                        <DropdownMenuItem
                          onSelect={() => {
                            let n = 2
                            while (scenarios.some((x) => x.name === `${s.name} (${n})`)) n += 1
                            run(s.id, 'duplicate', () => actions.addScenario({ ...versionRef, name: `${s.name} (${n})`, fromScenarioId: s.id }) as never)
                          }}
                        >
                          Duplicar
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuItem onSelect={() => setRenaming(s)}>Renomear</DropdownMenuItem>
                      {!isPrimary ? <DropdownMenuItem onSelect={() => setArchiving(s)}>Arquivar cenário</DropdownMenuItem> : null}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : null}
              </div>

              <div className="flex flex-col gap-1">
                <p className="text-overline text-muted-foreground">Margem sobre o valor sem imposto</p>
                <p className="text-kpi-lg">{sum?.marginOnNetBp === null || sum?.marginOnNetBp === undefined ? '—' : formatBp(sum.marginOnNetBp as Bp)}</p>
                <p className="text-caption text-muted-foreground">
                  {marginTargetBp === null ? `A BU não tem meta de ${startYear}` : `Meta ${formatBp(marginTargetBp as Bp, { decimals: 0 })}${sum?.targetGapBp !== null && sum?.targetGapBp !== undefined ? ` · ${formatPp(sum.targetGapBp)}` : ''}`}
                </p>
              </div>

              {s.pricingError ? <p className="text-sm text-status-crit-foreground">Este cenário não fecha com os custos atuais. Revise a precificação.</p> : null}

              <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 border-t border-border pt-4 text-sm">
                <dt className="text-muted-foreground">Valor do contrato</dt>
                <dd className="text-right tabular-nums">{money(sum?.totals.grossCents)}</dd>
                <dt className="text-muted-foreground">Valor sem imposto</dt>
                <dd className="text-right tabular-nums">{money(sum?.totals.netCents)}</dd>
                <dt className="text-muted-foreground">Custo</dt>
                <dd className="text-right tabular-nums">{money(sum?.totals.costCents)}</dd>
                <dt className="text-muted-foreground">Lucro bruto</dt>
                <dd className="text-right tabular-nums">{money(sum?.totals.profitCents)}</dd>
                <dt className="text-muted-foreground">Margem sobre o contrato</dt>
                <dd className="text-right tabular-nums">{sum?.marginOnGrossBp === null || sum?.marginOnGrossBp === undefined ? '—' : formatBp(sum.marginOnGrossBp as Bp)}</dd>
                <dt className="text-muted-foreground">Pessoas (FTE)</dt>
                <dd className="text-right tabular-nums">{sum ? formatFte(sum.fteHundredths) : '—'}</dd>
                {dGross !== null ? (
                  <>
                    <dt className="text-muted-foreground">Vs. principal</dt>
                    <dd className="text-right tabular-nums">
                      <span aria-hidden>
                        {dGross > 0 ? '+' : ''}
                        {formatBRL(dGross as Cents, { whole: true })}
                        {dMargin !== null ? ` · ${formatPp(dMargin)}` : ''}
                      </span>
                      <span className="sr-only">
                        {signWord(dGross)}
                        {formatBRL(Math.abs(dGross) as Cents, { whole: true })}
                        {dMargin !== null ? `, ${ppSpoken(dMargin)}` : ''}
                      </span>
                    </dd>
                  </>
                ) : null}
              </dl>

              <div className="flex flex-col gap-1">
                <p className="text-caption text-muted-foreground">Time</p>
                {items.length === 0 ? (
                  <p className="text-caption">Sem pessoas</p>
                ) : (
                  <ul className="flex flex-col gap-1 text-caption">
                    {items.map((i) => (
                      <li key={i.id}>
                        {i.kind === 'provider' ? `${itemName(i)} · ${i.positionLabel}` : `${itemName(i)} · ${i.positionLabel}`} · {formatBp(i.dedicationBp as Bp, { decimals: 0 })}
                        {i.months < durationMonths ? ` · ${i.months} ${i.months === 1 ? 'mês' : 'meses'}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {sum && sum.alerts.some((a) => a.code === 'cost_not_available' || a.code === 'below_reference' || a.code === 'cost_fallback') ? (
                <div className="flex flex-col gap-1">
                  <p className="text-caption text-muted-foreground">Alertas</p>
                  <span className="flex flex-wrap gap-1">
                    {sum.alerts.map((a) =>
                      a.code === 'cost_not_available' ? (
                        <StatusBadge key={a.code} tone="crit">
                          Sem custo
                        </StatusBadge>
                      ) : a.code === 'below_reference' ? (
                        <StatusBadge key={a.code} tone="warn">
                          Abaixo da referência
                        </StatusBadge>
                      ) : a.code === 'cost_fallback' ? (
                        <StatusBadge key={a.code} tone="warn">
                          Custo de {Math.max(...items.map((i) => i.fallbackSourceYear ?? 0)) || 'ano anterior'}
                        </StatusBadge>
                      ) : null,
                    )}
                  </span>
                </div>
              ) : null}

              {editable ? (
                <div className="mt-auto pt-2">
                  {isPrimary ? (
                    <p className="text-center text-sm font-semibold">Cenário principal</p>
                  ) : (
                    <Button variant="outline" className="w-full" disabled={busy} onClick={() => run(s.id, 'primary', () => actions.setPrimaryScenario({ ...versionRef, scenarioId: s.id }) as never)}>
                      {busyFor?.id === s.id && busyFor.action === 'primary' ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                      {busyFor?.id === s.id && busyFor.action === 'primary' ? 'Salvando…' : 'Usar como principal'}
                    </Button>
                  )}
                </div>
              ) : null}
            </article>
          )
        })}
      </div>

      {scenarios.length === 1 && editable ? <p className="text-muted-foreground">Crie outro cenário para comparar, por exemplo um time enxuto ou um cenário com desconto.</p> : null}

      {creating ? <ScenarioNameDialog open mode="create" scenarios={scenarios} versionRef={versionRef} actions={actions} onClose={() => setCreating(false)} /> : null}
      {renaming ? <ScenarioNameDialog open mode="rename" initialName={renaming.name} scenarioId={renaming.id} scenarios={scenarios} versionRef={versionRef} actions={actions} onClose={() => setRenaming(null)} /> : null}

      <AlertDialog open={archiving !== null} onOpenChange={(o) => !o && !busy && setArchiving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Arquivar o cenário {archiving?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Ele sai da comparação e da lista de cenários desta versão.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <Button
              variant="destructive-outline"
              disabled={busy}
              onClick={() => {
                const s = archiving
                if (s) run(s.id, 'archive', () => actions.archiveScenario({ ...versionRef, scenarioId: s.id }) as never, () => setArchiving(null))
              }}
            >
              {busyFor?.action === 'archive' ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {busyFor?.action === 'archive' ? 'Arquivando…' : 'Arquivar cenário'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
