import { ComponentEditor } from '@/components/proposals/component-editor'
import { ScenarioBar } from '@/components/proposals/scenario-tabs'
import { addMonths, yearMonth } from '@/domain/pricing/period'
import { requireActor } from '@/server/auth/get-actor'
import { proposalScenariosService } from '@/server/services/proposal-scenarios'
import { loadProposalDetail } from '../_lib/load'
import { addScenario, archiveScenario, renameScenario, saveScenario, setPrimaryScenario, simulateScenario } from './actions'

export const metadata = { title: 'Precificação · Proposta · BU Manager' }

/** T6 · Precificação. Rascunho com `proposal.edit`: edição; congelada ou sem permissão: leitura. */
export default async function PricingPage({ params, searchParams }: PageProps<'/propostas/[id]/precificacao'>) {
  const { id } = await params
  const sp = await searchParams
  const detail = await loadProposalDetail(id)
  const wanted = typeof sp.cenario === 'string' ? sp.cenario : null
  const scenario = detail.scenarios.find((s) => s.id === wanted) ?? detail.scenarios.find((s) => s.id === detail.primaryScenarioId) ?? detail.scenarios[0]
  const editable = detail.status === 'draft' && detail.permissions.canEdit && !detail.currentVersion.frozenAt && !detail.archivedAt
  const options = editable ? await proposalScenariosService.editorOptions(await requireActor(), id) : null
  const start = yearMonth(detail.startYear, detail.startMonth)
  const period = Array.from({ length: detail.durationMonths }, (_, i) => addMonths(start, i))
  const versionRef = { proposalId: id, versionId: detail.currentVersion.id, expectedRev: detail.currentVersion.rev }
  if (!scenario) return null
  return (
    <div className="flex flex-col">
      <ScenarioBar
        scenarios={detail.scenarios.map((s) => ({ id: s.id, name: s.name, isPrimary: s.isPrimary }))}
        selectedId={scenario.id}
        editable={editable}
        versionRef={versionRef}
        actions={{ addScenario, renameScenario, setPrimaryScenario, archiveScenario }}
      />
      <ComponentEditor
        key={`${scenario.id}-${detail.currentVersion.rev}`}
        proposalId={id}
        versionId={detail.currentVersion.id}
        rev={detail.currentVersion.rev}
        scenario={scenario}
        editable={editable}
        canSeeCosts={detail.permissions.canSeeCosts}
        period={period.map((m) => ({ year: m.year, month: m.month }))}
        options={options}
        actions={{ saveScenario, simulateScenario }}
      />
    </div>
  )
}
