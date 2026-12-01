'use client'

import { Button } from '@/components/ui/button'

/** Erro de carregamento dentro do shell: a sidebar continua; nunca mostra error.message. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="flex max-w-xl flex-col gap-3 rounded-xl border border-border bg-card p-6">
      <p className="text-section">Não foi possível carregar esta tela</p>
      <p className="text-muted-foreground">Tente novamente. Se continuar, avise o time de produto.</p>
      {error.digest ? <p className="text-caption text-subtle-foreground">Código: {error.digest}</p> : null}
      <div>
        <Button variant="outline" onClick={reset}>
          Tentar novamente
        </Button>
      </div>
    </div>
  )
}
