import { cn } from '@/lib/utils'

export type KpiVariant = 'default' | 'highlight-warn' | 'highlight-crit' | 'accent-value'

const VARIANT: Record<KpiVariant, string> = {
  default: 'border-border bg-card',
  'highlight-warn': 'border-status-warn-border bg-status-warn',
  'highlight-crit': 'border-status-crit-border bg-status-crit',
  'accent-value': 'border-border bg-card',
}

/**
 * KpiCard (custom-components.md): label · valor (text-kpi, mono) · nota de contexto com a base.
 * Variantes do catálogo: `highlight-warn`/`highlight-crit` (fundo de status) e `accent-value`
 * (valor em laranja: ação pendente). Números não animam (motion-principles).
 */
export function KpiCard({
  label,
  value,
  note,
  aside,
  variant = 'default',
  className,
}: {
  label: string
  value: string
  note: string
  aside?: React.ReactNode
  variant?: KpiVariant
  className?: string
}) {
  return (
    <div className={cn('@container flex min-w-0 flex-col gap-2 rounded-xl border p-6', VARIANT[variant], className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-muted-foreground">{label}</p>
        {aside}
      </div>
      {/* Nunca quebra linha (QA de design, rodada 1): mono ≈ 0,6em por caractere, então a fonte
          só reduz quando o valor não cabe na largura do card; 32px é o máximo (text-kpi). */}
      <p
        className={cn('text-kpi whitespace-nowrap', variant === 'accent-value' && 'text-primary')}
        style={{ fontSize: `min(32px, ${(160 / Math.max(value.length, 1)).toFixed(2)}cqi)` }}
      >
        {value}
      </p>
      <p className="text-caption text-muted-foreground">{note}</p>
    </div>
  )
}
