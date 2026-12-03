'use client'

import { Loader2Icon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { callAction } from '@/components/registry/call-action'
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { formatBp, formatBRL, type Bp, type Cents } from '@/domain/money'
import { formatPp } from '@/lib/format'
import { reportActionError } from './action-feedback'
import type { ActionResponse, ProposalDetail } from './types'

type Ref = { id: string; expectedVersion: number; comment: string | null }

/**
 * ApprovalDecisionPanel (componente novo do epic-003): impacto, comentário e decisão juntos
 * (princípio 3). Aprovar abaixo da meta, ou sem meta, confirma no D12 (feedback-states).
 */
export function ApprovalDecisionPanel({
  detail,
  approve,
  reject,
}: {
  detail: ProposalDetail
  approve: (input: Ref) => Promise<ActionResponse>
  reject: (input: Ref) => Promise<ActionResponse>
}) {
  const router = useRouter()
  const textarea = useRef<HTMLTextAreaElement>(null)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null)
  const [, start] = useTransition()

  const primary = detail.scenarios.find((s) => s.id === detail.primaryScenarioId)
  const summary = primary?.summary ?? null
  const margin = summary?.marginOnNetBp ?? null
  const target = detail.marginTargetBp
  const noTarget = target === null
  const below = noTarget || margin === null || margin < target
  const v = detail.currentVersion.number
  const refBelow = primary?.summary?.alerts.find((a) => a.code === 'below_reference')
  const year = detail.startYear

  // "Ir para a decisão" (cabeçalho) leva a #decisao: o foco vai para o comentário.
  useEffect(() => {
    const focus = () => {
      if (window.location.hash === '#decisao') textarea.current?.focus()
    }
    focus()
    window.addEventListener('hashchange', focus)
    return () => window.removeEventListener('hashchange', focus)
  }, [])

  const requiredHelp = noTarget ? `Obrigatório: a BU não tem meta de ${year}.` : 'Obrigatório: margem abaixo da meta.'
  const requiredError = noTarget ? `Escreva um comentário: a BU não tem meta de ${year}.` : 'Escreva um comentário: a margem está abaixo da meta.'

  const run = (kind: 'approve' | 'reject') => {
    setBusy(kind)
    start(async () => {
      const fn = kind === 'approve' ? approve : reject
      const r = await callAction(() => fn({ id: detail.id, expectedVersion: detail.version, comment: comment.trim() || null }))
      setBusy(null)
      setConfirmOpen(false)
      if (r.ok) {
        if (kind === 'reject') toast.success(`Proposta reprovada. A versão ${v + 1} está em rascunho.`)
        return
      }
      if (r.code === 'comment_required') {
        setError(kind === 'reject' ? 'Escreva o motivo da reprovação.' : requiredError)
        textarea.current?.focus()
        return
      }
      reportActionError('decision', r, () => router.refresh())
    })
  }

  const onApprove = () => {
    if (below && comment.trim() === '') {
      setError(requiredError)
      textarea.current?.focus()
      return
    }
    if (below) setConfirmOpen(true)
    else run('approve')
  }
  const onReject = () => {
    if (comment.trim() === '') {
      setError('Escreva o motivo da reprovação.')
      textarea.current?.focus()
      return
    }
    run('reject')
  }

  return (
    <section id="decisao" aria-labelledby="decisao-title" className="scroll-mt-6">
      <Card className="border-primary">
        <CardHeader>
          <CardTitle>
            <h2 id="decisao-title" className="text-section">
              Sua decisão sobre a versão {v}
            </h2>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Margem sobre o valor sem imposto</dt>
            <dd className="text-right font-mono tabular-nums">
              {margin === null ? '—' : formatBp(margin as Bp)}
              {!noTarget && summary?.targetGapBp !== null && summary?.targetGapBp !== undefined ? ` (${formatPp(summary.targetGapBp)} da meta de ${formatBp(target as Bp, { decimals: 0 })})` : ''}
              {noTarget ? ' (a BU não tem meta)' : ''}
            </dd>
            <dt className="text-muted-foreground">Margem sobre o contrato</dt>
            <dd className="text-right font-mono tabular-nums">{summary?.marginOnGrossBp === null || summary?.marginOnGrossBp === undefined ? '—' : formatBp(summary.marginOnGrossBp as Bp)}</dd>
            <dt className="text-muted-foreground">Valor do contrato</dt>
            <dd className="text-right font-mono tabular-nums">{summary ? formatBRL(summary.totals.grossCents as Cents, { whole: true }) : '—'}</dd>
            {detail.renewal && detail.renewal.deltaCents !== null ? (
              <>
                <dt className="text-muted-foreground">Vs. contrato anterior</dt>
                <dd className="text-right font-mono tabular-nums">
                  {detail.renewal.deltaBp === null ? '' : `${detail.renewal.deltaBp > 0 ? '+' : ''}${formatBp(detail.renewal.deltaBp as Bp)} `}({formatBRL(detail.renewal.deltaCents as Cents, { whole: true })})
                </dd>
              </>
            ) : null}
            {refBelow && refBelow.code === 'below_reference' ? (
              <>
                <dt className="text-muted-foreground">Alertas de item</dt>
                <dd className="text-right">
                  {refBelow.itemIds.length} {refBelow.itemIds.length === 1 ? 'pessoa abaixo do preço de referência' : 'pessoas abaixo do preço de referência'}
                </dd>
              </>
            ) : null}
          </dl>
          {detail.renewal && detail.decreaseReason ? (
            <blockquote className="border-l-2 border-border bg-muted px-4 py-2 text-sm">Motivo da redução: {detail.decreaseReason}</blockquote>
          ) : null}

          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="decision-comment">Comentário</FieldLabel>
            <Textarea
              ref={textarea}
              id="decision-comment"
              rows={4}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value)
                if (error && e.target.value.trim() !== '') setError(null)
              }}
              aria-required={below || undefined}
              aria-invalid={!!error || undefined}
              aria-describedby="decision-comment-help"
            />
            {error ? (
              <FieldError id="decision-comment-help">{error}</FieldError>
            ) : (
              <FieldDescription id="decision-comment-help">{below ? requiredHelp : 'Opcional ao aprovar. Obrigatório ao reprovar.'}</FieldDescription>
            )}
          </Field>

          <p className="text-caption text-muted-foreground">
            Ao aprovar, a versão {v} fica aprovada e pode ser enviada ao cliente. Ao reprovar, a proposta volta para Rascunho com a versão {v + 1}, copiada da versão {v}.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="destructive-outline" onClick={onReject} disabled={busy !== null}>
              {busy === 'reject' ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {busy === 'reject' ? 'Reprovando…' : 'Reprovar'}
            </Button>
            <Button variant="approve" onClick={onApprove} disabled={busy !== null}>
              {busy === 'approve' && !confirmOpen ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {busy === 'approve' && !confirmOpen ? 'Aprovando…' : 'Aprovar proposta'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={confirmOpen} onOpenChange={(o) => !o && busy === null && setConfirmOpen(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{noTarget ? 'Aprovar sem meta da BU' : 'Aprovar com margem abaixo da meta'}</AlertDialogTitle>
            <AlertDialogDescription>
              {noTarget
                ? `A BU não tem meta de ${year}. A versão ${v} tem margem de ${margin === null ? '—' : formatBp(margin as Bp)} sobre o valor sem imposto. Seu comentário fica registrado na proposta e na auditoria.`
                : `A versão ${v} tem margem de ${margin === null ? '—' : formatBp(margin as Bp)} sobre o valor sem imposto, ${summary?.targetGapBp !== null && summary?.targetGapBp !== undefined ? formatPp(Math.abs(summary.targetGapBp)).replace('+', '') : ''} abaixo da meta de ${formatBp(target as Bp, { decimals: 0 })}. Seu comentário fica registrado na proposta e na auditoria.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <blockquote className="border-l-2 border-border bg-muted px-4 py-2 text-sm">{comment}</blockquote>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy !== null}>Cancelar</AlertDialogCancel>
            <Button variant="approve" onClick={() => run('approve')} disabled={busy !== null}>
              {busy === 'approve' ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {busy === 'approve' ? 'Aprovando…' : 'Aprovar proposta'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
