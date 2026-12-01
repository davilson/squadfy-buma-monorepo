'use client'

import { MoreHorizontalIcon } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/feedback/empty-state'
import { StatusBadge } from '@/components/feedback/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { ArchiveDialog, BlockedMenuItem, blockedReasonText } from './archive-dialog'
import { BusinessUnitDialog, type BusinessUnitActions } from './business-unit-dialog'
import type { ActionResponse, BusinessUnitRow, Option } from './types'
import { useRegistryEditing } from './registry-editing'

export interface BusinessUnitTableActions extends BusinessUnitActions {
  archiveBusinessUnit: (input: { id: string; version: number }) => Promise<ActionResponse>
}

/** Card "BUs" (T7). "Nova BU" é outline: o default da tela é "Editar metas" (B1). */
export function BusinessUnitsTable({
  units,
  directors,
  canManage,
  actions,
}: {
  units: BusinessUnitRow[]
  directors: Option[]
  canManage: boolean
  actions: BusinessUnitTableActions
}) {
  const [editing, setEditing] = useState<BusinessUnitRow | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [archiving, setArchiving] = useState<BusinessUnitRow | null>(null)
  // Com as metas em edição, as ações de cabeçalho somem e "Salvar" é a única ação (design.md).
  const gridEditing = useRegistryEditing()

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-section">BUs</h2>
        </CardTitle>
        {canManage && !gridEditing ? (
          <CardAction>
            <Button
              variant="outline"
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
              }}
            >
              Nova BU
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {units.length === 0 ? (
          <EmptyState
            title="Nenhuma BU cadastrada"
            description="Cadastre a BU para registrar metas e prestadores."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">BU</TableHead>
                <TableHead scope="col">Diretor responsável</TableHead>
                <TableHead scope="col" className="text-right">
                  Prestadores ativos
                </TableHead>
                <TableHead scope="col">Status</TableHead>
                {canManage ? (
                  <TableHead scope="col">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {units.map((u) => {
                const blocked = u.activeProviders > 0
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-semibold">{u.name}</TableCell>
                    <TableCell>
                      {u.directorName ?? <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{u.activeProviders}</TableCell>
                    <TableCell>
                      {u.archived ? (
                        <StatusBadge tone="neutral">Arquivado</StatusBadge>
                      ) : (
                        <StatusBadge tone="ok">Ativo</StatusBadge>
                      )}
                    </TableCell>
                    {canManage ? (
                      <TableCell className="w-12 text-right">
                        {u.archived ? null : (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" aria-label={`Ações de ${u.name}`}>
                                <MoreHorizontalIcon aria-hidden />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onSelect={() => {
                                  setEditing(u)
                                  setFormOpen(true)
                                }}
                              >
                                Editar dados
                              </DropdownMenuItem>
                              {blocked ? (
                                <BlockedMenuItem
                                  label="Arquivar BU"
                                  reason={blockedReasonText(
                                    u.activeProviders,
                                    'Transfira ou desligue os prestadores primeiro.',
                                  )}
                                />
                              ) : (
                                <DropdownMenuItem onSelect={() => setArchiving(u)}>
                                  Arquivar BU
                                </DropdownMenuItem>
                              )}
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
        )}
      </CardContent>
      {canManage ? (
        <>
          <BusinessUnitDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            editing={editing}
            directors={directors}
            actions={actions}
          />
          <ArchiveDialog
            open={!!archiving}
            onOpenChange={(o) => (o ? null : setArchiving(null))}
            title={`Arquivar ${archiving?.name ?? 'BU'}?`}
            description="Ela deixa de aparecer no seletor de BU. Metas e histórico continuam consultáveis."
            confirmLabel="Arquivar BU"
            successMessage="BU arquivada."
            onConfirm={() =>
              actions.archiveBusinessUnit({
                id: archiving?.id ?? '',
                version: archiving?.version ?? 0,
              })
            }
          />
        </>
      ) : null}
    </Card>
  )
}
