'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useSearchParams, useSelectedLayoutSegment } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { KpiCard, type KpiVariant } from '@/components/feedback/kpi-card'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import { formatDate, formatPp } from '@/lib/format'
import { BILLING_MODEL_LABELS, PROPOSAL_STATUS_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { ProposalStatusBadge, ValidityBadge } from './badges'
import { ProposalActions, type ProposalWorkflowActions } from './proposal-actions'
import { usePreview } from './preview-store'
import type { PricingSummary, ProposalDetail, ProposalStatus } from './types'

const STEPS: readonly ProposalStatus[] = ['draft', 'in_approval', 'approved', 'sent', 'negotiating']
const TAB_LABEL: Record<string, string> = { precificacao: 'Precificação', cenarios: 'Cenários' }

/** ProposalStatusStepper (P2-9): indicador, não botão — `aria-current="step"`, sem foco. */
function StatusStepper({ detail }: { detail: ProposalDetail }) {
  const final = detail.status === 'won' || detail.status === 'lost'
  const current = final ? STEPS.length : STEPS.indexOf(detail.status)
  const last = detail.outcome?.kind === 'won' ? 'Ganha' : detail.outcome?.kind === 'lost' ? 'Perdida' : 'Ganha / perdida'
  const steps = [...STEPS.map((s) => PROPOSAL_STATUS_LABELS[s]), last]
  return (
    <ol aria-label="Etapas da proposta" className="flex flex-wrap items-center gap-2">
      {steps.map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? 'step' : undefined}
          className={cn(
            'rounded-full border px-3 py-1 text-caption',
            i === current ? 'border-primary bg-primary/15 font-semibold text-foreground' : i < current ? 'border-border text-muted-foreground' : 'border-border/60 text-subtle-foreground',
          )}
        >
          {label}
        </li>
      ))}
    </ol>
  )
}

function Kpis({ detail, summary }: { detail: ProposalDetail; summary: PricingSummary | null }) {
  // Destaque de 1s no valor recalculado (motion-principles); desligado com prefers-reduced-motion.
  const [flash, setFlash] = useState(false)
  const prev = useRef(summary?.totals.grossCents)
  useEffect(() => {
    if (prev.current === summary?.totals.grossCents) return
    prev.current = summary?.totals.grossCents
    setFlash(true)
    const t = setTimeout(() => setFlash(false), 1000)
    return () => clearTimeout(t)
  }, [summary?.totals.grossCents])

  const t = summary?.totals
  const margin = summary?.marginOnNetBp ?? null
  const target = detail.marginTargetBp
  const marginVariant: KpiVariant = margin === null || target === null ? 'default' : margin < 0 ? 'highlight-crit' : margin < target ? 'highlight-warn' : 'default'
  const months = `${detail.durationMonths} ${detail.durationMonths === 1 ? 'mês' : 'meses'}`
  const highlight = cn(flash && 'motion-safe:bg-muted')
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4" aria-live="polite">
      <KpiCard className={highlight} label="Valor do contrato" value={t ? formatBRL(t.grossCents as Cents, { whole: true }) : '—'} note={`Já com imposto · ${months}`} />
      <KpiCard
        className={highlight}
        label="Lucro bruto"
        value={t ? formatBRL(t.profitCents as Cents, { whole: true }) : '—'}
        note={t && summary?.effectiveMarkupBp !== null && summary?.effectiveMarkupBp !== undefined ? `Markup efetivo de ${formatBp(summary.effectiveMarkupBp as Bp, { decimals: 0 })} sobre ${formatBRL(t.costCents as Cents, { whole: true })} de custo` : 'Valor sem imposto − custo'}
      />
      <KpiCard
        label="Margem sobre o valor sem imposto"
        value={margin === null ? '—' : formatBp(margin as Bp)}
        variant={marginVariant}
        className={highlight}
        note={
          target === null
            ? `A BU não tem meta de ${detail.startYear}`
            : `Meta da BU: ${formatBp(target as Bp, { decimals: 0 })}${summary?.targetGapBp !== null && summary?.targetGapBp !== undefined ? ` · ${formatPp(summary.targetGapBp)}` : ''}${summary?.marginOnGrossBp !== null && summary?.marginOnGrossBp !== undefined ? ` · ${formatBp(summary.marginOnGrossBp as Bp)} sobre o contrato` : ''}`
        }
      />
      {detail.renewal ? (
        <KpiCard
          label={`Vs. ${detail.renewal.label}`}
          value={detail.renewal.deltaBp === null ? '—' : `${detail.renewal.deltaBp > 0 ? '+' : ''}${formatBp(detail.renewal.deltaBp as Bp)}`}
          note={detail.renewal.previousGrossCents === null ? 'Sem valor do contrato anterior' : `${formatBRL(detail.renewal.previousGrossCents as Cents, { whole: true })} no contrato anterior`}
        />
      ) : (
        <KpiCard
          label="Valor ponderado"
          value={t && detail.winProbabilityBp !== null ? formatBRL(Math.round((t.grossCents * detail.winProbabilityBp) / 10_000) as Cents, { whole: true }) : '—'}
          note={detail.winProbabilityBp === null ? 'Probabilidade de ganho não informada' : `Probabilidade de ganho de ${formatBp(detail.winProbabilityBp as Bp, { decimals: 0 })}`}
        />
      )}
    </div>
  )
}

