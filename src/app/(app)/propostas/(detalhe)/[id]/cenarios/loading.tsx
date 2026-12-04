import { Skeleton } from '@/components/ui/skeleton'

/** Skeleton de T7: 3 cards. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="grid gap-4 lg:grid-cols-3">
      <span className="sr-only">Carregando</span>
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-[520px] rounded-xl" />
      ))}
    </div>
  )
}
