import { redirect } from 'next/navigation'
import { REGISTRY_TABS } from './_lib/registry'

/** /cadastros → primeira aba entregue. */
export default function RegistryIndex() {
  const first = REGISTRY_TABS[0]
  if (!first) throw new Error('no registry tab')
  redirect(first.href)
}
