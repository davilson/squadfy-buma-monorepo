import { Skeleton } from '@/components/ui/skeleton'

/** Carregamento de tela com tabela: cabeçalho + linhas (feedback-states: Skeleton para dados). */
export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Carregando" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-10 w-80" />
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  )
}
