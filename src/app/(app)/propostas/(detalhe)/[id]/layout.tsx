import { ProposalHeader } from '@/components/proposals/proposal-header'
import { loadProposalDetail } from './_lib/load'
import {
  archiveProposal,
  markProposalLost,
  markProposalNegotiating,
  markProposalSent,
  markProposalWon,
  reviseProposal,
  submitProposal,
} from './actions'

/** Cabeçalho comum (T4) das abas Resumo · Precificação · Cenários. 404 antes do streaming. */
export default async function ProposalLayout({ children, params }: LayoutProps<'/propostas/[id]'>) {
  const { id } = await params
  const detail = await loadProposalDetail(id)
  return (
    <div className="flex flex-col">
      <ProposalHeader
        detail={detail}
        actions={{ submitProposal, reviseProposal, markProposalSent, markProposalNegotiating, markProposalWon, markProposalLost, archiveProposal }}
      />
      {children}
    </div>
  )
}
