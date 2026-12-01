import { Skeleton } from '@/components/ui/skeleton'

/**
 * Loading do conteúdo de uma aba de Cadastros: cabeçalho e abas vêm do layout (Suspense por bloco —
 * feedback-states). Fica em cada aba, não na raiz: um loading.tsx em /cadastros faria o redirect
 * do índice acontecer no cliente, depois do streaming.
 */
export function RegistrySkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6"
    >
      <span className="sr-only">Carregando</span>
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  )
}

/** Skeleton de grade mensal: cabeçalho + 6 linhas com a mesma divisão de colunas (MonthlyGrid A4). */
export function GridSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-6"
    >
      <span className="sr-only">Carregando</span>
      <Skeleton className="h-6 w-40" />
      {Array.from({ length: rows + 1 }, (_, r) => (
        <div key={r} className="flex gap-2">
          <Skeleton className="h-10 w-[200px] shrink-0" />
          {Array.from({ length: 6 }, (_, m) => (
            <Skeleton key={m} className="h-10 w-[120px] shrink-0" />
          ))}
        </div>
      ))}
    </div>
  )
}
