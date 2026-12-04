import type { Route } from 'next'
import Link from 'next/link'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { formatBp, type Bp } from '@/domain/money'
import { formatDate } from '@/lib/format'
import type { BlockerCode, ProposalDetail } from './types'

/** Texto e destino de cada bloqueio de envio (design.md › Regras de Negócio). */
export function blockerLink(detail: ProposalDetail, code: BlockerCode, itemCount?: number): { text: string; href: Route } {
  const base = `/propostas/${detail.id}`
  const edit = `${base}?editar=dados#dados-gerais` as Route
  switch (code) {
    case 'no_cost':
      return { text: 'Adicione custo a um componente', href: `${base}/precificacao` as Route }
    case 'cost_not_available':
      return {
        text: `${itemCount ?? 1} ${itemCount === 1 ? 'pessoa sem custo cadastrado' : 'pessoas sem custo cadastrado'}`,
        href: `${base}/precificacao?cenario=${detail.primaryScenarioId}` as Route,
      }
    case 'client_inactive':
      return { text: 'Reative o cliente em Cadastros › Clientes', href: '/cadastros/clientes' as Route }
    case 'probability_missing':
      return { text: 'Informe a probabilidade de ganho', href: edit }
    case 'validity_missing':
      return { text: 'Defina a validade', href: edit }
    case 'decrease_reason_missing':
      return { text: 'Escreva o motivo da redução', href: `${base}#renovacao` as Route }
    case 'pricing_error':
      return { text: 'Revise o cenário principal: o cálculo não fecha com os custos atuais', href: `${base}/precificacao?cenario=${detail.primaryScenarioId}` as Route }
  }
}

export function BlockerList({ detail, blockers, onNavigate }: { detail: ProposalDetail; blockers: ProposalDetail['blockers']; onNavigate?: () => void }) {
  return (
    <ul className="mt-1 flex list-disc flex-col gap-1 pl-5">
      {blockers.map((b) => {
        const l = blockerLink(detail, b.code, b.itemCount)
        return (
          <li key={b.code}>
            <Link href={l.href} onClick={onNavigate} className="underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              {l.text}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Alerts de negócio do Resumo (T5): título + explicação + saída (feedback-states). */
export function ResumoAlerts({ detail }: { detail: ProposalDetail }) {
  const primary = detail.scenarios.find((s) => s.id === detail.primaryScenarioId)
  const margin = primary?.summary?.marginOnNetBp ?? null
  const below = margin !== null && detail.marginTargetBp !== null && margin < detail.marginTargetBp
  const openStatuses = ['draft', 'approved', 'sent', 'negotiating']
  const alerts: React.ReactNode[] = []

  if (detail.archivedAt) {
    alerts.push(
      <Alert key="archived" variant="info">
        <AlertTitle>Proposta arquivada em {formatDate(detail.archivedAt)}.</AlertTitle>
        <AlertDescription>
          Ela não aparece nas listas nem no pipeline; o histórico e a auditoria continuam disponíveis.{' '}
          <Link href="/propostas" className="underline underline-offset-4">
            Voltar para Propostas
          </Link>
        </AlertDescription>
      </Alert>,
    )
    return <div className="flex flex-col gap-3">{alerts}</div>
  }
  if (below && detail.marginTargetBp !== null && margin !== null && detail.status !== 'won' && detail.status !== 'lost') {
    alerts.push(
      <Alert key="below" variant="warn">
        <AlertTitle>Margem abaixo da meta da BU.</AlertTitle>
        <AlertDescription>
          O cenário principal tem margem de {formatBp(margin as Bp)} sobre o valor sem imposto, abaixo da meta de {formatBp(detail.marginTargetBp as Bp, { decimals: 0 })}. Para aprovar, o Diretor da BU deixa um comentário justificando.
        </AlertDescription>
      </Alert>,
    )
  }
  if (detail.status === 'draft' && detail.blockers.length > 0 && detail.permissions.canEdit) {
    alerts.push(
      <Alert key="blocked" variant="crit">
        <AlertTitle>Proposta não pode ser enviada.</AlertTitle>
        <AlertDescription>
          <BlockerList detail={detail} blockers={detail.blockers} />
        </AlertDescription>
      </Alert>,
    )
  }
  if (detail.validity.state === 'expired' && openStatuses.includes(detail.status)) {
    alerts.push(
      <Alert key="expired" variant="warn">
        <AlertTitle>Proposta vencida.</AlertTitle>
        <AlertDescription>
          A validade terminou em {detail.validUntil ? formatDate(`${detail.validUntil}T12:00:00Z`) : ''}. Atualize a validade antes de enviar ao cliente.{' '}
          {detail.permissions.canEditProbabilityAndValidity ? (
            <Link href={`/propostas/${detail.id}?editar=dados#dados-gerais` as Route} className="underline underline-offset-4">
              Atualizar validade
            </Link>
          ) : null}
        </AlertDescription>
      </Alert>,
    )
  }
  return alerts.length > 0 ? <div className="flex flex-col gap-3">{alerts}</div> : null
}
