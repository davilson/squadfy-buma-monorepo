import { CostItemsTable } from '@/components/registry/cost-items-table'
import { requireActor } from '@/server/auth/get-actor'
import { costItemsService } from '@/server/services/cost-items'
import { yearFrom } from '../_lib/registry'
import {
  archiveCostItem,
  copyCostItemsYear,
  createCostItem,
  loadCostItemHistory,
  saveCostItemPrices,
  updateCostItem,
} from './actions'

export const metadata = { title: 'Itens de custo · Cadastros · BU Manager' }

export default async function CostItemsPage({ searchParams }: PageProps<'/cadastros/itens'>) {
  const actor = await requireActor()
  const year = yearFrom((await searchParams).ano)
  const view = await costItemsService.view(actor, { fiscalYear: year })
  return (
    <CostItemsTable
      key={`${year}-${view.items.map((i) => `${i.id}:${i.meta?.revision ?? 0}:${i.version}`).join(',')}`}
      view={view}
      actions={{
        createCostItem,
        updateCostItem,
        archiveCostItem,
        saveCostItemPrices,
        copyCostItemsYear,
        loadCostItemHistory,
      }}
    />
  )
}
