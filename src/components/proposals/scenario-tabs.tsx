'use client'

import { Loader2Icon } from 'lucide-react'
import type { Route } from 'next'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { callAction } from '@/components/registry/call-action'
import { useRegistryEditing } from '@/components/registry/registry-editing'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { reportActionError } from './action-feedback'
import type { ActionResponse } from './types'

export const MAX_SCENARIOS = 4

type VersionRef = { proposalId: string; versionId: string; expectedRev: number }

export interface ScenarioActions {
  addScenario: (input: VersionRef & { name: string; fromScenarioId: string | null }) => Promise<ActionResponse<{ scenarioId: string }>>
  renameScenario: (input: VersionRef & { scenarioId: string; name: string }) => Promise<ActionResponse>
  setPrimaryScenario: (input: VersionRef & { scenarioId: string }) => Promise<ActionResponse>
  archiveScenario: (input: VersionRef & { scenarioId: string }) => Promise<ActionResponse>
}

/** D9 · Novo cenário / renomear. */
export function ScenarioNameDialog({
  open,
  mode,
  initialName,
  scenarios,
  versionRef,
  scenarioId,
  actions,
  onClose,
  onCreated,
}: {
  open: boolean
  mode: 'create' | 'rename'
  initialName?: string
  scenarios: { id: string; name: string }[]
  versionRef: VersionRef
  scenarioId?: string
  actions: ScenarioActions
  onClose: () => void
  onCreated?: (id: string) => void
}) {
  const router = useRouter()
  const [name, setName] = useState(initialName ?? '')
  const [from, setFrom] = useState<string>(mode === 'create' && scenarios[0] ? scenarios[0].id : '__empty')
  const [error, setError] = useState<string | null>(null)
  const [busy, start] = useTransition()
  const submit = () => {
    const trimmed = name.trim()
    if (trimmed === '') return setError('Informe o nome do cenário.')
    const key = trimmed.toLocaleLowerCase('pt-BR')
    if (scenarios.some((s) => s.id !== scenarioId && s.name.trim().toLocaleLowerCase('pt-BR') === key)) return setError('Escolha um nome que ainda não existe nesta versão.')
    start(async () => {
      if (mode === 'create') {
        const r = await callAction(() => actions.addScenario({ ...versionRef, name: trimmed, fromScenarioId: from === '__empty' ? null : from }))
        if (r.ok) {
          onClose()
          onCreated?.(r.data.scenarioId)
          return
        }
        if (r.code === 'validation_error') return setError('Escolha um nome que ainda não existe nesta versão.')
        onClose()
        reportActionError('scenarios', r, () => router.refresh())
      } else if (scenarioId) {
        const r = await callAction(() => actions.renameScenario({ ...versionRef, scenarioId, name: trimmed }))
        if (r.ok) return onClose()
        if (r.code === 'validation_error') return setError('Escolha um nome que ainda não existe nesta versão.')
        onClose()
        reportActionError('scenarios', r, () => router.refresh())
      }
    })
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Novo cenário' : 'Renomear cenário'}</DialogTitle>
          <DialogDescription>{mode === 'create' ? 'Compare alternativas da mesma versão: time enxuto, com desconto ou outra composição.' : 'O nome aparece na comparação e no histórico de versões.'}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="scenario-name">Nome do cenário</FieldLabel>
            <Input id="scenario-name" placeholder="Enxuto" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!error || undefined} aria-describedby="scenario-name-help" />
            {error ? <FieldError id="scenario-name-help">{error}</FieldError> : <span id="scenario-name-help" className="sr-only">Obrigatório</span>}
          </Field>
          {mode === 'create' ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="scenario-from">Começar de</Label>
              <Select value={from} onValueChange={setFrom}>
                <SelectTrigger id="scenario-from" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__empty">Vazio</SelectItem>
                  {scenarios.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      Duplicar “{s.name}”
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {busy ? 'Salvando…' : mode === 'create' ? 'Criar cenário' : 'Renomear'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Barra da Precificação (T6): Select "Cenário" + "Novo cenário". Trocar com alterações pede confirmação. */
export function ScenarioBar({
  scenarios,
  selectedId,
  editable,
  versionRef,
  actions,
}: {
  scenarios: { id: string; name: string; isPrimary: boolean }[]
  selectedId: string
  editable: boolean
  versionRef: VersionRef
  actions: ScenarioActions
}) {
  const router = useRouter()
  const pathname = usePathname()
  const editing = useRegistryEditing()
  const [pending, setPending] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const go = (id: string) => router.push(`${pathname}?cenario=${id}` as Route)
  const limit = scenarios.length >= MAX_SCENARIOS
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex w-72 flex-col gap-2">
        <Label htmlFor="scenario-select">Cenário</Label>
        <Select value={selectedId} onValueChange={(v) => (editing ? setPending(v) : go(v))}>
          <SelectTrigger id="scenario-select" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {scenarios.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
                {s.isPrimary ? ' · principal' : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {editable ? (
        limit ? (
          <p className="text-caption text-muted-foreground">Limite de 4 cenários por versão.</p>
        ) : (
          <Button variant="outline" onClick={() => setCreating(true)} disabled={editing}>
            Novo cenário
          </Button>
        )
      ) : null}
      {creating ? (
        <ScenarioNameDialog open mode="create" scenarios={scenarios} versionRef={versionRef} actions={actions} onClose={() => setCreating(false)} onCreated={go} />
      ) : null}
      <AlertDialog open={pending !== null} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Descartar alterações?</AlertDialogTitle>
            <AlertDialogDescription>Você fez alterações neste cenário e não salvou.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continuar editando</AlertDialogCancel>
            <Button
              variant="destructive-outline"
              onClick={() => {
                const id = pending
                setPending(null)
                if (id) go(id)
              }}
            >
              Descartar alterações
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
