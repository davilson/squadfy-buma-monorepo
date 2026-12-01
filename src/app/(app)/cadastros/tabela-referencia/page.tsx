import { ReferencePriceGrid } from '@/components/registry/reference-price-grid'
import { requireActor } from '@/server/auth/get-actor'
import { referencePricesService } from '@/server/services/reference-prices'
import { yearFrom } from '../_lib/registry'
import { copyReferenceYear, loadReferenceHistory, saveReferenceTable } from './actions'

export const metadata = { title: 'Tabela de referência · Cadastros · BU Manager' }

export default async function ReferencePricesPage({
  searchParams,
}: PageProps<'/cadastros/tabela-referencia'>) {
  const actor = await requireActor()
  const year = yearFrom((await searchParams).ano)
  const view = await referencePricesService.view(actor, { fiscalYear: year })
  return (
    <ReferencePriceGrid
      key={`${year}-${view.meta?.revision ?? 0}`}
      view={view}
      // Custo médio e margem implícita entram na Fase 4 (dependem do custo dos prestadores).
      averageCosts={undefined}
      actions={{ saveReferenceTable, copyReferenceYear, loadReferenceHistory }}
    />
  )
}
