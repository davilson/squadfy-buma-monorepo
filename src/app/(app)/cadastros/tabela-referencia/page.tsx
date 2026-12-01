import { ReferencePriceGrid } from '@/components/registry/reference-price-grid'
import { requireActor } from '@/server/auth/get-actor'
import { providersService } from '@/server/services/providers'
import { referencePricesService } from '@/server/services/reference-prices'
import { yearFrom } from '../_lib/registry'
import { copyReferenceYear, loadReferenceHistory, saveReferenceTable } from './actions'

export const metadata = { title: 'Tabela de referência · Cadastros · BU Manager' }

export default async function ReferencePricesPage({
  searchParams,
}: PageProps<'/cadastros/tabela-referencia'>) {
  const actor = await requireActor()
  const year = yearFrom((await searchParams).ano)
  const [view, averageCosts] = await Promise.all([
    referencePricesService.view(actor, { fiscalYear: year }),
    // Só para quem vê salário (null = sem permissão: colunas nem existem — regra 11).
    providersService.averageCostsByPosition(actor, { fiscalYear: year }),
  ])
  return (
    <ReferencePriceGrid
      key={`${year}-${view.meta?.revision ?? 0}`}
      view={view}
      averageCosts={averageCosts}
      actions={{ saveReferenceTable, copyReferenceYear, loadReferenceHistory }}
    />
  )
}
