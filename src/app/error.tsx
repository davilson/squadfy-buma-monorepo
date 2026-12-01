'use client'

import { Button } from '@/components/ui/button'

// Nunca exibe error.message: pode conter detalhe interno. O digest liga ao log do servidor.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-section">Algo deu errado</h1>
      <p className="text-muted-foreground">
        Não foi possível carregar esta página. Tente de novo; se continuar, avise o time de produto.
      </p>
      {error.digest ? <p className="text-caption text-subtle-foreground">Código: {error.digest}</p> : null}
      <div>
        <Button variant="outline" onClick={reset}>
          Tentar novamente
        </Button>
      </div>
    </main>
  )
}
