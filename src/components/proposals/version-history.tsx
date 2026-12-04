import { StatusBadge } from '@/components/feedback/status-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatBRL, type Cents } from '@/domain/money'
import { formatDate, formatDateTime } from '@/lib/format'
import { VERSION_OUTCOME_LABELS } from '@/lib/labels'
import { ProposalMarginBadge } from './badges'
import type { ProposalDetail } from './types'

const DECISION_TEXT: Record<string, (v: number) => string> = {
  created: () => 'criou a proposta',
  submitted: (v) => `enviou a versão ${v} para aprovação`,
  approved: (v) => `aprovou a versão ${v}`,
  rejected: (v) => `reprovou a versão ${v}`,
  sent: (v) => `marcou a versão ${v} como enviada ao cliente`,
  negotiating: () => 'marcou a proposta em negociação',
  revised: (v) => `revisou a proposta e criou a versão ${v}`,
  won: (v) => `marcou a proposta como ganha (versão ${v})`,
  lost: (v) => `marcou a proposta como perdida (versão ${v})`,
  archived: () => 'arquivou a proposta',
}

const initials = (name: string | null) =>
  (name ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')

/** Card "Versões e decisões" (T5): tabela de versões + linha do tempo (origem Agente pronta para a Fase 5). */
export function VersionsAndDecisions({ detail }: { detail: ProposalDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-section">Versões e decisões</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Versão</TableHead>
              <TableHead scope="col">Enviada em</TableHead>
              <TableHead scope="col">Desfecho</TableHead>
              <TableHead scope="col">Cenário principal</TableHead>
              <TableHead scope="col" className="text-right">
                Valor do contrato
              </TableHead>
              <TableHead scope="col" className="text-right">
                Margem s/ valor sem imposto
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {detail.versions.map((v) => {
              const outcome = v.outcome ? VERSION_OUTCOME_LABELS[v.outcome as keyof typeof VERSION_OUTCOME_LABELS] : null
              return (
                <TableRow key={v.id}>
                  <TableHead scope="row">v{v.number}</TableHead>
                  <TableCell>{v.frozenAt ? formatDate(v.frozenAt) : 'não enviada'}</TableCell>
                  <TableCell>
                    {outcome ? (
                      <StatusBadge tone={outcome.tone}>{outcome.label}</StatusBadge>
                    ) : v.frozenAt ? (
                      <StatusBadge tone="info">Em aprovação</StatusBadge>
                    ) : (
                      <StatusBadge tone="neutral">Rascunho</StatusBadge>
                    )}
                  </TableCell>
                  <TableCell>{v.primaryName}</TableCell>
                  <TableCell className="text-right tabular-nums">{v.grossCents === null ? '—' : formatBRL(v.grossCents as Cents, { whole: true })}</TableCell>
                  <TableCell className="text-right">
                    <ProposalMarginBadge marginBp={v.marginOnNetBp} targetBp={detail.marginTargetBp} label="" />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>

        <ol className="flex flex-col gap-4" aria-label="Linha do tempo de decisões">
          {[...detail.decisions].reverse().map((d, i) => {
            const who = d.origin === 'agent' ? `Agente (via MCP)${d.authorName ? ` a pedido de ${d.authorName}` : ''}` : (d.authorName ?? 'Usuário removido')
            return (
              <li key={`${d.at}-${i}`} className="flex gap-3">
                {/* Avatar do DS: iniciais em círculo com borda, sem foto */}
                <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-badge">
                  {d.origin === 'agent' ? 'AG' : initials(d.authorName)}
                </span>
                <div className="flex flex-col gap-1">
                  <p className="text-sm">
                    <span className="font-semibold">{who}</span> {(DECISION_TEXT[d.kind] ?? (() => d.kind))(d.versionNumber)}
                  </p>
                  <p className="text-caption text-subtle-foreground">{formatDateTime(d.at)}</p>
                  {d.comment ? <blockquote className="border-l-2 border-border bg-muted px-3 py-2 text-sm">{d.comment}</blockquote> : null}
                </div>
              </li>
            )
          })}
        </ol>
      </CardContent>
    </Card>
  )
}