/** Cabeçalho comum (T4) às abas Resumo · Precificação · Cenários. */
export function ProposalHeader({ detail, actions }: { detail: ProposalDetail; actions: ProposalWorkflowActions }) {
  const segment = useSelectedLayoutSegment()
  const params = useSearchParams()
  const preview = usePreview()
  const base = `/propostas/${detail.id}`
  const selectedId = segment === 'precificacao' ? (params.get('cenario') ?? detail.primaryScenarioId) : detail.primaryScenarioId
  const scenario = detail.scenarios.find((s) => s.id === selectedId) ?? detail.scenarios.find((s) => s.id === detail.primaryScenarioId)
  const summary = preview.scenarioId === scenario?.id && preview.summary ? preview.summary : (scenario?.summary ?? null)
  const awaiting = detail.status === 'in_approval' && !detail.permissions.canApprove

  const tabs = [
    { key: null, label: 'Resumo', href: base },
    { key: 'precificacao', label: 'Precificação', href: `${base}/precificacao` },
    { key: 'cenarios', label: 'Cenários', href: `${base}/cenarios` },
  ]

  return (
    <div className="mb-6 flex flex-col gap-5">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/propostas">Propostas</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {segment ? (
            <>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href={base as Route}>{detail.title}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{TAB_LABEL[segment] ?? ''}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          ) : (
            <BreadcrumbItem>
              <BreadcrumbPage>{detail.title}</BreadcrumbPage>
            </BreadcrumbItem>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-page-title">{detail.title}</h1>
          <div className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground">
            {detail.renewal ? <StatusBadge tone="neutral">Renovação de {detail.renewal.label}</StatusBadge> : null}
            <span className="inline-flex items-center gap-1">
              <ProposalStatusBadge status={detail.status} archived={!!detail.archivedAt} />
              <span>· v{detail.currentVersion.number}</span>
            </span>
            <span>
              {detail.buName} · {detail.durationMonths} {detail.durationMonths === 1 ? 'mês' : 'meses'} · {detail.periodLabel} · {detail.clientName} · {BILLING_MODEL_LABELS[detail.billingModel]}
            </span>
            {detail.links.docsUrl ? (
              <Button asChild variant="link" size="sm" className="h-auto p-0">
                <a href={detail.links.docsUrl} target="_blank" rel="noopener noreferrer">
                  Documentação
                </a>
              </Button>
            ) : null}
            {detail.links.commercialUrl ? (
              <Button asChild variant="link" size="sm" className="h-auto p-0">
                <a href={detail.links.commercialUrl} target="_blank" rel="noopener noreferrer">
                  Proposta comercial
                </a>
              </Button>
            ) : null}
            {detail.validity.state === 'ok' && detail.validUntil ? <span>Válida até {formatDate(`${detail.validUntil}T12:00:00Z`)}</span> : <ValidityBadge validity={detail.validity} />}
            {awaiting ? <span>Aguardando aprovação do Diretor da BU</span> : null}
          </div>
        </div>
        <ProposalActions detail={detail} actions={actions} />
      </header>

      <StatusStepper detail={detail} />

      {!detail.permissions.canEdit && !detail.archivedAt ? (
        <p className="text-caption text-muted-foreground">Somente a Diretoria geral e o Diretor da BU editam esta proposta.</p>
      ) : null}

      <p className="flex items-center gap-2 text-caption text-muted-foreground">
        {scenario?.isPrimary || !scenario ? `Cenário principal · ${scenario?.name ?? ''}` : `Cenário em edição · ${scenario.name} (não é o principal)`}
        {preview.scenarioId === scenario?.id && preview.updating ? <span className="text-subtle-foreground">Atualizando…</span> : null}
        {preview.scenarioId === scenario?.id && !preview.updating && preview.unavailable ? <span className="text-subtle-foreground">Prévia indisponível</span> : null}
      </p>

      <Kpis detail={detail} summary={summary} />

      {detail.currentVersion.frozenAt ? (
        <Alert variant="info">
          <AlertTitle>
            Versão {detail.currentVersion.number} congelada em {formatDate(detail.currentVersion.frozenAt)}
          </AlertTitle>
          <AlertDescription>
            Custos, markup, desconto e imposto ficaram fixos no envio para aprovação. Para mudar valores, revise a proposta; isso cria a versão {detail.currentVersion.number + 1}.
          </AlertDescription>
        </Alert>
      ) : null}

      <nav aria-label="Seções da proposta" className="border-b border-border">
        <ul className="flex gap-6">
          {tabs.map((tab) => {
            const active = segment === tab.key
            return (
              <li key={tab.label}>
                <Link
                  href={tab.href as Route}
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
