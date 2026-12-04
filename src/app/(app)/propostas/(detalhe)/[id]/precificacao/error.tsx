'use client'

import { Button } from '@/components/ui/button'

/** Erro ao carregar o cenário (design.md › Estados por tela T6). */
export default function PricingError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="flex max-w-xl flex-col gap-3 rounded-xl border border-border bg-card p-6">
      <p className="text-section">Não foi possível carregar o cenário. Tente novamente.</p>
      {error.digest ? <p className="text-caption text-subtle-foreground">Código: {error.digest}</p> : null}
      <div>
        <Button variant="outline" onClick={reset}>
          Tentar novamente
        </Button>
      </div>
    </div>
  )
}
