import { formatBp, type Bp } from '@/domain/money'
import { StatusBadge, type StatusTone } from './status-badge'

/**
 * MarginBadge (custom-components.md): margem com valor, cor pela distância do limite.
 * Sempre com texto (cor nunca sozinha); a base vai no tooltip de quem usa.
 */
export function MarginBadge({ margin, tone }: { margin: Bp; tone: Exclude<StatusTone, 'info'> }) {
  return <StatusBadge tone={tone}>{formatBp(margin)}</StatusBadge>
}
