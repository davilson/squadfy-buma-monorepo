'use client'

import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table'
import { MoreHorizontalIcon } from 'lucide-react'
import { useMemo, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/feedback/empty-state'
import { StatusBadge } from '@/components/feedback/status-badge'
import { PageHeader } from '@/components/shell/page-header'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { ROLE_LABELS, STATUS_LABELS, STATUS_TONE } from '@/lib/labels'
import { DeactivateUserDialog } from './deactivate-user-dialog'
import { EditAccessDialog } from './edit-access-dialog'
import { InviteUserDialog } from './invite-user-dialog'
import type { BuOption, UserActions, UserRow } from './types'

const features = tableFeatures({})
const col = createColumnHelper<typeof features, UserRow>()

type Dialog = { kind: 'edit' | 'deactivate'; user: UserRow } | null

export function UsersTable({ users, businessUnits, actions }: { users: UserRow[]; businessUnits: BuOption[]; actions: UserActions }) {
  const [dialog, setDialog] = useState<Dialog>(null)
  const [, startTransition] = useTransition()
  const [reactivatingId, setReactivatingId] = useState<string | null>(null)

  const reactivate = (user: UserRow) =>
    startTransition(async () => {
      setReactivatingId(user.id)
      const result = await actions.reactivateUser({ id: user.id, version: user.version })
      setReactivatingId(null)
      if (result.ok) toast.success(`Acesso de ${user.name ?? user.email} reativado.`)
      else toast.error(result.message, { duration: Infinity })
    })

  const columns = useMemo(
    () =>
      col.columns([
      col.display({
        id: 'person',
        header: 'Pessoa',
        cell: ({ row: { original: u } }) => (
          <div className="flex flex-col">
            <span className="font-semibold">
              {u.name ?? 'Ainda não entrou'}
              {u.isSelf ? <span className="ml-2 text-caption font-normal text-muted-foreground">(você)</span> : null}
            </span>
            <span className="text-caption text-muted-foreground">{u.email}</span>
          </div>
        ),
      }),
      col.accessor('role', { header: 'Perfil', cell: (c) => ROLE_LABELS[c.getValue()] }),
      col.accessor('buNames', {
        header: 'BUs',
        cell: ({ row: { original: u } }) =>
          u.role === 'general_director' ? <span className="text-muted-foreground">Todas</span> : u.buNames.join(', '),
      }),
      col.accessor('status', {
        header: 'Status',
        cell: ({ row: { original: u } }) => (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge tone={STATUS_TONE[u.status]}>{STATUS_LABELS[u.status]}</StatusBadge>
            <span className="text-caption text-subtle-foreground">
              {u.status === 'deactivated' && u.archivedAt
                ? `desde ${formatDate(u.archivedAt)}`
                : u.activatedAt
                  ? `desde ${formatDate(u.activatedAt)}`
                  : `convidado em ${formatDate(u.invitedAt)}`}
            </span>
          </div>
        ),
      }),
      col.display({
        id: 'actions',
        header: () => <span className="sr-only">Ações</span>,
        cell: ({ row: { original: u } }) => (
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={`Ações para ${u.name ?? u.email}`}>
                    <MoreHorizontalIcon className="size-5" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>Ações</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
              {u.status !== 'deactivated' ? (
                <DropdownMenuItem onSelect={() => setDialog({ kind: 'edit', user: u })}>Editar acesso</DropdownMenuItem>
              ) : null}
              {u.status === 'deactivated' ? (
                <DropdownMenuItem disabled={reactivatingId === u.id} onSelect={() => reactivate(u)}>
                  {reactivatingId === u.id ? 'Reativando…' : 'Reativar acesso'}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  variant="destructive"
                  disabled={u.isSelf}
                  onSelect={() => setDialog({ kind: 'deactivate', user: u })}
                >
                  {u.isSelf ? 'Desativar acesso (não é possível para você mesmo)' : 'Desativar acesso'}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      }),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reactivatingId],
  )

  const table = useTable({ features, columns, data: users, getRowId: (u) => u.id })
  const active = users.filter((u) => u.status === 'active').length

  return (
    <>
      <PageHeader
        context={`${active} ${active === 1 ? 'pessoa ativa' : 'pessoas ativas'} · ${users.length} no total`}
        title="Usuários e acessos"
        actions={<InviteUserDialog businessUnits={businessUnits} inviteUser={actions.inviteUser} />}
      />
      {users.length === 0 ? (
        <EmptyState title="Ninguém com acesso ainda" description="Convide a primeira pessoa para começar." />
      ) : (
        <div className="rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  {hg.headers.map((h) => (
                    <TableHead key={h.id} scope="col" className="h-12 px-4 text-label text-muted-foreground">
                      {h.isPlaceholder ? null : <table.FlexRender header={h} />}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-testid={`user-row-${row.original.email}`}>
                  {row.getAllCells().map((cell) => (
                    <TableCell key={cell.id} className="h-14 px-4">
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {dialog?.kind === 'edit' ? (
        <EditAccessDialog
          user={dialog.user}
          businessUnits={businessUnits}
          updateUserAccess={actions.updateUserAccess}
          onOpenChange={(o) => (o ? null : setDialog(null))}
        />
      ) : null}
      {dialog?.kind === 'deactivate' ? (
        <DeactivateUserDialog
          user={dialog.user}
          deactivateUser={actions.deactivateUser}
          onOpenChange={(o) => (o ? null : setDialog(null))}
        />
      ) : null}
    </>
  )
}
