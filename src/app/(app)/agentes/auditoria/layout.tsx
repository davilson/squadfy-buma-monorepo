import { notFound } from 'next/navigation'
import { requireActor } from '@/server/auth/get-actor'
import { can } from '@/server/authz/can'

/** Checa permissão antes da boundary de loading: garante 404 de verdade (não só a UI de not-found). */
export default async function AuditLayout({ children }: LayoutProps<'/agentes/auditoria'>) {
  if (!can(await requireActor(), 'audit.view')) notFound()
  return children
}
