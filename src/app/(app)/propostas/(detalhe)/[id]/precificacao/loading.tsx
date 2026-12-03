import { Skeleton } from '@/components/ui/skeleton'

/** Skeleton de T6: tabela (5 linhas) + 4 sub-cards + cascata. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">Carregando</span>
      <Skeleton className="h-10 w-72" />
      <div className="flex flex-col gap-3 rounded-xl border border-border p-6">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  )
}
