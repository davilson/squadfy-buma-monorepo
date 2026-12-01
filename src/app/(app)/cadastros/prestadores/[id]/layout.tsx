import { notFound } from 'next/navigation'
import { requireActor } from '@/server/auth/get-actor'
import { providersService } from '@/server/services/providers'

/** Prestador de outra BU ou inexistente → 404 real, antes do streaming (não revela que existe). */
export default async function ProviderLayout({
  children,
  params,
}: LayoutProps<'/cadastros/prestadores/[id]'>) {
  const { id } = await params
  if (!(await providersService.isVisible(await requireActor(), id))) notFound()
  return children
}
