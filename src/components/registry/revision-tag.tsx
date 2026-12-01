import { formatDate } from '@/lib/format'
import type { RevisionMeta } from './types'

/** Metadado de revisão (DS 1.1.0: texto caption em --subtle-foreground, sem Badge). */
export function RevisionTag({ meta }: { meta: RevisionMeta | null }) {
  if (!meta) return null
  const who =
    meta.origin === 'agent'
      ? `Agente · Claude${meta.savedBy ? ` a pedido de ${meta.savedBy}` : ''}`
      : meta.origin === 'system'
        ? 'Sistema'
        : (meta.savedBy ?? 'Usuário removido')
  return (
    <p className="text-caption text-subtle-foreground">
      Revisão {meta.revision} · {who} · {formatDate(meta.savedAt)}
    </p>
  )
}
