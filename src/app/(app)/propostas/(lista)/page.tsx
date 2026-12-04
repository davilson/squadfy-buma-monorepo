import type { Route } from 'next'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { EmptyState } from '@/components/feedback/empty-state'
import { KpiCard } from '@/components/feedback/kpi-card'
import { ProposalsFilters } from '@/components/proposals/proposals-filters'
import { ProposalsKanban } from '@/components/proposals/proposals-kanban'
import { ProposalsTable } from '@/components/proposals/proposals-table'
import { PageHeader } from '@/components/shell/page-header'
import { Button } from '@/components/ui/button'
import { compactUnit, formatBRLCompact, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { requireActor } from '@/server/auth/get-actor'
import { businessUnitsService } from '@/server/services/business-units'
import { proposalsService } from '@/server/services/proposals'
import { BU_COOKIE, resolveSelectedBu } from '../../bu-cookie'

export const metadata = { title: 'Propostas · BU Manager' }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? undefined
const STATUSES = ['draft', 'in_approval', 'approved', 'sent', 'negotiating', 'won', 'lost'] as const
const SCOPES = ['open', 'all', 'won', 'lost', 'archived'] as const
const MODELS = ['monthly_allocation', 'fixed_scope', 'hour_bank'] as const
const pick = <T extends string>(list: readonly T[], v: string | undefined): T | null => (v && (list as readonly string[]).includes(v) ? (v as T) : null)

/** T1/T2 · Propostas (kanban padrão e lista). Escopo de BU = seletor do shell. */
export default async function ProposalsPage({ searchParams }: PageProps<'/propostas'>) {
  const params = await searchParams
  const actor = await requireActor()
  const [bus, jar] = await Promise.all([businessUnitsService.listForActor(actor), cookies()])
  const selected = resolveSelectedBu(jar.get(BU_COOKIE)?.value, bus)
  const view = one(params.view) === 'lista' ? 'lista' : 'kanban'
  const status = pick(STATUSES, one(params.status))
  const scope = status === 'won' || status === 'lost' ? status : (pick(SCOPES, one(params.escopo)) ?? (view === 'lista' && status ? 'all' : 'open'))
  const year = Number(one(params.ano))
  const list = await proposalsService.list(actor, {
    outcomeYear: Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : null,
    buId: selected?.id ?? null,
    scope,
    status: status && status !== 'won' && status !== 'lost' ? status : null,
    clientId: one(params.cliente) ?? null,
    search: one(params.q) ?? '',
    billingModel: pick(MODELS, one(params.modelo)),
  })
  const filtered = ['q', 'cliente', 'modelo', 'status', 'escopo'].some((k) => one(params[k]))
  // Abas e links preservam os filtros (Interações T1/T2): só trocam o que muda.
  const current = new URLSearchParams(Object.entries(params).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : [])))
  const withView = (v: 'kanban' | 'lista') => {
    const next = new URLSearchParams(current)
    if (v === 'lista') next.set('view', 'lista')
    else next.delete('view')
    return `/propostas?${next.toString()}` as Route
  }
  const openCount = list.kpis
  const href = (next: Record<string, string>) => `/propostas?${new URLSearchParams(next).toString()}` as Route
  const today = formatDate(new Date().toISOString())
  const buName = selected?.name ?? 'Todas as BUs'
  const totalOpen = list.cards.length
  const unit = compactUnit([openCount.openGrossCents, openCount.weightedGrossCents])
  const showBu = !selected

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        context={`${buName} · ${filtered ? `${totalOpen} ${totalOpen === 1 ? 'proposta' : 'propostas'}` : `${totalOpen} ${totalOpen === 1 ? 'proposta aberta' : 'propostas abertas'}`} · atualizado em ${today}`}
        title="Propostas"
        actions={
          <>
            <nav aria-label="Visualização" className="border-b border-border">
              <ul className="flex gap-6">
                {(['kanban', 'lista'] as const).map((v) => (
                  <li key={v}>
                    <Link
                      href={withView(v)}
                      aria-current={view === v ? 'page' : undefined}
                      className={cn(
                        '-mb-px inline-flex border-b-2 border-transparent py-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        view === v && 'border-primary text-foreground',
                      )}
                    >
                      {v === 'kanban' ? 'Kanban' : 'Lista'}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            {list.canCreate ? (
              <Button asChild>
                <Link href="/propostas/nova">Nova proposta</Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Pipeline aberto" value={formatBRLCompact(openCount.openGrossCents, unit)} note="Soma do valor do contrato das propostas abertas" />
        <KpiCard label="Pipeline ponderado" value={formatBRLCompact(openCount.weightedGrossCents, unit)} note="Valor × probabilidade de ganho" />
        <KpiCard
          label={list.canApprove ? 'Aguardando sua aprovação' : 'Em aprovação'}
          value={`${openCount.approvalCount} ${openCount.approvalCount === 1 ? 'proposta' : 'propostas'}`}
          note={`${formatBRLCompact(openCount.approvalGrossCents)} em valor do contrato`}
          variant={list.canApprove && openCount.approvalCount > 0 ? 'accent-value' : 'default'}
        />
        <KpiCard
          label="Vencem em 7 dias"
          value={`${openCount.expiringCount} ${openCount.expiringCount === 1 ? 'proposta' : 'propostas'}`}
          note={openCount.expiredCount > 0 ? `${openCount.expiredCount} ${openCount.expiredCount === 1 ? 'vencida' : 'vencidas'}` : 'Nenhuma vencida'}
        />
      </div>

      <ProposalsFilters clients={list.clients} showStatus={view === 'lista'} />

      {list.cards.length === 0 && !filtered && list.outcomes.wonCount + list.outcomes.lostCount === 0 ? (
        <EmptyState
          title="Nenhuma proposta ainda."
          description="Crie uma proposta para montar custo, markup e imposto por componente."
          action={
            list.canCreate ? (
              <Button asChild variant="outline">
                <Link href="/propostas/nova">Nova proposta</Link>
              </Button>
            ) : undefined
          }
        />
      ) : list.cards.length === 0 && filtered ? (
        <EmptyState
          title="Nenhuma proposta com esses filtros."
          action={
            <Button asChild variant="link">
              <Link href={href(view === 'lista' ? { view: 'lista' } : {})}>Limpar filtros</Link>
            </Button>
          }
        />
      ) : view === 'kanban' ? (
        <ProposalsKanban list={list} showBu={showBu} listHref={(s) => href({ view: 'lista', status: s, ano: String(list.outcomes.fiscalYear) })} />
      ) : (
        <ProposalsTable cards={list.cards} showBu={showBu} />
      )}
    </div>
  )
}
