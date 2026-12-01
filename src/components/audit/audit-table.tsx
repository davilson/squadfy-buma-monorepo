import { StatusBadge } from '@/components/feedback/status-badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { AUDIT_ACTION_LABELS, AUDIT_FIELD_LABELS, ROLE_LABELS, STATUS_LABELS } from '@/lib/labels'

export interface AuditRow {
  id: string
  at: string
  actorEmail: string | null
  origin: 'screen' | 'agent' | 'system'
  mcpClient: string | null
  action: string
  before: unknown
  after: unknown
}

function OriginBadge({ origin, mcpClient }: Pick<AuditRow, 'origin' | 'mcpClient'>) {
  if (origin === 'agent') return <StatusBadge tone="info">Agente{mcpClient ? ` · ${mcpClient}` : ''}</StatusBadge>
  if (origin === 'system') return <StatusBadge tone="neutral">Sistema</StatusBadge>
  return <StatusBadge tone="neutral">Tela</StatusBadge>
}

function show(key: string, value: unknown, buNames: ReadonlyMap<string, string>): string {
  if (value === null || value === undefined) return '—'
  if (key === 'role' && typeof value === 'string') return ROLE_LABELS[value as keyof typeof ROLE_LABELS] ?? value
  if (key === 'status' && typeof value === 'string') return STATUS_LABELS[value as keyof typeof STATUS_LABELS] ?? value
  if (key === 'buIds' && Array.isArray(value)) return value.length ? value.map((id) => buNames.get(String(id)) ?? 'BU').join(', ') : 'Todas'
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

/** "Antes → depois" só dos campos que mudaram. Valores sensíveis já chegam como [redacted]. */
function Diff({ before, after, buNames }: Pick<AuditRow, 'before' | 'after'> & { buNames: ReadonlyMap<string, string> }) {
  const b = (before && typeof before === 'object' ? before : {}) as Record<string, unknown>
  const a = (after && typeof after === 'object' ? after : {}) as Record<string, unknown>
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])].filter((k) => JSON.stringify(b[k]) !== JSON.stringify(a[k]))
  if (keys.length === 0) return <span className="text-muted-foreground">—</span>
  return (
    <ul className="flex flex-col gap-0.5">
      {keys.map((k) => (
        <li key={k}>
          <span className="text-muted-foreground">{AUDIT_FIELD_LABELS[k] ?? k}: </span>
          {k in b ? (
            <>
              <span className="line-through decoration-muted-foreground/60">{show(k, b[k], buNames)}</span>
              <span className="sr-only"> mudou para </span>
              <span aria-hidden> → </span>
            </>
          ) : null}
          <span>{show(k, a[k], buNames)}</span>
        </li>
      ))}
    </ul>
  )
}

export function AuditTable({ rows, buNames }: { rows: AuditRow[]; buNames: ReadonlyMap<string, string> }) {
  return (
    <div className="rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            {['Quando', 'Quem', 'Origem', 'Ação', 'Antes → depois'].map((h) => (
              <TableHead key={h} scope="col" className="h-12 px-4 text-label text-muted-foreground">
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id} className="align-top">
              <TableCell className="px-4 py-3 whitespace-nowrap">{formatDateTime(r.at)}</TableCell>
              <TableCell className="px-4 py-3">{r.actorEmail ?? 'Sistema'}</TableCell>
              <TableCell className="px-4 py-3">
                <OriginBadge origin={r.origin} mcpClient={r.mcpClient} />
              </TableCell>
              <TableCell className="px-4 py-3">{AUDIT_ACTION_LABELS[r.action] ?? r.action}</TableCell>
              <TableCell className="px-4 py-3 whitespace-normal">
                <Diff before={r.before} after={r.after} buNames={buNames} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
