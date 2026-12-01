import { redirect } from 'next/navigation'
import { EmptyState } from '@/components/feedback/empty-state'
import { requireActor } from '@/server/auth/get-actor'
import { navForActor } from '@/server/authz/nav'

/** Início: primeiro módulo permitido ao perfil. Dashboard entra aqui no épico dele. */
export default async function HomePage() {
  const actor = await requireActor()
  const first = navForActor(actor)[0]
  if (first) redirect(first.href)
  return (
    <EmptyState
      title="Nenhum módulo disponível ainda"
      description="Seu perfil ainda não tem telas liberadas nesta versão. Os próximos módulos aparecem aqui assim que forem publicados."
    />
  )
}
