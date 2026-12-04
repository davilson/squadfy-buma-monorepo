import { Skeleton } from '@/components/ui/skeleton'

/** Skeleton com a forma de T8: cabeçalho, alíquota, tabela de 5 componentes e aviso. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">Carregando</span>
      <Skeleton className="h-10 w-72 self-end" />
      <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-12 w-48" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
        <Skeleton className="h-14 w-full" />
      </div>
    </div>
  )
}
