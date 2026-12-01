import { ProviderPlanForm } from '@/components/registry/provider-plan-form'
import { requireActor } from '@/server/auth/get-actor'
import { providersService } from '@/server/services/providers'
import { yearFrom } from '../../_lib/registry'
import {
  copyProviderYear,
  loadProviderHistory,
  saveProviderPlan,
  updateProvider,
  createProvider,
} from '../actions'

export const metadata = { title: 'Prestador · Cadastros · BU Manager' }

export default async function ProviderPage({
  params,
  searchParams,
}: PageProps<'/cadastros/prestadores/[id]'>) {
  const actor = await requireActor()
  const [{ id }, query] = await Promise.all([params, searchParams])
  const year = yearFrom(query.ano)
  const detail = await providersService.get(actor, { id, fiscalYear: year })
  const options = detail.canEdit ? await providersService.formOptions(actor) : null
  return (
    <ProviderPlanForm
      key={`${id}-${year}-${detail.plan?.meta.revision ?? 0}-${detail.provider.version}`}
      detail={detail}
      options={options}
      actions={{
        createProvider,
        updateProvider,
        saveProviderPlan,
        copyProviderYear,
        loadProviderHistory,
      }}
    />
  )
}
