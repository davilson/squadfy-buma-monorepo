import type { Route } from 'next'
import Link from 'next/link'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Button } from '@/components/ui/button'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { formatBp, type Bp } from '@/domain/money'
import { compactUnit, formatBRLCompact, relativeDays } from '@/lib/format'
import { BILLING_MODEL_LABELS, PROPOSAL_STATUS_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { ProposalMarginBadge } from './badges'
import type { ProposalCard, ProposalList, ProposalStatus } from './types'

const COLUMNS: readonly Exclude<ProposalStatus, 'won' | 'lost'>[] = ['draft', 'in_approval', 'approved', 'sent', 'negotiating']

/** Bolinhas decorativas (aria-hidden): o nome da coluna carrega o significado. */
const DOT: Record<(typeof COLUMNS)[number], string> = {
  draft: 'bg-chart-muted',
  in_approval: 'bg-chart-4',
  approved: 'bg-status-ok-foreground',
  sent: 'bg-chart-5',
  negotiating: 'bg-chart-3',
}

function contextual(card: ProposalCard): { text: string; urgent: boolean } {
  if (card.awaitingYou) return { text: 'Aguarda você', urgent: true }
  if (card.needsReview) return { text: 'Revise para enviar', urgent: true }
  if (card.validity.state === 'expired') return { text: 'Vencida', urgent: false }
  if (card.validity.state === 'expiring') {
    const d = card.validity.daysLeft ?? 0
    return { text: d === 0 ? 'Vence hoje' : `Vence em ${d} ${d === 1 ? 'dia' : 'dias'}`, urgent: false }
  }
  const days = relativeDays(card.updatedAt)
  return { text: days <= 0 ? 'Editado hoje' : `Editado há ${days} ${days === 1 ? 'dia' : 'dias'}`, urgent: false }
}

/** Ordem do design: "aguarda você" → validade mais próxima → atualização mais recente. */
function sortCards(cards: ProposalCard[]): ProposalCard[] {
  const days = (c: ProposalCard) => c.validity.daysLeft ?? Number.POSITIVE_INFINITY
  return [...cards].sort(
    (a, b) =>
      Number(b.awaitingYou || b.needsReview) - Number(a.awaitingYou || a.needsReview) ||
      days(a) - days(b) ||
      b.updatedAt.localeCompare(a.updatedAt),
  )
}

/** ProposalCard (custom-components.md, ajustado no epic-003): link com nome acessível completo. */
export function ProposalCardLink({ card, showBu }: { card: ProposalCard; showBu: boolean }) {
  const ctx = contextual(card)
  const value = card.grossCents === null ? '—' : formatBRLCompact(card.grossCents)
  const margin = card.marginOnNetBp === null ? 'margem não calculada' : `margem ${formatBp(card.marginOnNetBp as Bp, { decimals: 0 })} sobre o valor sem imposto`
  const accessible = [
    card.title,
    `versão ${card.versionNumber}`,
    card.clientName,
    showBu ? card.buName : null,
    BILLING_MODEL_LABELS[card.billingModel].toLowerCase(),
    margin,
    value === '—' ? 'valor não calculado' : value,
    ctx.text.toLowerCase(),
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <Link
      href={`/propostas/${card.id}` as Route}
      aria-label={accessible}
      className={cn(
        'flex flex-col gap-3 rounded-lg border bg-card p-4 transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none',
        ctx.urgent ? 'border-primary' : 'border-border',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="line-clamp-2 text-sm font-semibold">{card.title}</p>
        <span className="text-caption text-muted-foreground">v{card.versionNumber}</span>
      </div>
      <p className="-mt-2 text-caption text-muted-foreground">
        {card.clientName}
        {showBu ? ` · ${card.buName}` : ''}
      </p>
      <div className="flex flex-col items-start gap-1">
        <StatusBadge tone="neutral">{BILLING_MODEL_LABELS[card.billingModel]}</StatusBadge>
        <ProposalMarginBadge marginBp={card.marginOnNetBp} targetBp={card.marginTargetBp} withTooltip={false} />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-3">
        <span className="font-mono text-sm font-bold tabular-nums">{value}</span>
        <span className={cn('text-caption', ctx.urgent ? 'text-primary' : 'text-muted-foreground')}>{ctx.text}</span>
      </div>
    </Link>
  )
}

/**
 * Kanban compacto (decisão do IDEATE; ux-audit P1-4): 5 colunas abertas sempre visíveis e
 * Ganhas/Perdidas como contadores que abrem a Lista filtrada. Sem drag-and-drop.
 */
export function ProposalsKanban({ list, showBu, listHref }: { list: ProposalList; showBu: boolean; listHref: (scope: 'won' | 'lost') => Route }) {
  const { outcomes } = list
  const outcomeUnit = compactUnit([outcomes.wonGrossCents, outcomes.lostGrossCents])
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={listHref('won')}>
            Ganhas em {outcomes.fiscalYear} · {outcomes.wonCount} · {formatBRLCompact(outcomes.wonGrossCents, outcomeUnit)}
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={listHref('lost')}>
            Perdidas em {outcomes.fiscalYear} · {outcomes.lostCount} · {formatBRLCompact(outcomes.lostGrossCents, outcomeUnit)}
          </Link>
        </Button>
      </div>
      <div className="relative">
      <ScrollArea className="w-full" type="always">
        <div
          role="region"
          tabIndex={0}
          aria-label="Propostas por status, role horizontalmente"
          className="relative grid min-w-[920px] grid-cols-5 gap-3 rounded-xl pb-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {COLUMNS.map((status) => {
            const cards = sortCards(list.cards.filter((c) => c.status === status))
            const total = cards.reduce((acc, c) => acc + (c.grossCents ?? 0), 0)
            const headingId = `col-${status}`
            const label = `${PROPOSAL_STATUS_LABELS[status]}, ${cards.length} ${cards.length === 1 ? 'proposta' : 'propostas'}, ${formatBRLCompact(total, compactUnit([total]), { spoken: true })}`
            return (
              <section key={status} aria-labelledby={headingId} className="flex min-w-[176px] flex-col gap-3 rounded-xl border border-border bg-card/60 p-3">
                <h2 id={headingId} aria-label={label} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <span aria-hidden className={cn('size-2 rounded-full', DOT[status])} />
                    {PROPOSAL_STATUS_LABELS[status]}
                  </span>
                  <span className="text-caption text-muted-foreground">
                    {cards.length} · {formatBRLCompact(total)}
                  </span>
                </h2>
                {cards.length === 0 ? (
                  <p className="text-caption text-subtle-foreground">Nenhuma proposta</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {cards.map((c) => (
                      <li key={c.id}>
                        <ProposalCardLink card={c} showBu={showBu} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-r from-transparent to-background" />
      </div>
    </div>
  )
}
