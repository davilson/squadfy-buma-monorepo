import { cookies } from 'next/headers'
import { AppShell } from '@/components/shell/app-shell'
import { requireActor } from '@/server/auth/get-actor'
import { navForActor } from '@/server/authz/nav'
import { businessUnitsService } from '@/server/services/business-units'
import { selectBu } from './actions'
import { BU_COOKIE, resolveSelectedBu } from './bu-cookie'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const actor = await requireActor()
  const [bus, jar] = await Promise.all([businessUnitsService.listForActor(actor), cookies()])
  const selected = resolveSelectedBu(jar.get(BU_COOKIE)?.value, bus)

  return (
    <AppShell
      nav={navForActor(actor).map(({ href, label }) => ({ href, label }))}
      businessUnits={bus}
      selectedBuId={selected?.id ?? null}
      user={{ name: actor.name, email: actor.email }}
      selectBu={selectBu}
    >
      {children}
    </AppShell>
  )
}
