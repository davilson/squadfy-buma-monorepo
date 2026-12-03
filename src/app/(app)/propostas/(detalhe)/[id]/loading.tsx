import { Skeleton } from '@/components/ui/skeleton'

/** Skeleton do Resumo (T5): 3 cards + resumo financeiro lateral. O cabeçalho vem do layout. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="grid gap-6 xl:grid-cols-[2fr_1fr]">
      <span className="sr-only">Carregando</span>
      <div className="flex flex-col gap-6">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </div>
  )
}
