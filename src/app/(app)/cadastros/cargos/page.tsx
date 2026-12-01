import { PositionsTable } from '@/components/registry/positions-table'
import { requireActor } from '@/server/auth/get-actor'
import { positionsService } from '@/server/services/positions'
import { archivePosition, createPosition, updatePosition } from './actions'

export const metadata = { title: 'Cargos · Cadastros · BU Manager' }

export default async function PositionsPage() {
  const actor = await requireActor()
  const { positions, canEdit } = await positionsService.list(actor)
  return (
    <PositionsTable
      positions={positions}
      canEdit={canEdit}
      actions={{ createPosition, updatePosition, archivePosition }}
    />
  )
}
