import { notFound } from 'next/navigation'
import { requireActor } from '@/server/auth/get-actor'
import { can } from '@/server/authz/can'

/** Sem `proposal.edit` → 404 real, antes do streaming (exceção 1.4.0; aprendizado do epic-001). */
export default async function NewProposalLayout({ children }: LayoutProps<'/propostas/nova'>) {
  const actor = await requireActor()
  if (!can(actor, 'proposal.edit')) notFound()
  return children
}
