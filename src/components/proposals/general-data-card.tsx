'use client'

import type { Route } from 'next'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { callAction } from '@/components/registry/call-action'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatBp, type Bp } from '@/domain/money'
import { monthName, type MonthIndex } from '@/domain/fiscal/fiscal-year'
import { formatDate } from '@/lib/format'
import { BILLING_MODEL_LABELS } from '@/lib/labels'
import { reportActionError } from './action-feedback'
import { ProposalHeaderForm } from './proposal-header-form'
import type { ActionResponse, HeaderValues, ProposalDetail, RenewalCandidate } from './types'

export interface GeneralDataActions {
  updateProposalHeader: (input: Partial<HeaderValues> & { id: string; expectedVersion: number }) => Promise<ActionResponse>
  loadRenewalCandidates: (input: { buId: string; clientId: string }) => Promise<ActionResponse<RenewalCandidate[]>>
}

/** Card "Dados gerais" (T5) + D8 (completo em rascunho; reduzido fora dele). `?editar=dados` abre o D8. */
export function GeneralDataCard({
  detail,
  clients,
  actions,
}: {
  detail: ProposalDetail
  clients: { id: string; name: string }[]
  actions: GeneralDataActions
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const full = detail.permissions.canEditHeader
  const reduced = !full && detail.permissions.canEditProbabilityAndValidity
  const [manualOpen, setOpen] = useState(false)
  // Links de bloqueio levam a `?editar=dados`: o D8 abre pela URL, também com o Resumo já montado.
  const open = manualOpen || (params.get('editar') === 'dados' && (full || reduced))

  const close = () => {
    setOpen(false)
    if (params.get('editar')) router.replace(pathname as Route)
  }

  const now = new Date().getFullYear()
  const years = [...new Set([now - 1, now, now + 1, now + 2, now + 3, detail.startYear])].sort((a, b) => a - b)
  const longest = Math.max(0, ...detail.scenarios.flatMap((s) => s.components.flatMap((c) => c.items.map((i) => i.startOffset + i.months))))
  const itemsBeyond = (duration: number) =>
    detail.scenarios.reduce((acc, s) => acc + s.components.reduce((a, c) => a + c.items.filter((i) => i.startOffset + i.months > duration).length, 0), 0)

  const rows: [string, string][] = [
    ['Cliente', detail.clientName],
    ['Modelo de contrato', BILLING_MODEL_LABELS[detail.billingModel]],
    ['Início', `${monthName(detail.startMonth as MonthIndex)} de ${detail.startYear}`],
    ['Duração', `${detail.durationMonths} ${detail.durationMonths === 1 ? 'mês' : 'meses'}`],
    ['Probabilidade de ganho', detail.winProbabilityBp === null ? '—' : formatBp(detail.winProbabilityBp as Bp, { decimals: 0 })],
    ['Validade da proposta', detail.validUntil ? formatDate(`${detail.validUntil}T12:00:00Z`) : '—'],
  ]

  return (
    <section id="dados-gerais" aria-labelledby="general-title" className="scroll-mt-6">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 id="general-title" className="text-section">
              Dados gerais
            </h2>
          </CardTitle>
          {full || reduced ? (
            <CardAction>
              <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
                {full ? 'Editar dados' : 'Editar probabilidade e validade'}
              </Button>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-4 md:grid-cols-3">
            {rows.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1">
                <dt className="text-label text-muted-foreground">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>{full ? 'Editar dados gerais' : 'Editar probabilidade e validade'}</DialogTitle>
            <DialogDescription>{full ? 'Mudar início ou duração ajusta as pessoas que passariam do fim.' : 'Probabilidade e validade não mudam o valor: não exigem revisão.'}</DialogDescription>
          </DialogHeader>
          <ProposalHeaderForm
            mode={full ? 'edit' : 'reduced'}
            initial={{
              buId: detail.buId,
              clientId: detail.clientId,
              title: detail.title,
              billingModel: detail.billingModel,
              startYear: detail.startYear,
              startMonth: detail.startMonth,
              durationMonths: detail.durationMonths,
              winProbabilityBp: detail.winProbabilityBp,
              validUntil: detail.validUntil,
              links: detail.links,
              renewal: detail.renewal
                ? detail.renewal.kind === 'proposal' && detail.renewal.proposalId
                  ? { kind: 'proposal', proposalId: detail.renewal.proposalId }
                  : { kind: 'manual', label: detail.renewal.label, previousGrossCents: detail.renewal.previousGrossCents ?? 0 }
                : null,
            }}
            businessUnits={[{ id: detail.buId, name: detail.buName }]}
            clients={clients}
            years={years}
            submitLabel="Salvar"
            pendingLabel="Salvando…"
            onCancel={close}
            loadRenewalCandidates={actions.loadRenewalCandidates}
            itemsBeyond={longest > 0 ? itemsBeyond : undefined}
            onSubmit={async (v) => {
              const input = full
                ? { id: detail.id, expectedVersion: detail.version, clientId: v.clientId, title: v.title, billingModel: v.billingModel, startYear: v.startYear, startMonth: v.startMonth, durationMonths: v.durationMonths, winProbabilityBp: v.winProbabilityBp, validUntil: v.validUntil, links: v.links, renewal: v.renewal }
                : { id: detail.id, expectedVersion: detail.version, winProbabilityBp: v.winProbabilityBp, validUntil: v.validUntil }
              const r = await callAction(() => actions.updateProposalHeader(input))
              if (r.ok) {
                toast.success('Dados gerais salvos.')
                close()
              } else if (r.code !== 'validation_error') {
                close()
                reportActionError('save', r, () => router.refresh())
              }
              return r
            }}
          />
        </DialogContent>
      </Dialog>
    </section>
  )
}
