'use client'

import { MoreHorizontalIcon } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/feedback/empty-state'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ArchiveDialog } from './archive-dialog'
import { ClientDialog, type ClientActions } from './client-dialog'
import type { ClientRow } from './types'

/** T6 · Clientes (catálogo global). Default da tela: "Novo cliente". */
export function ClientsTable({
  clients,
  canEdit,
  actions,
}: {
  clients: ClientRow[]
  canEdit: boolean
  actions: ClientActions
}) {
  const [editing, setEditing] = useState<ClientRow | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [archiving, setArchiving] = useState<ClientRow | null>(null)
  const open = (c: ClientRow | null) => {
    setEditing(c)
    setFormOpen(true)
  }

  return (
    <section aria-labelledby="clients-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="clients-title" className="text-section">
          Clientes
        </h2>
        {canEdit && clients.length > 0 ? (
          <Button onClick={() => open(null)}>Novo cliente</Button>
        ) : null}
      </div>
      {!canEdit ? (
        <p className="text-caption text-muted-foreground">
          Somente a Diretoria geral e o Diretor da BU editam clientes.
        </p>
      ) : null}
      {clients.length === 0 ? (
        <EmptyState
          title="Nenhum cliente cadastrado"
          description={canEdit ? 'Cadastre o cliente da BU para usar nas propostas.' : undefined}
          action={canEdit ? <Button onClick={() => open(null)}>Novo cliente</Button> : undefined}
        />
      ) : (
        <div className="relative overflow-x-auto rounded-xl border border-border bg-card px-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Cliente</TableHead>
                <TableHead scope="col">CNPJ</TableHead>
                <TableHead scope="col">Contatos</TableHead>
                <TableHead scope="col">Status</TableHead>
                {canEdit ? (
                  <TableHead scope="col">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((c) => {
                const [first, ...rest] = c.contacts
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="flex flex-col whitespace-normal">
                        <span className="font-semibold">{c.name}</span>
                        <span className="text-caption text-muted-foreground">{c.legalName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">{c.cnpj}</TableCell>
                    <TableCell>
                      {first ? (
                        `${first.name}${rest.length > 0 ? ` +${rest.length}` : ''}`
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {c.archived ? (
                        <StatusBadge tone="neutral">Arquivado</StatusBadge>
                      ) : (
                        <StatusBadge tone="ok">Ativo</StatusBadge>
                      )}
                    </TableCell>
                    {canEdit ? (
                      <TableCell className="w-12 text-right">
                        {c.archived ? null : (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" aria-label={`Ações de ${c.name}`}>
                                <MoreHorizontalIcon aria-hidden />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => open(c)}>
                                Editar dados
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => setArchiving(c)}>
                                Arquivar cliente
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    ) : null}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {canEdit ? (
        <>
          <ClientDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            editing={editing}
            actions={actions}
          />
          <ArchiveDialog
            open={!!archiving}
            onOpenChange={(o) => (o ? null : setArchiving(null))}
            title={`Arquivar ${archiving?.name ?? 'cliente'}?`}
            description="Ele deixa de aparecer em novas propostas. O histórico continua."
            confirmLabel="Arquivar cliente"
            successMessage="Cliente arquivado."
            onConfirm={() =>
              actions.archiveClient({ id: archiving?.id ?? '', version: archiving?.version ?? 0 })
            }
          />
        </>
      ) : null}
    </section>
  )
}
