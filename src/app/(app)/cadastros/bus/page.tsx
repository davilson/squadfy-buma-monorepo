import { Suspense } from 'react'
import { EmptyState } from '@/components/feedback/empty-state'
import { BusinessUnitsTable } from '@/components/registry/business-units-table'
import { GoalPlanForm } from '@/components/registry/goal-plan-form'
import { GridSkeleton, RegistrySkeleton } from '@/components/registry/registry-skeleton'
import { requireActor } from '@/server/auth/get-actor'
import { businessUnitsService } from '@/server/services/business-units'
import { goalsService } from '@/server/services/goals'
import { contextBu, yearFrom } from '../_lib/registry'
import {
  archiveBusinessUnit,
  copyGoalYear,
  createBusinessUnit,
  loadGoalHistory,
  saveGoalPlan,
  updateBusinessUnit,
} from './actions'

export const metadata = { title: 'BUs e metas · Cadastros · BU Manager' }

async function UnitsBlock() {
  const actor = await requireActor()
  const canManage = businessUnitsService.canManage(actor)
  const [units, directors] = await Promise.all([
    businessUnitsService.listForRegistry(actor),
    canManage ? businessUnitsService.listDirectorOptions(actor) : Promise.resolve([]),
  ])
  return (
    <BusinessUnitsTable
      units={units}
      directors={directors}
      canManage={canManage}
      actions={{ createBusinessUnit, updateBusinessUnit, archiveBusinessUnit }}
    />
  )
}

async function GoalsBlock({ year, bu }: { year: number; bu?: string | string[] }) {
  const actor = await requireActor()
  const { bus, selected } = await contextBu(actor, bu)
  if (!selected) {
    return (
      <EmptyState title="Nenhuma BU disponível" description="Cadastre uma BU para definir metas." />
    )
  }
  const view = await goalsService.get(actor, { buId: selected.id, fiscalYear: year })
  return (
    <GoalPlanForm
      key={`${selected.id}-${year}-${view.plan?.meta.revision ?? 0}`}
      buId={selected.id}
      buName={selected.name}
      businessUnits={bus}
      year={year}
      years={view.years}
      plan={view.plan}
      defaults={view.defaults}
      canEdit={view.canEdit}
      actions={{ saveGoalPlan, copyGoalYear, loadGoalHistory }}
    />
  )
}

export default async function BusinessUnitsPage({ searchParams }: PageProps<'/cadastros/bus'>) {
  const params = await searchParams
  const year = yearFrom(params.ano)
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<RegistrySkeleton />}>
        <UnitsBlock />
      </Suspense>
      <Suspense fallback={<GridSkeleton rows={1} />}>
        <GoalsBlock year={year} bu={params.bu} />
      </Suspense>
    </div>
  )
}
