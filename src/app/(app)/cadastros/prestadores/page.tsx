import { ProvidersTable } from '@/components/registry/providers-table'
import { requireActor } from '@/server/auth/get-actor'
import { can } from '@/server/authz/can'
import { providersService } from '@/server/services/providers'
import { contextBu, yearFrom } from '../_lib/registry'
import { createProvider, updateProvider } from './actions'

export const metadata = { title: 'Prestadores · Cadastros · BU Manager' }

const STATUS = ['current', 'all', 'offboarded'] as const

export default async function ProvidersPage({ searchParams }: PageProps<'/cadastros/prestadores'>) {
  const actor = await requireActor()
  const params = await searchParams
  const year = yearFrom(params.ano)
  const status = STATUS.find((s) => s === params.status) ?? 'current'
  const [list, { selected }, options] = await Promise.all([
    providersService.list(actor, { fiscalYear: year, status }),
    contextBu(actor),
    can(actor, 'registry.edit') ? providersService.formOptions(actor) : Promise.resolve(null),
  ])
  return (
    <ProvidersTable
      list={list}
      year={year}
      status={status}
      buName={list.showBu ? null : (selected?.name ?? null)}
      defaultBuId={selected?.id ?? null}
      options={options}
      actions={{ createProvider, updateProvider }}
    />
  )
}
