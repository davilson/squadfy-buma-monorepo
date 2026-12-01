import { notFound } from 'next/navigation'
import { UsersTable } from '@/components/users/users-table'
import { requireActor } from '@/server/auth/get-actor'
import { can } from '@/server/authz/can'
import { businessUnitsService } from '@/server/services/business-units'
import { usersService } from '@/server/services/users'
import { deactivateUser, inviteUser, reactivateUser, updateUserAccess } from './actions'

export const metadata = { title: 'Usuários e acessos · BU Manager' }

export default async function UsersPage() {
  const actor = await requireActor()
  // Sem permissão: 404 (não revela que a tela existe — API_SPECIFICATION).
  if (!can(actor, 'users.manage')) notFound()
  const [users, businessUnits] = await Promise.all([usersService.list(actor), businessUnitsService.listAssignable(actor)])

  return (
    <UsersTable
      users={users}
      businessUnits={businessUnits}
      actions={{ inviteUser, updateUserAccess, deactivateUser, reactivateUser }}
    />
  )
}
