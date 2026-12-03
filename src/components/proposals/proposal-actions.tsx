'use client'

import { Loader2Icon, MoreHorizontalIcon } from 'lucide-react'
import type { Route } from 'next'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { callAction } from '@/components/registry/call-action'
import { useRegistryEditing } from '@/components/registry/registry-editing'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import { formatDate, formatPp } from '@/lib/format'
import { LOSS_REASON_LABELS } from '@/lib/labels'
import { reportActionError, type ActionKind } from './action-feedback'
import { BlockerList } from './pricing-alerts'
import type { ActionResponse, LossReason, ProposalDetail } from './types'

type Ref = { id: string; expectedVersion: number }

export interface ProposalWorkflowActions {
  submitProposal: (input: Ref & { decreaseReason?: string | null }) => Promise<ActionResponse>
  reviseProposal: (input: Ref) => Promise<ActionResponse>
  markProposalSent: (input: Ref) => Promise<ActionResponse>
  markProposalNegotiating: (input: Ref) => Promise<ActionResponse>
  markProposalWon: (input: Ref) => Promise<ActionResponse>
  markProposalLost: (input: Ref & { reason: LossReason; comment: string | null }) => Promise<ActionResponse>
  archiveProposal: (input: Ref) => Promise<ActionResponse>
}

type DialogKind = 'submit' | 'revise' | 'sent' | 'negotiating' | 'won' | 'lost' | 'archive' | null

function primarySummary(d: ProposalDetail) {
  const s = d.scenarios.find((x) => x.id === d.primaryScenarioId)
  return { name: s?.name ?? '', summary: s?.summary ?? null, count: d.scenarios.length }
}

