import { ScenarioComparison } from '@/components/proposals/scenario-comparison'
import { loadProposalDetail } from '../_lib/load'
import { addScenario, archiveScenario, renameScenario, setPrimaryScenario } from '../precificacao/actions'

export const metadata = { title: 'Cenários · Proposta · BU Manager' }

/** T7 · Cenários: comparação lado a lado dos cenários ativos da versão atual. */
export default async function ScenariosPage({ params }: PageProps<'/propostas/[id]/cenarios'>) {
  const { id } = await params
  const detail = await loadProposalDetail(id)
  const editable = detail.status === 'draft' && detail.permissions.canEdit && !detail.currentVersion.frozenAt && !detail.archivedAt
  const defaultsYear = detail.startYear
  return (
    <ScenarioComparison
      scenarios={detail.scenarios}
      primaryId={detail.primaryScenarioId}
      marginTargetBp={detail.marginTargetBp}
      durationMonths={detail.durationMonths}
      editable={editable}
      versionRef={{ proposalId: id, versionId: detail.currentVersion.id, expectedRev: detail.currentVersion.rev }}
      actions={{ addScenario, renameScenario, setPrimaryScenario, archiveScenario }}
      startYear={detail.startYear}
      caption={`Mesmo cliente, prazo de ${detail.durationMonths} ${detail.durationMonths === 1 ? 'mês' : 'meses'} e padrões de ${defaultsYear} · versão ${detail.currentVersion.number}`}
    />
  )
}
