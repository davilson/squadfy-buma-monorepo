import { notFound } from 'next/navigation'
import { requireActor } from '@/server/auth/get-actor'
import { can } from '@/server/authz/can'

/** Propostas: permissão checada antes do streaming para o 404 ser real (aprendizado do epic-001). */
export default async function ProposalsLayout({ children }: LayoutProps<'/propostas'>) {
  const actor = await requireActor()
  if (!can(actor, 'proposal.view')) notFound()
  return children
}
