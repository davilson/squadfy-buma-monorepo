import { PricingDefaultsForm } from '@/components/registry/pricing-defaults-form'
import { requireActor } from '@/server/auth/get-actor'
import { pricingDefaultsService } from '@/server/services/pricing-defaults'
import { yearFrom } from '../_lib/registry'
import { copyPricingDefaultsYear, loadPricingDefaultsHistory, savePricingDefaults } from './actions'

export const metadata = { title: 'Precificação · Cadastros · BU Manager' }

/** T8 · Padrões de precificação por ano fiscal (D5/D6). Permissão `registry.view` checada no layout. */
export default async function PricingDefaultsPage({ searchParams }: PageProps<'/cadastros/precificacao'>) {
  const params = await searchParams
  const year = yearFrom(params.ano)
  const actor = await requireActor()
  const view = await pricingDefaultsService.get(actor, { fiscalYear: year })
  return (
    <PricingDefaultsForm
      key={`${year}-${view.plan?.meta.revision ?? 0}`}
      year={year}
      view={view}
      actions={{ savePricingDefaults, copyPricingDefaultsYear, loadPricingDefaultsHistory }}
    />
  )
}
