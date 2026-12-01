import { redirect } from 'next/navigation'
import { getActor } from '@/server/auth/get-actor'
import { loginErrorMessage } from '@/server/services/errors'
import { GoogleSignInButton } from './google-sign-in-button'

export const metadata = { title: 'Entrar · BU Manager' }

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  if (await getActor()) redirect('/')
  const params = await searchParams
  const code = typeof params.error === 'string' ? params.error : undefined
  const error = loginErrorMessage(code)

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-xl border border-border bg-card p-8">
        <div className="flex flex-col gap-2">
          <p className="text-overline text-muted-foreground">Squadfy</p>
          <h1 className="font-mono text-2xl font-bold tracking-wide uppercase">BU Manager</h1>
          <p className="text-muted-foreground">Entre com a sua conta Google da Squadfy. O acesso é liberado por convite da Diretoria geral.</p>
        </div>
        {error ? (
          <div role="alert" className="rounded-lg border border-status-crit-border bg-status-crit px-4 py-3 text-status-crit-foreground">
            {error}
          </div>
        ) : null}
        <GoogleSignInButton />
      </div>
    </main>
  )
}
