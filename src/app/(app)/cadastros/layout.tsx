import { notFound } from 'next/navigation'
import { RegistryHeader } from '@/components/registry/registry-tabs'
import { requireActor } from '@/server/auth/get-actor'
import { can } from '@/server/authz/can'
import { contextBu, REGISTRY_TABS, yearFrom, yearOptions } from './_lib/registry'

/**
 * Cadastros e metas. Permissão checada aqui, antes da boundary de loading, para o 404 ser real
 * (aprendizado do epic-001). O ano vem de `?ano=` na página; o cabeçalho lê da URL.
 */
export default async function RegistryLayout({ children }: LayoutProps<'/cadastros'>) {
  const actor = await requireActor()
  if (!can(actor, 'registry.view')) notFound()
  const { bus, selected } = await contextBu(actor)
  const year = yearFrom(undefined)
  return (
    <div className="flex flex-col">
      <RegistryHeader
        tabs={REGISTRY_TABS}
        businessUnits={bus}
        defaultBuId={selected?.id ?? null}
        years={yearOptions(year)}
        defaultYear={year}
      />
      {children}
    </div>
  )
}
