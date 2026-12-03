import { ApprovalDecisionPanel } from '@/components/proposals/approve-dialog'
import { GeneralDataCard } from '@/components/proposals/general-data-card'
import { FinancialSummaryPanel } from '@/components/proposals/margin-readings'
import { ResumoAlerts } from '@/components/proposals/pricing-alerts'
import { RenewalCard } from '@/components/proposals/renewal-fields'
import { VersionsAndDecisions } from '@/components/proposals/version-history'
import { requireActor } from '@/server/auth/get-actor'
import { proposalsService } from '@/server/services/proposals'
import { loadRenewalCandidates } from '../../actions'
import { loadProposalDetail } from './_lib/load'
import { approveProposal, rejectProposal, saveDecreaseReason, updateProposalHeader } from './actions'

export const metadata = { title: 'Proposta · BU Manager' }

/** T5 · Resumo (2:1): decisão, dados gerais, renovação, versões; resumo financeiro à direita. */
export default async function ProposalSummaryPage({ params }: PageProps<'/propostas/[id]'>) {
  const { id } = await params
  const detail = await loadProposalDetail(id)
  const actor = await requireActor()
  const clients = detail.permissions.canEditHeader ? (await proposalsService.formOptions(actor)).clients : []
  const deciding = detail.status === 'in_approval' && detail.permissions.canApprove && !detail.archivedAt
  return (
    <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
      <div className="flex min-w-0 flex-col gap-6">
        <ResumoAlerts detail={detail} />
        {deciding ? <ApprovalDecisionPanel detail={detail} approve={approveProposal} reject={rejectProposal} /> : null}
        <GeneralDataCard detail={detail} clients={clients.length > 0 ? clients : [{ id: detail.clientId, name: detail.clientName }]} actions={{ updateProposalHeader, loadRenewalCandidates }} />
        <RenewalCard detail={detail} saveReason={saveDecreaseReason} />
        <VersionsAndDecisions detail={detail} />
      </div>
      <div className="min-w-0">
        <FinancialSummaryPanel detail={detail} />
      </div>
    </div>
  )
}
