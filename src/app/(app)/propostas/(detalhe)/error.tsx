'use client'

import { Button } from '@/components/ui/button'

/**
 * Erro bloqueante do detalhe (design.md › Estados por tela T4/T5). Fica acima do `[id]/layout`
 * (que carrega o detalhe): o error boundary de um segmento não cobre o próprio layout.
 */
export default function ProposalDetailError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="flex max-w-xl flex-col gap-3 rounded-xl border border-border bg-card p-6">
      <p className="text-section">Não foi possível carregar a proposta. Tente novamente.</p>
      {error.digest ? <p className="text-caption text-subtle-foreground">Código: {error.digest}</p> : null}
      <div>
        <Button variant="outline" onClick={reset}>
          Tentar novamente
        </Button>
      </div>
    </div>
  )
}
