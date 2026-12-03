import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import { cn } from '@/lib/utils'
import type { Component, PricingSummary } from './types'

/**
 * PricingWaterfall ("Do custo ao valor do contrato"): soma dos componentes na ordem da planilha.
 * Barras `aria-hidden`; rótulo e valor de cada etapa numa `dl` (A8). Números não animam.
 * Cores (design.md › Ativos): custo `--chart-muted`, markup `--chart-1`, desconto `--chart-2`,
 * imposto `--chart-4`, contrato `--foreground`.
 */
export function PricingCascade({ components, summary }: { components: Component[]; summary: PricingSummary | null }) {
  const t = summary?.totals
  const squad = components.reduce((a, c) => a + c.squadCostCents, 0)
  const direct = components.reduce((a, c) => a + c.directCostCents, 0)
  const gross = Math.max(t?.grossCents ?? 0, 1)
  const markups = new Set(components.map((c) => c.markupBp))
  const taxes = new Set(components.map((c) => c.taxRateBp))
  const markupLabel =
    markups.size <= 1
      ? `Markup (${formatBp(([...markups][0] ?? 0) as Bp, { decimals: 0 })})`
      : `Markup (efetivo ${summary?.effectiveMarkupBp === null || summary?.effectiveMarkupBp === undefined ? '—' : formatBp(summary.effectiveMarkupBp as Bp)})`
  const taxLabel = taxes.size === 1 ? `Imposto (${formatBp([...taxes][0] as Bp, { decimals: 0 })})` : 'Imposto'

  // Cascata: cada barra começa onde a anterior terminou (desconto volta para a esquerda).
  const steps = [
    { label: 'Custo do time', value: squad, cls: 'bg-chart-muted', sign: 1 },
    { label: 'Custos diretos e fornecedores', value: direct, cls: 'bg-chart-muted', sign: 1 },
    { label: markupLabel, value: t?.markupCents ?? 0, cls: 'bg-chart-1', sign: 1 },
    { label: 'Desconto', value: t?.discountCents ?? 0, cls: 'bg-chart-2', sign: -1 },
    { label: taxLabel, value: t?.taxCents ?? 0, cls: 'bg-chart-4', sign: 1 },
  ] as const
  const ends = steps.reduce<number[]>((acc, s) => [...acc, (acc[acc.length - 1] ?? 0) + s.sign * s.value], [])
  const rows = steps.map((s, i) => {
    const before = i === 0 ? 0 : (ends[i - 1] ?? 0)
    const from = s.sign === 1 ? before : before - s.value
    return { ...s, left: (from / gross) * 100, width: (s.value / gross) * 100 }
  })
  const markupEff = summary?.effectiveMarkupBp ?? null
  const onNet = summary?.marginOnNetBp ?? null
  const onGross = summary?.marginOnGrossBp ?? null

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-section">Do custo ao valor do contrato</h2>
        </CardTitle>
        <p className="text-caption text-muted-foreground">Soma dos componentes, na ordem em que a planilha calcula</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="flex flex-col gap-3">
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-[200px_1fr_140px] items-center gap-4">
              <dt className="text-sm">{r.label}</dt>
              <div aria-hidden className="relative h-6 rounded-md bg-muted">
                <div className={cn('absolute inset-y-0 rounded-md', r.cls)} style={{ left: `${r.left}%`, width: `${Math.max(r.value > 0 ? 0.5 : 0, r.width)}%` }} />
              </div>
              <dd className="text-right text-sm tabular-nums">
                {r.sign === -1 && r.value > 0 ? '− ' : ''}
                {formatBRL(r.value as Cents, { whole: true })}
              </dd>
            </div>
          ))}
          <div className="grid grid-cols-[200px_1fr_140px] items-center gap-4">
            <dt className="text-sm font-semibold">Valor do contrato</dt>
            <div aria-hidden className="relative h-6 rounded-md bg-muted">
              <div className="absolute inset-y-0 left-0 w-full rounded-md bg-foreground" />
            </div>
            <dd className="text-right text-sm font-semibold tabular-nums">{formatBRL((t?.grossCents ?? 0) as Cents, { whole: true })}</dd>
          </div>
        </dl>
        <Alert variant="info">
          <AlertTitle>Markup não é margem</AlertTitle>
          <AlertDescription>
            O markup de {markupEff === null ? '—' : formatBp(markupEff as Bp, { decimals: markupEff % 100 === 0 ? 0 : 1 })} sobre o custo vira {onNet === null ? '—' : formatBp(onNet as Bp)} de margem sobre o valor sem imposto e {onGross === null ? '—' : formatBp(onGross as Bp)} sobre o valor do contrato. O sistema mostra as três leituras para evitar comparar números diferentes com a meta.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}