/** Ações do cabeçalho (T4 › Ações por status): no máximo um `default` laranja; sem permissão, o botão some. */
export function ProposalActions({ detail, actions }: { detail: ProposalDetail; actions: ProposalWorkflowActions }) {
  const router = useRouter()
  const editingGrid = useRegistryEditing()
  const [open, setOpen] = useState<DialogKind>(null)
  const p = detail.permissions
  const ev = new Set(detail.events)
  const ref = { id: detail.id, expectedVersion: detail.version }

  if (detail.archivedAt || detail.status === 'won' || detail.status === 'lost') return null

  const buttons: React.ReactNode[] = []
  const menu: { label: string; onSelect: () => void }[] = []

  if (detail.status === 'draft' && p.canEdit) {
    if (!editingGrid) buttons.push(<Button key="submit" onClick={() => setOpen('submit')}>Enviar para aprovação</Button>)
    if (p.canArchive) menu.push({ label: 'Arquivar rascunho', onSelect: () => setOpen('archive') })
  }
  if (detail.status === 'in_approval' && p.canApprove) {
    buttons.push(
      <Button key="decide" asChild variant="outline">
        <Link
          href={`/propostas/${detail.id}#decisao` as Route}
          onClick={() => {
            // Já no Resumo, o Link não dispara `hashchange`: leva o foco ao comentário aqui.
            window.setTimeout(() => document.getElementById('decision-comment')?.focus(), 50)
          }}
        >
          Ir para a decisão
        </Link>
      </Button>,
    )
  }
  if (detail.status === 'approved' && p.canEdit) {
    buttons.push(<Button key="revise" variant="outline" onClick={() => setOpen('revise')}>Revisar proposta</Button>)
    buttons.push(<Button key="sent" onClick={() => setOpen('sent')}>Marcar como enviada</Button>)
  }
  if ((detail.status === 'sent' || detail.status === 'negotiating') && p.canEdit) {
    buttons.push(<Button key="revise" variant="outline" onClick={() => setOpen('revise')}>Revisar proposta</Button>)
    if (detail.status === 'sent') buttons.push(<Button key="neg" variant="outline" onClick={() => setOpen('negotiating')}>Marcar em negociação</Button>)
  }
  if (ev.has('mark_won') && p.canSetOutcome) {
    buttons.push(<Button key="won" variant="outline" onClick={() => setOpen('won')}>Marcar como ganha</Button>)
  }
  if (ev.has('mark_lost') && p.canSetOutcome && detail.status !== 'in_approval') menu.push({ label: 'Marcar como perdida', onSelect: () => setOpen('lost') })

  if (buttons.length === 0 && menu.length === 0) return null

  const close = () => setOpen(null)
  const reload = () => router.refresh()

  return (
    <div className="flex flex-wrap items-center gap-2">
      {menu.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <MoreHorizontalIcon aria-hidden />
              Mais ações
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {menu.map((m) => (
              <DropdownMenuItem key={m.label} onSelect={m.onSelect}>
                {m.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {buttons}

      <SubmitDialog open={open === 'submit'} onClose={close} detail={detail} run={(reason) => actions.submitProposal({ ...ref, decreaseReason: reason })} reload={reload} />
      <ConfirmDialog
        open={open === 'revise'}
        onClose={close}
        kind="revise"
        title="Revisar a proposta"
        description={`Isso cria a versão ${detail.currentVersion.number + 1} em rascunho, copiada da versão ${detail.currentVersion.number}, e a proposta volta para Rascunho. A versão ${detail.currentVersion.number} continua no histórico como substituída. A nova versão precisa de nova aprovação.`}
        confirm={`Criar versão ${detail.currentVersion.number + 1}`}
        pending={`Criando versão ${detail.currentVersion.number + 1}…`}
        run={() => actions.reviseProposal(ref)}
        success={`Versão ${detail.currentVersion.number + 1} criada em rascunho.`}
        reload={reload}
      />
      <ConfirmDialog
        open={open === 'sent'}
        onClose={close}
        kind="status"
        title="Marcar como enviada ao cliente?"
        description={`Registra que a versão ${detail.currentVersion.number} aprovada foi enviada em ${formatDate(new Date().toISOString())}.`}
        confirm="Marcar como enviada"
        pending="Registrando…"
        run={() => actions.markProposalSent(ref)}
        reload={reload}
      />
      <ConfirmDialog
        open={open === 'negotiating'}
        onClose={close}
        kind="status"
        title="Marcar como em negociação?"
        description="Registra que o cliente respondeu e a proposta está em negociação."
        confirm="Marcar em negociação"
        pending="Registrando…"
        run={() => actions.markProposalNegotiating(ref)}
        reload={reload}
      />
      <WonDialog open={open === 'won'} onClose={close} detail={detail} run={() => actions.markProposalWon(ref)} reload={reload} />
      <LostDialog open={open === 'lost'} onClose={close} detail={detail} run={(reason, comment) => actions.markProposalLost({ ...ref, reason, comment })} reload={reload} />
      <ConfirmDialog
        open={open === 'archive'}
        onClose={close}
        kind="archive"
        destructive
        title={`Arquivar ${detail.title}?`}
        description="A proposta sai das listas e do pipeline e continua no histórico e na auditoria."
        confirm="Arquivar rascunho"
        pending="Arquivando…"
        run={() => actions.archiveProposal(ref)}
        reload={reload}
        onDone={() => router.push('/propostas')}
      />
    </div>
  )
}

/** D2 · D3 · D10 — AlertDialog com resumo do impacto; primeiro foco em "Cancelar". */
function ConfirmDialog(props: {
  open: boolean
  onClose: () => void
  kind: ActionKind
  title: string
  description: string
  confirm: string
  pending: string
  run: () => Promise<ActionResponse>
  reload: () => void
  success?: string
  destructive?: boolean
  onDone?: () => void
}) {
  const [busy, start] = useTransition()
  const go = () =>
    start(async () => {
      const r = await callAction(props.run)
      if (r.ok) {
        if (props.success) toast.success(props.success)
        props.onClose()
        props.onDone?.()
        return
      }
      props.onClose()
      reportActionError(props.kind, r, props.reload)
    })
  return (
    <AlertDialog open={props.open} onOpenChange={(o) => !o && !busy && props.onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{props.title}</AlertDialogTitle>
          <AlertDialogDescription>{props.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
          <Button variant={props.destructive ? 'destructive-outline' : 'default'} onClick={go} disabled={busy}>
            {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {busy ? props.pending : props.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function SummaryList({ detail, withPeriod = false }: { detail: ProposalDetail; withPeriod?: boolean }) {
  const { name, summary, count } = primarySummary(detail)
  const margin = summary?.marginOnNetBp ?? null
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 rounded-lg border border-border p-4 text-sm">
      {withPeriod ? (
        <>
          <dt className="text-muted-foreground">Versão final</dt>
          <dd className="text-right">v{detail.currentVersion.number}</dd>
        </>
      ) : null}
      <dt className="text-muted-foreground">{withPeriod ? 'Cenário' : 'Cenário principal'}</dt>
      <dd className="text-right">{name}</dd>
      <dt className="text-muted-foreground">Valor do contrato</dt>
      <dd className="text-right tabular-nums">{summary ? formatBRL(summary.totals.grossCents as Cents, { whole: true }) : '—'}</dd>
      <dt className="text-muted-foreground">Margem sobre o valor sem imposto</dt>
      <dd className="text-right tabular-nums">
        {margin === null ? '—' : formatBp(margin as Bp)}
        {!withPeriod && summary?.targetGapBp !== null && summary?.targetGapBp !== undefined && detail.marginTargetBp !== null
          ? ` (${formatPp(summary.targetGapBp)} da meta de ${formatBp(detail.marginTargetBp as Bp, { decimals: 0 })})`
          : ''}
      </dd>
      {withPeriod ? (
        <>
          <dt className="text-muted-foreground">Período</dt>
          <dd className="text-right">{detail.periodLabel}</dd>
        </>
      ) : (
        <>
          <dt className="text-muted-foreground">Cenários nesta versão</dt>
          <dd className="text-right tabular-nums">{count}</dd>
        </>
      )}
    </dl>
  )
}

/** D1 · Enviar para aprovação: resumo, bloqueios e motivo da redução (renovação). */
function SubmitDialog({ open, onClose, detail, run, reload }: { open: boolean; onClose: () => void; detail: ProposalDetail; run: (reason: string | null) => Promise<ActionResponse>; reload: () => void }) {
  const [busy, start] = useTransition()
  const [reason, setReason] = useState(detail.decreaseReason ?? '')
  const [touched, setTouched] = useState(false)
  const needsReason = detail.blockers.some((b) => b.code === 'decrease_reason_missing')
  const otherBlockers = detail.blockers.filter((b) => b.code !== 'decrease_reason_missing')
  const reasonError = needsReason && touched && reason.trim() === '' ? 'Escreva o motivo da redução.' : null
  const blocked = otherBlockers.length > 0
  const go = () => {
    if (blocked) return
    if (needsReason && reason.trim() === '') {
      setTouched(true)
      return
    }
    start(async () => {
      const r = await callAction(() => run(needsReason ? reason.trim() : null))
      if (r.ok) {
        onClose()
        return
      }
      onClose()
      reportActionError('submit', r, reload)
    })
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Enviar versão {detail.currentVersion.number} para aprovação</DialogTitle>
          <DialogDescription>
            Ao enviar, custos, markup, desconto e imposto desta versão ficam congelados. O Diretor da BU aprova ou reprova; para mudar valores depois, será preciso revisar a proposta.
          </DialogDescription>
        </DialogHeader>
        <SummaryList detail={detail} />
        {blocked ? (
          <Alert variant="crit">
            <AlertTitle>Resolva os itens abaixo para enviar.</AlertTitle>
            <AlertDescription>
              <BlockerList detail={detail} blockers={otherBlockers} onNavigate={onClose} />
            </AlertDescription>
          </Alert>
        ) : null}
        {needsReason ? (
          <Field data-invalid={!!reasonError || undefined}>
            <FieldLabel htmlFor="submit-reason">Motivo da redução</FieldLabel>
            <Textarea id="submit-reason" value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setTouched(true)} aria-required aria-invalid={!!reasonError || undefined} aria-describedby="submit-reason-help" />
            {reasonError ? <FieldError id="submit-reason-help">{reasonError}</FieldError> : <FieldDescription id="submit-reason-help">Ex.: time menor, escopo reduzido.</FieldDescription>}
          </Field>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={go} disabled={busy} aria-disabled={blocked || undefined} className={blocked ? 'opacity-50' : undefined}>
            {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {busy ? 'Enviando…' : 'Enviar para aprovação'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** D4 · Marcar como ganha (AlertDialog: sem campos; primeiro foco em "Cancelar"). */
function WonDialog({ open, onClose, detail, run, reload }: { open: boolean; onClose: () => void; detail: ProposalDetail; run: () => Promise<ActionResponse>; reload: () => void }) {
  const [busy, start] = useTransition()
  const go = () =>
    start(async () => {
      const r = await callAction(run)
      onClose()
      if (!r.ok) reportActionError('status', r, reload)
    })
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <AlertDialogContent className="sm:max-w-[560px]">
        <AlertDialogHeader>
          <AlertDialogTitle>Marcar {detail.title} como ganha</AlertDialogTitle>
          <AlertDialogDescription>
            A proposta sai do pipeline e fica registrada como ganha com a versão {detail.currentVersion.number}. Essa ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <SummaryList detail={detail} withPeriod />
        <Alert variant="info">
          <AlertDescription>
            Projeto, alocações reservadas e cronograma de faturamento serão criados na próxima etapa do produto. Por enquanto, a proposta fica registrada como ganha com a versão {detail.currentVersion.number}.
          </AlertDescription>
        </Alert>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
          <Button variant="approve" onClick={go} disabled={busy}>
            {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {busy ? 'Registrando…' : 'Confirmar proposta ganha'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** D5 · Marcar como perdida: motivo obrigatório; "Outro" exige comentário. */
function LostDialog({ open, onClose, detail, run, reload }: { open: boolean; onClose: () => void; detail: ProposalDetail; run: (reason: LossReason, comment: string | null) => Promise<ActionResponse>; reload: () => void }) {
  const [busy, start] = useTransition()
  const [reason, setReason] = useState<LossReason | ''>('')
  const [comment, setComment] = useState('')
  const [tried, setTried] = useState(false)
  const reasonError = tried && reason === '' ? 'Escolha o motivo da perda.' : null
  const commentError = tried && reason === 'other' && comment.trim() === '' ? 'Descreva o motivo.' : null
  const go = () => {
    setTried(true)
    if (reason === '' || (reason === 'other' && comment.trim() === '')) return
    start(async () => {
      const r = await callAction(() => run(reason, comment.trim() || null))
      onClose()
      if (!r.ok) reportActionError('status', r, reload)
    })
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Marcar {detail.title} como perdida</DialogTitle>
          <DialogDescription>
            A proposta sai do pipeline e fica registrada como perdida com a versão {detail.currentVersion.number}. Essa ação não pode ser desfeita.
          </DialogDescription>
        </DialogHeader>
        <Field data-invalid={!!reasonError || undefined}>
          <FieldLabel htmlFor="lost-reason">Motivo</FieldLabel>
          <Select value={reason} onValueChange={(v) => setReason(v as LossReason)}>
            <SelectTrigger id="lost-reason" className="w-full" aria-invalid={!!reasonError || undefined} aria-describedby="lost-reason-help">
              <SelectValue placeholder="Escolha" />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(LOSS_REASON_LABELS) as LossReason[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {LOSS_REASON_LABELS[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {reasonError ? <FieldError id="lost-reason-help">{reasonError}</FieldError> : <span id="lost-reason-help" className="sr-only">Obrigatório</span>}
        </Field>
        <Field data-invalid={!!commentError || undefined}>
          <FieldLabel htmlFor="lost-comment">Comentário</FieldLabel>
          <Textarea id="lost-comment" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={reason === 'other' ? undefined : 'Opcional'} aria-required={reason === 'other'} aria-invalid={!!commentError || undefined} aria-describedby="lost-comment-help" />
          {commentError ? <FieldError id="lost-comment-help">{commentError}</FieldError> : <FieldDescription id="lost-comment-help">{reason === 'other' ? 'Descreva o motivo.' : 'Opcional'}</FieldDescription>}
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={go} disabled={busy}>
            {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {busy ? 'Registrando…' : 'Marcar como perdida'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
