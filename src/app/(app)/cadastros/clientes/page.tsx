import { ClientsTable } from '@/components/registry/clients-table'
import { requireActor } from '@/server/auth/get-actor'
import { clientsService } from '@/server/services/clients'
import { archiveClient, createClient, updateClient } from './actions'

export const metadata = { title: 'Clientes · Cadastros · BU Manager' }

export default async function ClientsPage() {
  const actor = await requireActor()
  const { clients, canEdit } = await clientsService.list(actor)
  return (
    <ClientsTable
      clients={clients}
      canEdit={canEdit}
      actions={{ createClient, updateClient, archiveClient }}
    />
  )
}
