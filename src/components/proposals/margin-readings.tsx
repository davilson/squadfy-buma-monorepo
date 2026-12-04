import type { Route } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import { formatDate, formatPp } from '@/lib/format'
import { cn } from '@/lib/utils'
import { marginTone } from './badges'
import type { ProposalDetail } from './types'

const TONE_BOX: Record<'ok' | 'warn' | 'crit' | 'neutral', string> = {
  ok: 'border-status-ok-border bg-status-ok text-status-ok-foreground',
  warn: 'border-status-warn-border bg-status-warn text-status-warn-foreground',
  crit: 'border-status-crit-border bg-status-crit text-status-crit-foreground',
  neutral: 'border-border bg-muted text-foreground',
}

/**
 * FinancialSummaryPanel no modelo de markup (ux-audit P0-1): custo → markup → desconto → valor sem
 * imposto → imposto → valor do contrato, lucro bruto e a margem com a base (P0-2).
 */
export function FinancialSummaryPanel({ detail }: { detail: ProposalDetail }) {
  const s = detail.scenarios.find((x) => x.id === detail.primaryScenarioId)
  const sum = s?.summary
  const t = sum?.totals
  const markup = sum?.effectiveMarkupBp ?? null
  const taxes = new Set(s?.components.map((c) => c.taxRateBp))
  const taxLabel = taxes.size === 1 ? ` (${formatBp([...taxes][0] as Bp, { decimals: 0 })})` : ''
  const money = (v: number | undefined, sign = '') => (v === undefined ? '—' : `${sign}${formatBRL(v as Cents, { whole: true })}`)
  const margin = sum?.marginOnNetBp ?? null
  const tone = marginTone(margin, detail.marginTargetBp)
  const months = `${detail.durationMonths} ${detail.durationMonths === 1 ? 'mês' : 'meses'}`

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-section">Resumo financeiro</h2>
        </CardTitle>
        <p className="text-overline text-muted-foreground">
          Cenário principal · {s?.name ?? ''} · {months}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {s?.pricingError ? <p className="text-sm text-status-crit-foreground">O cenário principal não fecha com os custos atuais. Revise a precificação.</p> : null}
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Custo</dt>
          <dd className="text-right tabular-nums">{money(t?.costCents)}</dd>
          <dt className="text-muted-foreground">Markup{markup !== null ? ` (${formatBp(markup as Bp, { decimals: 0 })})` : ''}</dt>
          <dd className="text-right tabular-nums">{money(t?.markupCents, '+ ')}</dd>
          <dt className="text-muted-foreground">Desconto</dt>
          <dd className="text-right tabular-nums">{money(t?.discountCents, '− ')}</dd>
          <dt className="border-t border-border pt-2 font-semibold">Valor sem imposto</dt>
          <dd className="border-t border-border pt-2 text-right font-semibold tabular-nums">{money(t?.netCents)}</dd>
          <dt className="text-muted-foreground">Imposto{taxLabel}</dt>
          <dd className="text-right tabular-nums">{money(t?.taxCents, '+ ')}</dd>
          <dt className="border-t border-border pt-2 font-semibold">Valor do contrato</dt>
          <dd className="border-t border-border pt-2 text-right font-semibold tabular-nums">{money(t?.grossCents)}</dd>
          <dt>
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" className="text-muted-foreground underline decoration-dotted underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                  Lucro bruto
                </button>
              </TooltipTrigger>
              <TooltipContent>Valor sem imposto − custo.</TooltipContent>
            </Tooltip>
          </dt>
          <dd className="text-right tabular-nums">{money(t?.profitCents)}</dd>
        </dl>
        <div className={cn('flex flex-col gap-1 rounded-lg border p-4', TONE_BOX[tone])}>
          <p className="text-kpi-lg">{margin === null ? '—' : formatBp(margin as Bp)}</p>
          <p className="text-caption">
            sobre o valor sem imposto
            {detail.marginTargetBp === null
              ? ` · a BU não tem meta de ${detail.startYear}`
              : ` · meta ${formatBp(detail.marginTargetBp as Bp, { decimals: 0 })}${sum?.targetGapBp !== null && sum?.targetGapBp !== undefined ? ` · ${formatPp(sum.targetGapBp)}` : ''}`}
          </p>
        </div>
        {detail.currentVersion.frozenAt ? (
          <p className="text-caption text-muted-foreground">Custos congelados no envio para aprovação ({formatDate(detail.currentVersion.frozenAt)}).</p>
        ) : null}
        <div className="flex flex-col gap-2">
          <Button asChild variant="outline">
            <Link href={`/propostas/${detail.id}/precificacao` as Route}>Ver cálculo</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/propostas/${detail.id}/cenarios` as Route}>Comparar cenários</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
