import { StatusBadge, type StatusTone } from '@/components/feedback/status-badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatBp, type Bp } from '@/domain/money'
import { PROPOSAL_STATUS_LABELS, PROPOSAL_STATUS_TONE } from '@/lib/labels'
import type { ProposalStatus, Validity } from './types'

/** Faixa de atenção abaixo da meta (MarginBadge: warn até 5 pp abaixo; crit abaixo disso). */
const WARN_BAND_BP = 500

/** Tom da margem pela distância da meta; sem meta ou sem margem, `neutral`. */
export function marginTone(marginBp: number | null, targetBp: number | null): Exclude<StatusTone, 'info'> {
  if (marginBp === null || targetBp === null) return 'neutral'
  if (marginBp < 0) return 'crit'
  if (marginBp >= targetBp) return 'ok'
  return marginBp >= targetBp - WARN_BAND_BP ? 'warn' : 'crit'
}

export function ProposalStatusBadge({ status, archived = false }: { status: ProposalStatus; archived?: boolean }) {
  if (archived) return <StatusBadge tone="neutral">Arquivada</StatusBadge>
  return <StatusBadge tone={PROPOSAL_STATUS_TONE[status]}>{PROPOSAL_STATUS_LABELS[status]}</StatusBadge>
}

/** "Vence em 3 dias" (warn) / "Vencida" (crit); nada quando ok ou sem validade. */
export function ValidityBadge({ validity }: { validity: Validity }) {
  if (validity.state === 'expired') return <StatusBadge tone="crit">Vencida</StatusBadge>
  if (validity.state === 'expiring') {
    const d = validity.daysLeft ?? 0
    return <StatusBadge tone="warn">{d === 0 ? 'Vence hoje' : `Vence em ${d} ${d === 1 ? 'dia' : 'dias'}`}</StatusBadge>
  }
  return null
}

const baseText = (marginBp: number, targetBp: number | null, year?: number) =>
  `${formatBp(marginBp as Bp)} sobre o valor sem imposto · ${targetBp === null ? `a BU não tem meta${year ? ` de ${year}` : ''}` : `meta da BU ${formatBp(targetBp as Bp, { decimals: 0 })}`}`

/**
 * Margem compacta com a base no tooltip (P0-2). `withTooltip` só fora de links (dentro do card do
 * kanban a base já está no nome acessível — sem elemento interativo aninhado).
 */
export function ProposalMarginBadge({
  marginBp,
  targetBp,
  label = 'Margem',
  withTooltip = true,
}: {
  marginBp: number | null
  targetBp: number | null
  label?: string
  withTooltip?: boolean
}) {
  if (marginBp === null) return <StatusBadge tone="neutral">{label} —</StatusBadge>
  const badge = (
    <StatusBadge tone={marginTone(marginBp, targetBp)}>
      {label} {formatBp(marginBp as Bp, { decimals: 0 })}
    </StatusBadge>
  )
  if (!withTooltip) return badge
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" className="rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none" aria-describedby={undefined}>
          {badge}
          <span className="sr-only">: {baseText(marginBp, targetBp)}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent>{baseText(marginBp, targetBp)}</TooltipContent>
    </Tooltip>
  )
}
