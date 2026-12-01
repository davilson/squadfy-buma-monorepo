'use client'

import { Button } from '@/components/ui/button'

/** Erro bloqueante da seção Cadastros (design.md: card no lugar do conteúdo + "Tentar novamente"). */
export default function RegistryError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div
      role="alert"
      className="flex max-w-xl flex-col gap-3 rounded-xl border border-border bg-card p-6"
    >
      <p className="text-section">
        Não foi possível carregar os cadastros. Tente novamente em instantes.
      </p>
      {error.digest ? (
        <p className="text-caption text-subtle-foreground">Código: {error.digest}</p>
      ) : null}
      <div>
        <Button variant="outline" onClick={reset}>
          Tentar novamente
        </Button>
      </div>
    </div>
  )
}
