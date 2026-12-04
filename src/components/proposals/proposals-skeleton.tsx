import { Skeleton } from '@/components/ui/skeleton'

/** Skeleton de T1/T2: 4 KPIs + 5 colunas com 2 cards (kanban) ou 8 linhas (lista). */
export function ProposalsSkeleton({ view = 'kanban' }: { view?: 'kanban' | 'lista' }) {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">Carregando</span>
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[124px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-10 w-full" />
      {view === 'kanban' ? (
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 5 }, (_, c) => (
            <div key={c} className="flex flex-col gap-3 rounded-xl border border-border p-3">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-36" />
              <Skeleton className="h-36" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      )}
    </div>
  )
}
