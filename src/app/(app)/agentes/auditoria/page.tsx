import type { Route } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AuditFilters } from '@/components/audit/audit-filters'
import { AuditTable } from '@/components/audit/audit-table'
import { EmptyState } from '@/components/feedback/empty-state'
import { PageHeader } from '@/components/shell/page-header'
import { Button } from '@/components/ui/button'
import { requireActor } from '@/server/auth/get-actor'
import { can } from '@/server/authz/can'
import { auditService, parseAuditSearchParams } from '@/server/services/audit'
import { businessUnitsService } from '@/server/services/business-units'

export const metadata = { title: 'Agentes e auditoria · BU Manager' }

export default async function AuditPage({ searchParams }: PageProps<'/agentes/auditoria'>) {
  const actor = await requireActor()
  if (!can(actor, 'audit.view')) notFound()

  // Campo inválido na URL é descartado sozinho; a tela nunca quebra por URL adulterada.
  const filters = parseAuditSearchParams(await searchParams)
  const [{ items, nextCursor }, bus] = await Promise.all([auditService.list(actor, filters), businessUnitsService.listForActor(actor)])
  const buNames = new Map(bus.map((b) => [b.id, b.name]))

  const scope = actor.role === 'general_director' ? 'Todas as BUs' : 'Suas BUs e as suas ações'
  const hasFilters = filters.origin !== 'all' || filters.from || filters.to
  const nextParams = new URLSearchParams()
  if (filters.origin !== 'all') nextParams.set('origin', filters.origin)
  if (filters.from) nextParams.set('from', filters.from)
  if (filters.to) nextParams.set('to', filters.to)
  if (nextCursor) nextParams.set('cursor', nextCursor)
  const firstPageParams = new URLSearchParams(nextParams)
  firstPageParams.delete('cursor')

  return (
    <>
      <PageHeader context={`${scope} · eventos mais recentes primeiro`} title="Agentes e auditoria" />
      <AuditFilters value={{ origin: filters.origin, from: filters.from, to: filters.to }} />
      {items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            title="Nenhum evento com esses filtros"
            description="Mude a origem ou o período para ver mais eventos."
            action={
              <Button variant="outline" asChild>
                <Link href="/agentes/auditoria">Limpar filtros</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState title="Nenhum evento registrado ainda" description="Cada mudança feita na tela ou por um agente aparece aqui, com antes e depois." />
        )
      ) : (
        <>
          <AuditTable rows={items} buNames={buNames} />
          <div className="mt-4 flex gap-2">
            {filters.cursor ? (
              <Button variant="outline" asChild>
                <Link href={`/agentes/auditoria?${firstPageParams.toString()}` as Route}>Voltar ao início</Link>
              </Button>
            ) : null}
            {nextCursor ? (
              <Button variant="outline" asChild>
                <Link href={`/agentes/auditoria?${nextParams.toString()}` as Route}>Próxima página</Link>
              </Button>
            ) : null}
          </div>
        </>
      )}
    </>
  )
}
