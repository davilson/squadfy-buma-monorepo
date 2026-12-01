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
import { POSITION_LEVEL_LABELS } from '@/lib/labels'
import { ArchiveDialog, BlockedMenuItem } from './archive-dialog'
import { PositionDialog, type PositionActions } from './position-dialog'
import type { PositionRow } from './types'

/** T4 · Cargos (catálogo global). Default da tela: "Novo cargo". */
export function PositionsTable({
  positions,
  canEdit,
  actions,
}: {
  positions: PositionRow[]
  canEdit: boolean
  actions: PositionActions
}) {
  const [editing, setEditing] = useState<PositionRow | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [archiving, setArchiving] = useState<PositionRow | null>(null)
  const open = (p: PositionRow | null) => {
    setEditing(p)
    setFormOpen(true)
  }

  return (
    <section aria-labelledby="positions-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="positions-title" className="text-section">
          Cargos
        </h2>
        {canEdit && positions.length > 0 ? (
          <Button onClick={() => open(null)}>Novo cargo</Button>
        ) : null}
      </div>
      {!canEdit ? (
        <p className="text-caption text-muted-foreground">Seu perfil não edita cadastros.</p>
      ) : null}
      {!canEdit ? (
        <p className="text-caption text-muted-foreground">
          Somente a Diretoria geral e o Diretor da BU editam cargos.
        </p>
      ) : null}
      {positions.length === 0 ? (
        <EmptyState
          title="Nenhum cargo cadastrado"
          description="Cadastre cargos e níveis para usar na tabela de referência e nos prestadores."
          action={canEdit ? <Button onClick={() => open(null)}>Novo cargo</Button> : undefined}
        />
      ) : (
        <div className="rounded-xl border border-border bg-card px-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Cargo</TableHead>
                <TableHead scope="col">Nível</TableHead>
                <TableHead scope="col" className="text-right">
                  Prestadores ativos
                </TableHead>
                <TableHead scope="col">Status</TableHead>
                {canEdit ? (
                  <TableHead scope="col">
                    <span className="sr-only">Ações</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {positions.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-semibold">{p.name}</TableCell>
                  <TableCell>{POSITION_LEVEL_LABELS[p.level]}</TableCell>
                  <TableCell className="text-right tabular-nums">{p.activeProviders}</TableCell>
                  <TableCell>
                    {p.archived ? (
                      <StatusBadge tone="neutral">Arquivado</StatusBadge>
                    ) : (
                      <StatusBadge tone="ok">Ativo</StatusBadge>
                    )}
                  </TableCell>
                  {canEdit ? (
                    <TableCell className="w-12 text-right">
                      {p.archived ? null : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Ações de ${p.name} · ${POSITION_LEVEL_LABELS[p.level]}`}
                            >
                              <MoreHorizontalIcon aria-hidden />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => open(p)}>
                              Editar dados
                            </DropdownMenuItem>
                            {p.activeProviders > 0 ? (
                              <BlockedMenuItem
                                label="Arquivar cargo"
                                reason={`${p.activeProviders} ${p.activeProviders === 1 ? 'prestador ativo ou em contratação usa' : 'prestadores ativos ou em contratação usam'} este cargo. Altere o cargo deles primeiro.`}
                              />
                            ) : (
                              <DropdownMenuItem onSelect={() => setArchiving(p)}>
                                Arquivar cargo
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {canEdit ? (
        <>
          <PositionDialog
            open={formOpen}
            onOpenChange={setFormOpen}
            editing={editing}
            actions={actions}
          />
          <ArchiveDialog
            open={!!archiving}
            onOpenChange={(o) => (o ? null : setArchiving(null))}
            title={`Arquivar ${archiving ? `${archiving.name} · ${POSITION_LEVEL_LABELS[archiving.level]}` : 'cargo'}?`}
            description="Ele deixa de aparecer em novos cadastros. Prestadores e preços já registrados continuam."
            confirmLabel="Arquivar cargo"
            successMessage="Cargo arquivado."
            onConfirm={() =>
              actions.archivePosition({ id: archiving?.id ?? '', version: archiving?.version ?? 0 })
            }
          />
        </>
      ) : null}
    </section>
  )
}
